import { useState, useRef, useCallback } from 'react';
import { auth } from '../lib/auth';

// Voice assistant.
//
// Saboot (22 Dec 2026 live test): aam /api/chat jawab 26.5 second le raha
// tha, aur Safari par browser SpeechRecognition aksar final transcript
// deta hi nahi. Dono milkar "sun raha hai, bol nahi raha" lagta tha.
//
// Ab flow, UI design bilkul same:
//   bolna  -> MediaRecorder recording (Safari/iPhone/Chrome sab par chalta
//             hai), chup hote hi recording band, POST /api/transcribe
//             (server OpenAI transcription). SpeechRecognition sirf tab
//             jab MediaRecorder hi na ho.
//   jawab  -> POST /api/chat { voice: true } (tez chhota model, kam tokens)
//   sunna  -> POST /api/tts server audio; speechSynthesis sirf fallback.
// Har kadam par screen par saaf status dikhta hai (voiceStatus), taaki
// kahin atke to user ko dikhe kahan atka aur exact error kya hai.

type VoiceState = 'idle' | 'connecting' | 'listening' | 'speaking' | 'interrupted' | 'error' | 'disconnected';
type Msg = { role: 'user' | 'model'; content: string };

function cleanForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*#_`>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
}

async function authHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken().catch(() => null);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function useLiveVoice() {
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [voiceStatus, setVoiceStatus] = useState('');
  const [lastQuestion, setLastQuestion] = useState('');
  const [lastAnswer, setLastAnswer] = useState('');

  const activeRef = useRef(false);
  const busyRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<any>(null);
  const rafRef = useRef<number>(0);
  const historyRef = useRef<Msg[]>([]);
  const contextRef = useRef<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string>('');

  const status = useCallback((text: string) => {
    console.log('[VOICE]', text);
    setVoiceStatus(text);
  }, []);

  const cleanup = useCallback(() => {
    activeRef.current = false;
    busyRef.current = false;
    cancelAnimationFrame(rafRef.current);
    try { if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop(); } catch { /* ignore */ }
    recorderRef.current = null;
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    recognitionRef.current = null;
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    try { audioRef.current?.pause(); } catch { /* ignore */ }
    if (audioUrlRef.current) { URL.revokeObjectURL(audioUrlRef.current); audioUrlRef.current = ''; }
    setVoiceState('idle');
    setVoiceStatus('');
    setIsVoiceMode(false);
  }, []);

  const speakFallback = useCallback((clean: string, onDone: () => void) => {
    if (!clean || !('speechSynthesis' in window)) { onDone(); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const isHindi = /[\u0900-\u097F]/.test(clean);
    utterance.lang = isHindi ? 'hi-IN' : 'en-IN';
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(v => v.lang?.toLowerCase().startsWith(isHindi ? 'hi' : 'en-in')) ||
      voices.find(v => v.lang?.toLowerCase().includes('-in')) ||
      voices.find(v => v.lang?.toLowerCase().startsWith('hi')) ||
      voices[0];
    if (preferred) utterance.voice = preferred;
    let finished = false;
    const finish = () => { if (!finished) { finished = true; onDone(); } };
    utterance.onend = finish;
    utterance.onerror = finish;
    setTimeout(finish, Math.min(60000, 4000 + clean.length * 90));
    window.speechSynthesis.speak(utterance);
    try { window.speechSynthesis.resume(); } catch { /* ignore */ }
  }, []);

  const speak = useCallback(async (text: string, onDone: () => void) => {
    const clean = cleanForSpeech(text);
    if (!clean) { onDone(); return; }
    status('Awaaz bana raha hoon...');
    let finished = false;
    const finish = () => { if (!finished) { finished = true; onDone(); } };
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      const res = await fetch('/api/tts', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
        body: JSON.stringify({ text: clean }),
      });
      clearTimeout(timeoutId);
      if (!res.ok) {
        const d = await res.json().catch(() => ({} as any));
        throw new Error(d.error || `Awaaz server error ${res.status}`);
      }
      const blob = await res.blob();
      if (!blob.size) throw new Error('Awaaz khali aayi');
      if (!activeRef.current) { finish(); return; }
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      const audio = audioRef.current || new Audio();
      audioRef.current = audio;
      audio.src = url;
      audio.onended = finish;
      audio.onerror = () => { status('Awaaz nahi chali, browser awaaz try kar raha hoon...'); speakFallback(clean, finish); };
      setTimeout(finish, Math.min(90000, 8000 + clean.length * 110));
      status('Jawab suna raha hoon...');
      await audio.play();
    } catch (err: any) {
      console.error('[VOICE] tts failed', err);
      if (!activeRef.current) { finish(); return; }
      status(`Awaaz mein dikkat: ${err?.message || err}. Browser awaaz try kar raha hoon...`);
      speakFallback(clean, finish);
    }
  }, [speakFallback, status]);

  const askAndSpeak = useCallback(async (question: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setVoiceState('speaking');
    setLastQuestion(question);
    setLastAnswer('');
    status(`Suna: "${question}" — jawab ban raha hai, kuch second...`);
    historyRef.current = [...historyRef.current.slice(-8), { role: 'user', content: question }];
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);
      const res = await fetch('/api/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
        body: JSON.stringify({
          voice: true,
          role: 'general',
          messages: historyRef.current.map((m, i) =>
            i === historyRef.current.length - 1 && contextRef.current
              ? { role: m.role, content: `${m.content}\nContext: ${contextRef.current}` }
              : m),
        }),
      });
      clearTimeout(timeoutId);
      const data = await res.json().catch(() => ({} as any));
      if (!res.ok) throw new Error(data.error || `Jawab server error ${res.status}`);
      const answer = data.message?.content || data.reply || '';
      if (!answer) throw new Error('Jawab khali aaya');
      historyRef.current = [...historyRef.current, { role: 'model', content: answer }];
      setLastAnswer(answer);
      if (!activeRef.current) return;
      speak(answer, () => {
        busyRef.current = false;
        if (activeRef.current) startListeningRef.current();
      });
    } catch (err: any) {
      console.error('[VOICE] chat error', err);
      busyRef.current = false;
      if (!activeRef.current) return;
      const msg = err?.name === 'AbortError' ? 'Jawab aane mein bahut der ho gayi' : (err?.message || String(err));
      setVoiceState('error');
      setLastAnswer(`Dikkat: ${msg}. Ek baar phir boliye.`);
      status(`Dikkat: ${msg}. Phir sun raha hoon, dobara boliye...`);
      setTimeout(() => { if (activeRef.current && !busyRef.current) startListeningRef.current(); }, 2500);
    }
  }, [speak, status]);

  const transcribeAndAsk = useCallback(async (blob: Blob, mime: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setVoiceState('speaking');
    status('Aapki baat samajh raha hoon...');
    try {
      const ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : 'webm';
      const fd = new FormData();
      fd.append('file', blob, `voice.${ext}`);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);
      const res = await fetch('/api/transcribe', {
        method: 'POST',
        signal: controller.signal,
        headers: await authHeaders(),
        body: fd,
      });
      clearTimeout(timeoutId);
      const data = await res.json().catch(() => ({} as any));
      if (!res.ok) throw new Error(data.error || `Samajhne wala server error ${res.status}`);
      const text = String(data.text || '').trim();
      busyRef.current = false;
      if (!activeRef.current) return;
      if (!text) {
        status('Kuch suna nahi. Thoda zor se, phir boliye...');
        setVoiceState('listening');
        setTimeout(() => { if (activeRef.current && !busyRef.current) startListeningRef.current(); }, 600);
        return;
      }
      askAndSpeak(text);
    } catch (err: any) {
      console.error('[VOICE] transcribe error', err);
      busyRef.current = false;
      if (!activeRef.current) return;
      const msg = err?.name === 'AbortError' ? 'Baat samajhne mein bahut der ho gayi' : (err?.message || String(err));
      setVoiceState('error');
      setLastAnswer(`Dikkat: ${msg}`);
      status(`Dikkat: ${msg}. Phir sun raha hoon...`);
      setTimeout(() => { if (activeRef.current && !busyRef.current) startListeningRef.current(); }, 2500);
    }
  }, [askAndSpeak, status]);

  // ---- Primary: MediaRecorder + silence detection (Safari-safe) ----
  const recordOnce = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || !activeRef.current || busyRef.current) return;
    const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']
      .find(m => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || '';
    let recorder: MediaRecorder;
    try {
      recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch (err: any) {
      status(`Recording shuru nahi hui: ${err?.message || err}`);
      return;
    }
    recorderRef.current = recorder;
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onerror = (e: any) => status(`Recording error: ${e?.error?.message || 'unknown'}`);
    recorder.onstop = () => {
      cancelAnimationFrame(rafRef.current);
      if (!activeRef.current || busyRef.current) return;
      const blob = new Blob(chunks, { type: recorder.mimeType || mime || 'audio/webm' });
      if (blob.size < 1200) {
        status('Kuch suna nahi. Boliye, main sun raha hoon...');
        setTimeout(() => { if (activeRef.current && !busyRef.current) startListeningRef.current(); }, 500);
        return;
      }
      transcribeAndAsk(blob, blob.type);
    };

    // Awaaz ka level dekho: bolna shuru ho, phir 1.5s chup = sawal khatm.
    let analyser: AnalyserNode | null = null;
    let audioCtx: AudioContext | null = null;
    try {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
    } catch { analyser = null; }

    const startedAt = Date.now();
    let speechAt = 0;
    let lastLoudAt = 0;
    const data = new Uint8Array(analyser ? analyser.fftSize : 0);
    const tick = () => {
      if (!activeRef.current || recorder.state === 'inactive') { audioCtx?.close().catch(() => {}); return; }
      const now = Date.now();
      if (analyser) {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / data.length);
        if (rms > 0.018) {
          if (!speechAt) { speechAt = now; status('Sun raha hoon... bolte rahiye'); }
          lastLoudAt = now;
        }
      }
      const spoke = speechAt > 0;
      const silenceDone = spoke && now - lastLoudAt > 1500 && now - startedAt > 900;
      const tooLong = now - startedAt > 30000;
      const analyserDead = !analyser && now - startedAt > 12000;
      if (silenceDone || tooLong || analyserDead) {
        try { recorder.stop(); } catch { /* ignore */ }
        audioCtx?.close().catch(() => {});
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    try {
      recorder.start(250);
      setVoiceState('listening');
      status('Sun raha hoon... apna sawal boliye');
      rafRef.current = requestAnimationFrame(tick);
    } catch (err: any) {
      status(`Recording shuru nahi hui: ${err?.message || err}`);
    }
  }, [status, transcribeAndAsk]);

  // ---- Fallback: browser SpeechRecognition (sirf MediaRecorder na ho to) ----
  const recognizeOnce = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceState('error');
      status('Is browser mein recording supported nahi hai. Chrome mein kholiye ya chat mein type kijiye.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';
    let got = false;
    recognition.onstart = () => { setVoiceState('listening'); status('Sun raha hoon... apna sawal boliye'); };
    recognition.onresult = (event: any) => {
      let finalText = '';
      let interim = '';
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript;
        else interim += event.results[i][0].transcript;
      }
      if (interim.trim()) { setLastQuestion(interim.trim()); status(`Sun raha hoon: "${interim.trim()}"`); }
      if (finalText.trim() && !got) { got = true; askAndSpeak(finalText.trim()); }
    };
    recognition.onerror = (event: any) => {
      status(`Sunne mein dikkat: ${event.error}. Phir try kar raha hoon...`);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') cleanup();
    };
    recognition.onend = () => {
      if (activeRef.current && !busyRef.current && !got) {
        setTimeout(() => { if (activeRef.current && !busyRef.current) startListeningRef.current(); }, 600);
      }
    };
    recognitionRef.current = recognition;
    try { recognition.start(); } catch { setTimeout(() => startListeningRef.current(), 600); }
  }, [askAndSpeak, cleanup, status]);

  const startListening = useCallback(() => {
    if (!activeRef.current || busyRef.current) return;
    if (streamRef.current && typeof MediaRecorder !== 'undefined') recordOnce();
    else recognizeOnce();
  }, [recordOnce, recognizeOnce]);
  const startListeningRef = useRef(startListening);
  startListeningRef.current = startListening;

  const startVoiceMode = useCallback(async (initialContext?: string) => {
    try {
      status('Mic check kar raha hoon...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      contextRef.current = initialContext || '';
      historyRef.current = [];
      setLastQuestion('');
      setLastAnswer('');
      // Safari autoplay: click ke andar hi audio element unlock karo.
      try {
        const audio = audioRef.current || new Audio();
        audioRef.current = audio;
        audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
        await audio.play().catch(() => {});
        audio.pause();
      } catch { /* ignore */ }
      activeRef.current = true;
      busyRef.current = false;
      setIsVoiceMode(true);
      setVoiceState('connecting');
      if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
      // Pehle chhota salaam bolkar awaaz test ho jati hai; phir sunna shuru.
      busyRef.current = true;
      setVoiceState('speaking');
      speak('Namaste, main Legal Advisories se hoon. Apna sawal boliye.', () => {
        busyRef.current = false;
        if (activeRef.current) startListeningRef.current();
      });
    } catch (err: any) {
      console.error('[VOICE] mic denied', err);
      setVoiceState('error');
      status(`Mic nahi mila: ${err?.message || err}. Browser mein mic allow karke phir voice button dabayein.`);
      alert('Microphone access chahiye. Browser mein mic allow karke phir try karein.');
      cleanup();
    }
  }, [cleanup, speak, status]);

  return {
    isVoiceMode,
    voiceState,
    voiceStatus,
    lastQuestion,
    lastAnswer,
    startVoiceMode,
    stopVoiceMode: cleanup,
  };
}
