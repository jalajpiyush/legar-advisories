import { useState, useRef, useCallback } from 'react';

// Voice assistant (browser-based).
//
// Pehle ye hook ek live WebSocket (`/live`) se judta tha jo sirf purane
// Node server (server.ts, Gemini Live) par tha. Cloudflare Pages par woh
// server hai hi nahi, isliye voice mode hamesha error par atak jata tha.
//
// Ab flow poora browser + maujooda backend se chalta hai, UI same hai:
//   bolna  -> browser SpeechRecognition (en-IN, Hinglish samajhta hai)
//   jawab  -> POST /api/chat (wahi lawyer-style AI jo chat mein hai)
//   sunna  -> browser speechSynthesis (Hindi/Hinglish awaaz)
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

  const activeRef = useRef(false);
  const busyRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const historyRef = useRef<Msg[]>([]);
  const contextRef = useRef<string>('');

  const cleanup = useCallback(() => {
    activeRef.current = false;
    busyRef.current = false;
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    recognitionRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState('idle');
    setIsVoiceMode(false);
    console.log('[VOICE] voice mode closed');
  }, []);

  const speak = useCallback((text: string, onDone: () => void) => {
    const clean = cleanForSpeech(text);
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
    // Kuch browsers mein onend kabhi nahi aata; safety timeout.
    setTimeout(finish, Math.min(60000, 4000 + clean.length * 90));
    window.speechSynthesis.speak(utterance);
  }, []);

  const askAndSpeak = useCallback(async (question: string) => {
    busyRef.current = true;
    setVoiceState('speaking');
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
      const timeoutId = setTimeout(() => controller.abort(), 45000);
      const res = await fetch('/api/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, role: 'general' }),
      });
      clearTimeout(timeoutId);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Server responded with status ${res.status}`);
      const answer = data.message?.content || data.reply || '';
      if (!answer) throw new Error('Empty answer');
      historyRef.current = [...historyRef.current, { role: 'model', content: answer }];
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
    recognition.interimResults = false;
    recognition.lang = 'en-IN'; // Indian English + Hinglish dono samajhta hai
    recognition.maxAlternatives = 1;

    let gotResult = false;
    recognition.onstart = () => setVoiceState('listening');
    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) transcript += event.results[i][0].transcript;
      }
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
    startVoiceMode,
    stopVoiceMode: cleanup,
  };
}
