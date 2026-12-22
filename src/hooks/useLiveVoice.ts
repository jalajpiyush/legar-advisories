import { useState, useRef, useCallback } from 'react';
import { auth } from '../lib/auth';

// Voice assistant (browser-based).
//
// Pehle ye hook ek live WebSocket (`/live`) se judta tha jo sirf purane
// Node server (server.ts, Gemini Live) par tha. Cloudflare Pages par woh
// server hai hi nahi, isliye voice mode hamesha error par atak jata tha.
//
// Ab flow poora browser + maujooda backend se chalta hai, UI same hai:
//   bolna  -> browser SpeechRecognition (en-IN, Hinglish samajhta hai)
//   jawab  -> POST /api/chat (wahi lawyer-style AI jo chat mein hai)
//   sunna  -> POST /api/tts (OpenAI audio). Browser speechSynthesis Safari
//             par aksar chup reh jata tha (voices load nahi, async ke baad
//             utterance cancel), isliye woh sirf fallback hai.
// Jawab ke baad mic khud phir sunne lagta hai, jab tak user End na dabaye.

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

export function useLiveVoice() {
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [lastQuestion, setLastQuestion] = useState('');
  const [lastAnswer, setLastAnswer] = useState('');

  const activeRef = useRef(false);
  const busyRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const historyRef = useRef<Msg[]>([]);
  const contextRef = useRef<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string>('');

  const cleanup = useCallback(() => {
    activeRef.current = false;
    busyRef.current = false;
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    recognitionRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    try { audioRef.current?.pause(); } catch { /* ignore */ }
    if (audioUrlRef.current) { URL.revokeObjectURL(audioUrlRef.current); audioUrlRef.current = ''; }
    setVoiceState('idle');
    setIsVoiceMode(false);
    console.log('[VOICE] voice mode closed');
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
    utterance.rate = 1.0;
    let finished = false;
    const finish = () => { if (!finished) { finished = true; onDone(); } };
    utterance.onend = finish;
    utterance.onerror = finish;
    setTimeout(finish, Math.min(60000, 4000 + clean.length * 90));
    window.speechSynthesis.speak(utterance);
    // Safari kabhi-kabhi paused reh jata hai.
    try { window.speechSynthesis.resume(); } catch { /* ignore */ }
  }, []);

  const speak = useCallback(async (text: string, onDone: () => void) => {
    const clean = cleanForSpeech(text);
    if (!clean) { onDone(); return; }
    let finished = false;
    const finish = () => { if (!finished) { finished = true; onDone(); } };
    try {
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      const res = await fetch('/api/tts', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text: clean }),
      });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error(`TTS status ${res.status}`);
      const blob = await res.blob();
      if (!blob.size) throw new Error('Empty audio');
      if (!activeRef.current) { finish(); return; }
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      // Wahi audio element jo button click par unlock hua tha (Safari autoplay).
      const audio = audioRef.current || new Audio();
      audioRef.current = audio;
      audio.src = url;
      audio.onended = finish;
      audio.onerror = () => speakFallback(clean, finish);
      setTimeout(finish, Math.min(90000, 8000 + clean.length * 110));
      await audio.play();
    } catch (err) {
      console.error('[VOICE] tts failed, browser voice fallback', err);
      if (activeRef.current) speakFallback(clean, finish);
      else finish();
    }
  }, [speakFallback]);

  const askAndSpeak = useCallback(async (question: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setVoiceState('speaking');
    setLastQuestion(question);
    setLastAnswer('');
    historyRef.current = [...historyRef.current.slice(-8), { role: 'user', content: question }];
    try {
      const voiceInstruction =
        '\n\n(Voice mode: jawab bolkar sunaya jayega. Sirf 3-5 chhoti lines mein, aasan Hinglish/Hindi mein jawab do jaise vakil client se baat karta hai. Markdown, bullet, heading mat use karo. Zaroori dhara/section aur agla kadam zaroor batao.)';
      const messages = historyRef.current.map((m, i) =>
        i === historyRef.current.length - 1
          ? { role: m.role, content: m.content + voiceInstruction + (contextRef.current ? `\nContext: ${contextRef.current}` : '') }
          : m,
      );
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      const res = await fetch('/api/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ messages, role: 'general' }),
      });
      clearTimeout(timeoutId);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Server responded with status ${res.status}`);
      const answer = data.message?.content || data.reply || '';
      if (!answer) throw new Error('Empty answer');
      historyRef.current = [...historyRef.current, { role: 'model', content: answer }];
      setLastAnswer(answer);
      if (!activeRef.current) return;
      speak(answer, () => {
        busyRef.current = false;
        if (activeRef.current) startListeningRef.current();
      });
    } catch (err) {
      console.error('[VOICE] chat/speak error', err);
      busyRef.current = false;
      if (!activeRef.current) return;
      setVoiceState('error');
      setLastAnswer('Maaf kijiye, jawab lane mein dikkat aa gayi. Ek baar phir boliye.');
      speak('Maaf kijiye, jawab lane mein dikkat aa gayi. Ek baar phir boliye.', () => {
        if (activeRef.current) startListeningRef.current();
      });
    }
  }, [speak]);

  const startListening = useCallback(() => {
    if (!activeRef.current || busyRef.current) return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceState('error');
      alert('Is browser mein voice assistant supported nahi hai. Chrome mein kholkar try karein, ya chat mein type karke sawal puchein.');
      cleanup();
      return;
    }
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-IN'; // Indian English + Hinglish dono samajhta hai
    recognition.maxAlternatives = 1;

    let gotResult = false;
    recognition.onstart = () => setVoiceState('listening');
    recognition.onresult = (event: any) => {
      let transcript = '';
      let interim = '';
      for (let i = 0; i < event.results.length; ++i) {
        if (event.results[i].isFinal) transcript += event.results[i][0].transcript;
        else interim += event.results[i][0].transcript;
      }
      // Safari kabhi final nahi bhejta; suna hua screen par dikhao.
      if (interim.trim()) setLastQuestion(interim.trim());
      transcript = transcript || (event.results.length && event.results[event.results.length - 1].isFinal ? interim : '');
      transcript = transcript.trim();
      if (transcript) {
        gotResult = true;
        console.log('[VOICE] heard:', transcript);
        askAndSpeak(transcript);
      }
    };
    recognition.onerror = (event: any) => {
      console.error('[VOICE] recognition error', event.error);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        alert('Microphone permission chahiye. Browser mein mic allow karke phir voice button dabayein.');
        cleanup();
      }
      // 'no-speech' / 'aborted' par onend khud phir sunna shuru karega.
    };
    recognition.onend = () => {
      if (activeRef.current && !busyRef.current && !gotResult) {
        // Final transcript na aaya ho to suna hua interim hi sawal maan lo.
        setLastQuestion(prev => {
          const heard = prev.trim();
          if (heard && activeRef.current && !busyRef.current) {
            gotResult = true;
            askAndSpeak(heard);
          }
          return prev;
        });
        if (gotResult) return;
        // Chup rehne par session band na ho; thoda ruk kar phir suno.
        setTimeout(() => { if (activeRef.current && !busyRef.current) startListeningRef.current(); }, 400);
      }
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setVoiceState('listening');
    } catch (e) {
      console.error('[VOICE] recognition start failed', e);
      setTimeout(() => { if (activeRef.current && !busyRef.current) startListeningRef.current(); }, 600);
    }
  }, [askAndSpeak, cleanup]);

  const startListeningRef = useRef(startListening);
  startListeningRef.current = startListening;

  const startVoiceMode = useCallback(async (initialContext?: string) => {
    try {
      console.log('[VOICE] button clicked');
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        alert('Is browser mein voice assistant supported nahi hai. Chrome mein kholkar try karein, ya chat mein type karke sawal puchein.');
        setVoiceState('error');
        return;
      }
      // Mic permission pehle confirm karo taaki error saaf mile.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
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
      // Voices list garam kar lo (pehli baar khali hoti hai).
      if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
      startListeningRef.current();
    } catch (err) {
      console.error('[VOICE] mic permission denied', err);
      setVoiceState('error');
      alert('Microphone access chahiye. Browser mein mic allow karke phir try karein.');
      cleanup();
    }
  }, [cleanup]);

  return {
    isVoiceMode,
    voiceState,
    lastQuestion,
    lastAnswer,
    startVoiceMode,
    stopVoiceMode: cleanup,
  };
}
