import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  RotateCcw, 
  ChevronDown, 
  Sparkles, 
  Building2, 
  Layers, 
  ArrowRight,
  Maximize2,
  Minimize2
} from 'lucide-react';

interface ScrollVideoHeroProps {
  onEnter: () => void;
  onRequestDemo: () => void;
}

interface PhaseInfo {
  name: string;
  sub: string;
  desc: string;
  floor: string;
  height: string;
  progressRange: [number, number];
}

const PHASES: PhaseInfo[] = [
  {
    name: 'Foundation & Deep Substructure',
    sub: 'Excavation & Rebar Piling',
    desc: 'Heavy reinforced rebar grid and high-grade foundation concrete slabs laid at golden sunset.',
    floor: 'Sub-Level -2',
    height: '0 m',
    progressRange: [0, 0.2]
  },
  {
    name: 'Structural Superstructure',
    sub: 'Concrete Decking & Column Erection',
    desc: 'Columns, floor slabs, and rebar rapidly assemble floor by floor rising up against the sky.',
    floor: 'Level 24',
    height: '115 m',
    progressRange: [0.2, 0.45]
  },
  {
    name: 'Interior Craftsmanship & MEP',
    sub: 'Arc Welding & Precision Steel',
    desc: 'High-altitude interior framing with molten welding sparks flying across the expansive floor.',
    floor: 'Level 42',
    height: '210 m',
    progressRange: [0.45, 0.72]
  },
  {
    name: 'Sky Penthouse & Crown',
    sub: 'Iconic Architectural Pediment',
    desc: 'The golden crown locks into place featuring the prestigious ST REGIS emblem overlooking Dubai.',
    floor: 'Level 58',
    height: '295 m',
    progressRange: [0.72, 0.88]
  },
  {
    name: 'The St. Regis Residences',
    sub: 'Completed Masterpiece Reveal',
    desc: 'Panoramic aerial reveal of the completed golden luxury skyscraper standing tall in Dubai skyline.',
    floor: 'Level 60 (Crown)',
    height: '320 m',
    progressRange: [0.88, 1.0]
  }
];

export function ScrollVideoHero({ onEnter, onRequestDemo }: ScrollVideoHeroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [progress, setProgress] = useState(0);
  const [scrollDirection, setScrollDirection] = useState<'down' | 'up' | 'idle'>('idle');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [activePhaseIndex, setActivePhaseIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const prevProgressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sparkNoiseNodeRef = useRef<AudioNode | null>(null);

  // Sound Synthesizer via Web Audio API (No external mp3 needed)
  const initAudio = () => {
    if (audioCtxRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    } catch {
      // Audio not supported or blocked
    }
  };

  const playChime = useCallback(() => {
    if (isMuted || !audioCtxRef.current) return;
    try {
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (Luxury Chord)
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.08);
        
        gain.gain.setValueAtTime(0.001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.08 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 1.2);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 1.3);
      });
    } catch {
      // ignore
    }
  }, [isMuted]);

  // Handle Spark Sound Effects during Welding Phase
  useEffect(() => {
    if (isMuted || !audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    if (activePhaseIndex === 2 && (scrollDirection !== 'idle' || isPlaying)) {
      if (!sparkNoiseNodeRef.current) {
        try {
          const bufferSize = ctx.sampleRate * 0.1;
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.05;
          }
          const noise = ctx.createBufferSource();
          noise.buffer = buffer;
          noise.loop = true;

          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = 3200;
          filter.Q.value = 3.0;

          const gain = ctx.createGain();
          gain.gain.value = 0.04;

          noise.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          noise.start();

          sparkNoiseNodeRef.current = noise;
        } catch {
          // ignore
        }
      }
    } else {
      if (sparkNoiseNodeRef.current) {
        try {
          (sparkNoiseNodeRef.current as AudioBufferSourceNode).stop();
        } catch {
          // ignore
        }
        sparkNoiseNodeRef.current = null;
      }
    }
  }, [activePhaseIndex, scrollDirection, isPlaying, isMuted]);

  // Video Scrubbing & Canvas Spark System
  useEffect(() => {
    let lastTime = performance.now();
    const sparks: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      size: number;
      color: string;
    }> = [];

    const colors = ['#FFF5CC', '#FFD700', '#FF8C00', '#FF4500', '#FFFFFF'];

    const renderLoop = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      // Smooth Lerp between current progress and target progress
      const target = targetProgressRef.current;
      const current = prevProgressRef.current;
      const nextProgress = current + (target - current) * 0.14;
      prevProgressRef.current = nextProgress;
      setProgress(nextProgress);

      // Determine active phase
      const pIdx = PHASES.findIndex(
        p => nextProgress >= p.progressRange[0] && nextProgress <= p.progressRange[1]
      );
      if (pIdx !== -1 && pIdx !== activePhaseIndex) {
        setActivePhaseIndex(pIdx);
        if (pIdx === 4 && nextProgress > 0.95) {
          playChime();
        }
      }

      // Update Video Current Time
      if (videoRef.current && videoRef.current.duration) {
        const duration = videoRef.current.duration;
        const targetTime = nextProgress * duration;
        // Apply smooth seek
        if (Math.abs(videoRef.current.currentTime - targetTime) > 0.02) {
          videoRef.current.currentTime = targetTime;
        }
      }

      // Render Dynamic Spark Particles on Canvas (especially active during welding phase 2)
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Welding Phase (progress 0.45 - 0.72)
          if (nextProgress >= 0.42 && nextProgress <= 0.75) {
            const intensity = 1 - Math.abs((nextProgress - 0.58) / 0.16);
            const spawnCount = Math.floor(Math.random() * (4 + intensity * 8));

            // Origin of welding arc (central-lower right area of floor)
            const originX = canvas.width * 0.58;
            const originY = canvas.height * 0.62;

            for (let i = 0; i < spawnCount; i++) {
              const angle = Math.PI * 0.8 + (Math.random() - 0.5) * Math.PI * 0.9;
              const speed = (120 + Math.random() * 320) * (0.8 + intensity * 0.5);
              sparks.push({
                x: originX + (Math.random() - 0.5) * 16,
                y: originY + (Math.random() - 0.5) * 12,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 60,
                life: 1.0,
                maxLife: 0.35 + Math.random() * 0.6,
                size: 1.2 + Math.random() * 2.8,
                color: colors[Math.floor(Math.random() * colors.length)]
              });
            }

            // Draw glowing welding flash
            const glowGradient = ctx.createRadialGradient(
              originX, originY, 4,
              originX, originY, 140 * intensity
            );
            glowGradient.addColorStop(0, `rgba(255, 240, 200, ${0.4 * intensity})`);
            glowGradient.addColorStop(0.3, `rgba(255, 170, 50, ${0.2 * intensity})`);
            glowGradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
            ctx.fillStyle = glowGradient;
            ctx.beginPath();
            ctx.arc(originX, originY, 140 * intensity, 0, Math.PI * 2);
            ctx.fill();
          }

          // Ambient dust motes in golden light
          if (nextProgress < 0.35 || nextProgress > 0.85) {
            if (Math.random() < 0.2 && sparks.length < 80) {
              sparks.push({
                x: Math.random() * canvas.width,
                y: canvas.height + 10,
                vx: (Math.random() - 0.5) * 20,
                vy: -20 - Math.random() * 40,
                life: 1.0,
                maxLife: 2.0 + Math.random() * 2.0,
                size: 1.0 + Math.random() * 1.5,
                color: '#FFD384'
              });
            }
          }

          // Update & Draw sparks
          for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.life -= dt / s.maxLife;
            if (s.life <= 0) {
              sparks.splice(i, 1);
              continue;
            }

            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.vy += 380 * dt; // gravity

            ctx.save();
            ctx.globalAlpha = Math.max(s.life, 0);
            ctx.fillStyle = s.color;
            ctx.shadowColor = s.color;
            ctx.shadowBlur = s.size * 3;

            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(renderLoop);
    };

    animationFrameRef.current = requestAnimationFrame(renderLoop);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [activePhaseIndex, playChime]);

  // Window Resize to sync canvas dimensions
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Scroll Listener on Main Page
  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      if (isPlaying) return; // if user pressed auto-play, let timer drive progress

      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const scrollableDistance = rect.height - window.innerHeight;

      if (scrollableDistance <= 0) return;

      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY + 2) {
        setScrollDirection('down');
      } else if (currentScrollY < lastScrollY - 2) {
        setScrollDirection('up');
      } else {
        setScrollDirection('idle');
      }
      lastScrollY = currentScrollY;

      // Calculate progress 0 to 1 based on how far container has scrolled past top
      const scrolledPastTop = -rect.top;
      const rawProgress = Math.min(Math.max(scrolledPastTop / scrollableDistance, 0), 1);
      targetProgressRef.current = rawProgress;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isPlaying]);

  // Auto-Play Timer
  useEffect(() => {
    if (!isPlaying) return;
    let localProg = targetProgressRef.current;
    const interval = setInterval(() => {
      localProg += 0.005;
      if (localProg >= 1.0) {
        localProg = 1.0;
        setIsPlaying(false);
      }
      targetProgressRef.current = localProg;

      // Also gently scroll page along with auto-play
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const total = containerRef.current.clientHeight - window.innerHeight;
        const targetScrollTop = window.scrollY + rect.top + localProg * total;
        window.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
      }
    }, 40);

    return () => clearInterval(interval);
  }, [isPlaying]);

  // Jump to Phase Helper
  const jumpToPhase = (index: number) => {
    const targetProg = PHASES[index].progressRange[0] + 0.05;
    targetProgressRef.current = targetProg;
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const total = containerRef.current.clientHeight - window.innerHeight;
      const targetScrollTop = window.scrollY + rect.top + targetProg * total;
      window.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
    }
  };

  const handleReset = () => {
    targetProgressRef.current = 0;
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + rect.top, behavior: 'smooth' });
    }
  };

  const currentPhase = PHASES[activePhaseIndex] || PHASES[0];

  return (
    <div 
      ref={containerRef} 
      id="scroll-video-hero"
      className="relative h-[420vh] bg-black text-white selection:bg-amber-500/30 selection:text-amber-200"
    >
      {/* Pinned Viewport Container */}
      <div className={`sticky top-0 h-screen w-full overflow-hidden bg-black flex flex-col justify-between ${isFullscreen ? 'z-50' : 'z-20'}`}>
        
        {/* Background Media Engine */}
        <div className="absolute inset-0 w-full h-full">
          {/* Main MP4 Video Scrubber */}
          <video
            ref={videoRef}
            src="/st_regis_construction.mp4"
            className="w-full h-full object-cover object-center filter brightness-[0.92] contrast-[1.05]"
            muted
            playsInline
            preload="auto"
            onLoadedData={() => setVideoLoaded(true)}
          />

          {/* High-Res Static Frame Fallback and Layer Transitions */}
          {!videoLoaded && (
            <div className="absolute inset-0 bg-black">
              <img 
                src="/st_regis_frames/frame_01.jpg" 
                alt="St Regis Dubai Construction Foundation" 
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Cinematic Vignette & Depth Gradients */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/70 pointer-events-none" />
          <div className="absolute inset-0 bg-radial-[at_50%_50%] from-transparent via-black/20 to-black/80 pointer-events-none" />

          {/* Procedural Canvas Sparks & Dust Physics */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          />
        </div>

        {/* TOP BAR: Navigation & Architectural Telemetry */}
        <div className="relative z-30 pt-24 md:pt-28 px-6 md:px-12 flex flex-wrap items-center justify-between gap-4 max-w-[1500px] mx-auto w-full">
          {/* Left: Building Identity & Badges */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-400/40 backdrop-blur-md flex items-center justify-center">
              <Building2 className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-semibold tracking-widest text-amber-400 uppercase">
                  THE ST. REGIS RESIDENCES
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  DUBAI
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-serif text-white tracking-tight flex items-center gap-2">
                Vertical Construction Ascent
              </h2>
            </div>
          </div>

          {/* Right: Real-Time Construction Telemetry */}
          <div className="flex items-center gap-4 bg-black/60 backdrop-blur-xl border border-white/10 rounded-xl px-4 py-2 text-xs md:text-sm">
            <div className="flex flex-col text-right pr-3 border-r border-white/15">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400">Elevation</span>
              <span className="font-mono font-bold text-amber-300 text-sm md:text-base">
                {Math.round(progress * 320)} m / 320 m
              </span>
            </div>
            <div className="flex flex-col text-right pr-3 border-r border-white/15">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400">Current Level</span>
              <span className="font-mono font-medium text-white">
                {currentPhase.floor}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text-[10px] uppercase tracking-wider text-neutral-400">Completed</span>
              <span className="font-mono font-bold text-emerald-400">
                {Math.round(progress * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* CENTER OVERLAY: Dynamic Phase Titles & St. Regis Reveal */}
        <div className="relative z-30 px-6 md:px-12 max-w-[1500px] mx-auto w-full my-auto flex flex-col justify-center">
          <div className="max-w-3xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePhaseIndex}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="space-y-4"
              >
                {/* Phase Tag */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 border border-amber-500/40 backdrop-blur-md">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  <span className="text-xs font-semibold uppercase tracking-widest text-amber-200">
                    Phase 0{activePhaseIndex + 1} — {currentPhase.sub}
                  </span>
                </div>

                {/* Big Display Title */}
                <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-serif text-white tracking-tight leading-[1.08] drop-shadow-2xl">
                  {currentPhase.name}
                </h1>

                {/* Subtitle / Description */}
                <p className="text-base sm:text-lg md:text-xl text-neutral-200 font-light leading-relaxed max-w-2xl drop-shadow-md">
                  {currentPhase.desc}
                </p>

                {/* Prominent Golden Branding on Phase 4 & 5 */}
                {activePhaseIndex >= 3 && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="pt-2 flex items-center gap-4"
                  >
                    <div className="px-4 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 backdrop-blur-md">
                      <span className="text-xs md:text-sm font-serif tracking-[0.25em] text-amber-300 font-bold uppercase">
                        ST REGIS RESIDENCES • DOWNTOWN DUBAI
                      </span>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* BOTTOM SECTION: Scrubbing Controls, Milestones & Scroll Guides */}
        <div className="relative z-30 pb-8 px-6 md:px-12 max-w-[1500px] mx-auto w-full space-y-4">
          
          {/* Phase Selector Pills (Clickable milestones) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {PHASES.map((phase, idx) => {
              const isActive = activePhaseIndex === idx;
              return (
                <button
                  key={phase.name}
                  onClick={() => jumpToPhase(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-300 flex items-center gap-2 whitespace-nowrap backdrop-blur-md ${
                    isActive
                      ? 'bg-amber-400 text-black shadow-lg shadow-amber-500/20 scale-105 font-semibold'
                      : 'bg-white/10 hover:bg-white/20 text-neutral-300 border border-white/10'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-black' : 'bg-amber-400'}`} />
                  <span>0{idx + 1}. {phase.sub}</span>
                </button>
              );
            })}
          </div>

          {/* Floating Control Bar */}
          <div className="bg-black/75 backdrop-blur-2xl border border-white/15 rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-4 shadow-2xl">
            
            {/* Left: Play/Pause, Reset, Audio, Fullscreen */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => {
                  initAudio();
                  setIsPlaying(!isPlaying);
                }}
                className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                  isPlaying 
                    ? 'bg-amber-500 text-black font-semibold shadow-md shadow-amber-500/30' 
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
                title={isPlaying ? 'Pause Auto-Scrub' : 'Auto-Play Animation'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause' : 'Auto Play'}</span>
              </button>

              <button
                onClick={handleReset}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Reset to Ground Level (0%)"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  initAudio();
                  setIsMuted(!isMuted);
                }}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                title={isMuted ? 'Enable Sound Atmosphere' : 'Mute Sound'}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-neutral-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
              </button>

              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="hidden sm:block p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                title={isFullscreen ? 'Exit Fullscreen' : 'Immersive Mode'}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>

            {/* Center: Live Scrubber Progress Slider */}
            <div className="flex-1 min-w-[200px] max-w-xl flex items-center gap-3">
              <span className="font-mono text-xs text-neutral-400">0%</span>
              <div className="relative flex-1 h-3 bg-white/10 rounded-full overflow-hidden cursor-pointer">
                {/* Visual Segments */}
                <div 
                  className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-200 transition-all duration-75 rounded-full relative"
                  style={{ width: `${Math.min(Math.max(progress * 100, 0), 100)}%` }}
                >
                  <div className="absolute right-0 top-0 bottom-0 w-2 bg-white rounded-full shadow-[0_0_12px_#fff]" />
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-amber-300">
                {Math.round(progress * 100)}%
              </span>
            </div>

            {/* Right: Enter Application CTA */}
            <div className="flex items-center gap-2">
              <button
                onClick={onRequestDemo}
                className="hidden md:inline-flex px-4 py-2 border border-white/20 hover:border-white/40 text-xs sm:text-sm font-medium rounded-xl text-neutral-200 transition-colors"
              >
                Request Consultation
              </button>
              <button
                onClick={onEnter}
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black font-semibold text-xs sm:text-sm rounded-xl shadow-lg shadow-amber-500/25 transition-all"
              >
                <span>Enter Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Scroll Feedback Pill */}
          <div className="flex items-center justify-center pt-1">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/60 border border-white/10 backdrop-blur-md text-[11px] sm:text-xs text-neutral-300">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
              <span>
                {scrollDirection === 'down' && '▲ Building Superstructure (Scrolling Down)'}
                {scrollDirection === 'up' && '▼ Reversing Construction (Scrolling Up)'}
                {scrollDirection === 'idle' && 'Scroll page up & down to animate building construction'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400 animate-bounce ml-1" />
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
