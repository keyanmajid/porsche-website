import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import loaderManager from '../utils/loaderManager';
import { ArrowDown, Cpu, Shield, Zap, Activity, Sun, Layers, Wind, HelpCircle, ChevronRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const PorscheShowcase = () => {
  const triggerRef = useRef(null);
  const pinTargetRef = useRef(null);
  const canvasRef = useRef(null);
  const lastIndexRef = useRef(-1);
  const lastSeqRef = useRef(-1);

  // --- Perf-related refs ---
  const dprRef = useRef(1);
  const blurCacheRef = useRef({});
  const pendingFrameRef = useRef(null);
  const rafQueuedRef = useRef(false);

  // Loader state
  const [seqsState, setSeqsState] = useState({
    1: { loaded: false, progress: 0, images: [] },
    2: { loaded: false, progress: 0, images: [] },
    3: { loaded: false, progress: 0, images: [] },
  });

  const [scrollProgress, setScrollProgress] = useState(0);
  const [coords, setCoords] = useState({});
  const [activeStats, setActiveStats] = useState(false);

  const [statsValue, setStatsValue] = useState({
    zeroToSixty: 0,
    topSpeed: 0,
    maxPower: 0,
    maxTorque: 0,
  });
  const countersRef = useRef({
    zeroToSixty: 0,
    topSpeed: 0,
    maxPower: 0,
    maxTorque: 0,
  });
  const statsTriggeredRef = useRef(false);

  const [seq2TimedOut, setSeq2TimedOut] = useState(false);
  const [seq3TimedOut, setSeq3TimedOut] = useState(false);

  // Subscribe to loader updates
  useEffect(() => {
    const unsubscribe = loaderManager.subscribe((sequences) => {
      setSeqsState({
        1: { loaded: sequences[1].loaded, progress: sequences[1].progress, images: sequences[1].images },
        2: { loaded: sequences[2].loaded, progress: sequences[2].progress, images: sequences[2].images },
        3: { loaded: sequences[3].loaded, progress: sequences[3].progress, images: sequences[3].images },
      });
    });

    return unsubscribe;
  }, []);

  // Update target coordinates on resize
  useEffect(() => {
    const handleResize = () => {
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;

      const sw = 1280;
      const sh = 720;
      const r = Math.min(1.15, Math.max(cw / sw, ch / sh));
      const nw = sw * r;
      const nh = sh * r;
      const cx = (cw - nw) / 2;
      const cy = (ch - nh) / 2;

      setCoords({
        engine: { x: cx + 640 * r, y: cy + 320 * r },
        aero: { x: cx + 960 * r, y: cy + 240 * r },
        brakes: { x: cx + 800 * r, y: cy + 440 * r },
        diffuser: { x: cx + 880 * r, y: cy + 540 * r },
        headlights: { x: cx + 380 * r, y: cy + 340 * r },
        hood: { x: cx + 640 * r, y: cy + 300 * r },
        intakes: { x: cx + 480 * r, y: cy + 460 * r },
        splitter: { x: cx + 640 * r, y: cy + 580 * r }
      });
    };

    window.addEventListener('resize', handleResize);
    setTimeout(handleResize, 100);

    return () => window.removeEventListener('resize', handleResize);
  }, [seqsState[1].loaded]);

  // Main ScrollTrigger logic
  useEffect(() => {
    if (!seqsState[1].loaded || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';

    const buildBlurredBackdrop = (seqId) => {
      const seq = seqsState[seqId];
      const img = seq && seq.images && seq.images[0];
      if (!img) return;

      const w = canvas.width / dprRef.current;
      const h = canvas.height / dprRef.current;

      const sw = img.width;
      const sh = img.height;
      const rFull = Math.max(w / sw, h / sh);
      const bnw = sw * rFull;
      const bnh = sh * rFull;
      const bcx = (w - bnw) / 2;
      const bcy = (h - bnh) / 2;

      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.round(w));
      off.height = Math.max(1, Math.round(h));
      const octx = off.getContext('2d');
      octx.filter = 'blur(50px) brightness(0.35)';
      octx.drawImage(img, 0, 0, sw, sh, bcx, bcy, bnw, bnh);

      blurCacheRef.current[seqId] = { canvas: off, w, h, rFull };
    };

    const drawFrame = (seqId, index) => {
      if (lastSeqRef.current === seqId && lastIndexRef.current === index) return;

      const img = seqsState[seqId].images[index];
      if (!img) return;

      const w = canvas.width / dprRef.current;
      const h = canvas.height / dprRef.current;

      const sx = 0;
      const sy = 0;
      const sw = img.width;
      const sh = img.height;

      const rFull = Math.max(w / sw, h / sh);
      const r = Math.min(1.15, rFull);
      const nw = sw * r;
      const nh = sh * r;
      const cx = (w - nw) / 2;
      const cy = (h - nh) / 2;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      if (r < rFull) {
        let cached = blurCacheRef.current[seqId];
        if (!cached || cached.w !== w || cached.h !== h) {
          buildBlurredBackdrop(seqId);
          cached = blurCacheRef.current[seqId];
        }
        if (cached) {
          ctx.drawImage(cached.canvas, 0, 0, w, h);
        }
      }

      ctx.drawImage(img, sx, sy, sw, sh, cx, cy, nw, nh);

      // Patch out watermark
      const wmSrcX = 0.895 * sw;
      const wmSrcY = 0.81 * sh;
      const wmSrcW = 0.045 * sw;
      const wmSrcH = 0.075 * sh;

      const patchX = cx + wmSrcX * r;
      const patchY = cy + wmSrcY * r;
      const patchW = wmSrcW * r;
      const patchH = wmSrcH * r;

      const sampleSrcX = wmSrcX - wmSrcW * 1.3;
      ctx.drawImage(
        img,
        sampleSrcX, wmSrcY, wmSrcW, wmSrcH,
        patchX, patchY, patchW, patchH
      );

      lastIndexRef.current = index;
      lastSeqRef.current = seqId;
    };

    const scheduleFrame = (seqId, index) => {
      pendingFrameRef.current = { seqId, index };
      if (!rafQueuedRef.current) {
        rafQueuedRef.current = true;
        requestAnimationFrame(() => {
          const pending = pendingFrameRef.current;
          if (pending) drawFrame(pending.seqId, pending.index);
          rafQueuedRef.current = false;
        });
      }
    };

    const resizeCanvas = () => {
      // On mobile, cap DPR at 1.5 to save battery/performance
      const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      dprRef.current = dpr;

      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';

      blurCacheRef.current = {};
      lastSeqRef.current = -1;
      lastIndexRef.current = -1;

      if (lastSeqRef.current > 0 && lastIndexRef.current >= 0) {
        drawFrame(lastSeqRef.current, lastIndexRef.current);
      } else {
        drawFrame(1, 0);
      }
    };

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    const mainScroll = ScrollTrigger.create({
      trigger: triggerRef.current,
      start: 'top top',
      end: 'bottom bottom',
      pin: pinTargetRef.current,
      pinSpacing: false,
      scrub: 0.5,
      onUpdate: (self) => {
        const progress = self.progress;
        setScrollProgress(progress);

        if (progress <= 0.20) {
          const subProgress = progress / 0.20;
          const totalFrames = seqsState[1].images.length;
          const index = Math.min(totalFrames - 1, Math.floor(subProgress * totalFrames));
          scheduleFrame(1, index);
        }
        else if (progress > 0.20 && progress <= 0.35) {
          scheduleFrame(1, seqsState[1].images.length - 1);
        }
        else if (progress > 0.35 && progress <= 0.55) {
          if (seqsState[2].loaded) {
            const subProgress = (progress - 0.35) / 0.20;
            const totalFrames = seqsState[2].images.length;
            const index = Math.min(totalFrames - 1, Math.floor(subProgress * totalFrames));
            scheduleFrame(2, index);
          }
        }
        else if (progress > 0.55 && progress <= 0.70) {
          if (seqsState[2].loaded) {
            scheduleFrame(2, seqsState[2].images.length - 1);
          }
        }
        else if (progress > 0.70 && progress <= 0.90) {
          if (seqsState[3].loaded) {
            const subProgress = (progress - 0.70) / 0.20;
            const totalFrames = seqsState[3].images.length;
            const index = Math.min(totalFrames - 1, Math.floor(subProgress * totalFrames));
            scheduleFrame(3, index);
          }
        }
        else if (progress > 0.90) {
          if (seqsState[3].loaded) {
            scheduleFrame(3, seqsState[3].images.length - 1);
          }
        }
      }
    });

    ScrollTrigger.refresh();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      mainScroll.kill();
      pendingFrameRef.current = null;
    };
  }, [seqsState]);

  // Determine active explainer overlay callouts
  let activeFeature = null;
  let section = 'intro';

  if (scrollProgress <= 0.20) {
    section = 'intro';
  } else if (scrollProgress > 0.20 && scrollProgress <= 0.35) {
    section = 'rear';
    const sub = (scrollProgress - 0.20) / 0.15;
    if (sub > 0.05 && sub <= 0.25) activeFeature = 'engine';
    else if (sub > 0.28 && sub <= 0.48) activeFeature = 'aero';
    else if (sub > 0.51 && sub <= 0.71) activeFeature = 'brakes';
    else if (sub > 0.74 && sub <= 0.94) activeFeature = 'diffuser';
  } else if (scrollProgress > 0.35 && scrollProgress <= 0.55) {
    section = 'transition';
  } else if (scrollProgress > 0.55 && scrollProgress <= 0.70) {
    section = 'front';
    const sub = (scrollProgress - 0.55) / 0.15;
    if (sub > 0.05 && sub <= 0.25) activeFeature = 'headlights';
    else if (sub > 0.28 && sub <= 0.48) activeFeature = 'hood';
    else if (sub > 0.51 && sub <= 0.71) activeFeature = 'intakes';
    else if (sub > 0.74 && sub <= 0.94) activeFeature = 'splitter';
  } else if (scrollProgress > 0.70 && scrollProgress <= 0.90) {
    section = 'transition2';
  } else if (scrollProgress > 0.90) {
    section = 'stats';
  }

  // Animate stats counters
  const isStatsActive = section === 'stats';
  useEffect(() => {
    if (isStatsActive && !statsTriggeredRef.current) {
      statsTriggeredRef.current = true;
      setActiveStats(true);

      countersRef.current = { zeroToSixty: 0, topSpeed: 0, maxPower: 0, maxTorque: 0 };
      gsap.to(countersRef.current, {
        zeroToSixty: 2.15,
        topSpeed: 190,
        maxPower: 1019,
        maxTorque: 914,
        duration: 2.0,
        ease: 'power3.out',
        onUpdate: () => {
          setStatsValue({
            zeroToSixty: Number(countersRef.current.zeroToSixty.toFixed(2)),
            topSpeed: Math.floor(countersRef.current.topSpeed),
            maxPower: Math.floor(countersRef.current.maxPower),
            maxTorque: Math.floor(countersRef.current.maxTorque),
          });
        }
      });
    } else if (!isStatsActive) {
      statsTriggeredRef.current = false;
      setActiveStats(false);
    }
  }, [isStatsActive]);

  // Points
  const enginePoint = coords.engine || { x: 0, y: 0 };
  const aeroPoint = coords.aero || { x: 0, y: 0 };
  const brakesPoint = coords.brakes || { x: 0, y: 0 };
  const diffuserPoint = coords.diffuser || { x: 0, y: 0 };
  const headlightsPoint = coords.headlights || { x: 0, y: 0 };
  const hoodPoint = coords.hood || { x: 0, y: 0 };
  const intakesPoint = coords.intakes || { x: 0, y: 0 };
  const splitterPoint = coords.splitter || { x: 0, y: 0 };

  // Fallback loading states
  const isSeq2LoadingNeeded = scrollProgress > 0.30 && !seqsState[2].loaded && !seq2TimedOut;
  const isSeq3LoadingNeeded = scrollProgress > 0.65 && !seqsState[3].loaded && !seq3TimedOut;

  useEffect(() => {
    if (scrollProgress > 0.30 && !seqsState[2].loaded && !seq2TimedOut) {
      const timer = setTimeout(() => setSeq2TimedOut(true), 8000);
      return () => clearTimeout(timer);
    }
  }, [scrollProgress, seqsState, seq2TimedOut]);

  useEffect(() => {
    if (scrollProgress > 0.65 && !seqsState[3].loaded && !seq3TimedOut) {
      const timer = setTimeout(() => setSeq3TimedOut(true), 8000);
      return () => clearTimeout(timer);
    }
  }, [scrollProgress, seqsState, seq3TimedOut]);

  return (
    <div ref={triggerRef} className="relative w-full h-[2000vh] bg-black">
      <div ref={pinTargetRef} className="relative top-0 left-0 w-full h-screen overflow-hidden flex flex-col justify-between">

        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover z-0"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/50 z-[1] pointer-events-none" />

        {/* Section Indicators - Responsive */}
        <div className="absolute top-16 md:top-24 left-4 md:left-12 z-20 pointer-events-none max-w-[80%]">
          {section === 'intro' && (
            <div className="animate-fade-in">
              <p className="text-[8px] md:text-[10px] font-bold tracking-[0.4em] text-brand uppercase mb-1">01. AERODYNAMICS</p>
              <h2 className="text-lg md:text-3xl lg:text-5xl font-black tracking-wider uppercase text-white leading-tight">ACTIVE DESIGN</h2>
            </div>
          )}
          {section === 'rear' && (
            <div className="animate-fade-in">
              <p className="text-[8px] md:text-[10px] font-bold tracking-[0.4em] text-brand uppercase mb-1">02. DECONSTRUCTION</p>
              <h2 className="text-lg md:text-3xl lg:text-5xl font-black tracking-wider uppercase text-white leading-tight">REAR ASSEMBLY</h2>
            </div>
          )}
          {section === 'transition' && (
            <div className="animate-fade-in">
              <p className="text-[8px] md:text-[10px] font-bold tracking-[0.4em] text-brand uppercase mb-1">03. ROTATION</p>
              <h2 className="text-lg md:text-3xl lg:text-5xl font-black tracking-wider uppercase text-white leading-tight">AXIAL TRANSITION</h2>
            </div>
          )}
          {section === 'front' && (
            <div className="animate-fade-in">
              <p className="text-[8px] md:text-[10px] font-bold tracking-[0.4em] text-brand uppercase mb-1">04. ENGINEERING</p>
              <h2 className="text-lg md:text-3xl lg:text-5xl font-black tracking-wider uppercase text-white leading-tight">FRONT ASSEMBLY</h2>
            </div>
          )}
          {section === 'transition2' && (
            <div className="animate-fade-in">
              <p className="text-[8px] md:text-[10px] font-bold tracking-[0.4em] text-brand uppercase mb-1">05. PROFILE</p>
              <h2 className="text-lg md:text-3xl lg:text-5xl font-black tracking-wider uppercase text-white leading-tight">SIDE ALIGNMENT</h2>
            </div>
          )}
          {section === 'stats' && (
            <div className="animate-fade-in">
              <p className="text-[8px] md:text-[10px] font-bold tracking-[0.4em] text-brand uppercase mb-1">06. PERFORMANCE DATA</p>
              <h2 className="text-lg md:text-3xl lg:text-5xl font-black tracking-wider uppercase text-white leading-tight">SPECIFICATIONS</h2>
            </div>
          )}
        </div>

        {/* Scroll Helper - hidden on very small screens */}
        {scrollProgress < 0.05 && (
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none animate-pulse-slow hidden xs:flex">
            <span className="text-[8px] md:text-[9px] font-extrabold tracking-[0.3em] text-white/40 uppercase">
              Scroll down to explore
            </span>
            <ArrowDown className="w-3 h-3 md:w-4 md:h-4 text-white/40 animate-bounce" />
          </div>
        )}

        {/* Loading Overlays */}
        {isSeq2LoadingNeeded && (
          <div className="absolute inset-0 bg-black/95 z-40 flex items-center justify-center flex-col gap-3 transition-all duration-300">
            <div className="h-5 w-5 md:h-6 md:w-6 rounded-full border-2 border-brand border-t-transparent animate-spin"></div>
            <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.25em] text-white/40 uppercase">
              Analyzing Front Section ({seqsState[2].progress}%)
            </span>
          </div>
        )}

        {isSeq3LoadingNeeded && (
          <div className="absolute inset-0 bg-black/95 z-40 flex items-center justify-center flex-col gap-3 transition-all duration-300">
            <div className="h-5 w-5 md:h-6 md:w-6 rounded-full border-2 border-brand border-t-transparent animate-spin"></div>
            <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.25em] text-white/40 uppercase">
              Aligning Side Profile ({seqsState[3].progress}%)
            </span>
          </div>
        )}

        {/* SVG Connector Lines - responsive sizing */}
        <svg className="absolute inset-0 w-full h-full z-10 pointer-events-none">
          {/* Rear Explainer SVG paths */}
          {section === 'rear' && activeFeature === 'engine' && (
            <g className="transition-all duration-500">
              <line x1="8%" y1="30%" x2={enginePoint.x} y2={enginePoint.y} className="stroke-brand/60" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx={enginePoint.x} cy={enginePoint.y} r="4" className="fill-brand animate-ping" />
              <circle cx={enginePoint.x} cy={enginePoint.y} r="2.5" className="fill-brand" />
            </g>
          )}
          {section === 'rear' && activeFeature === 'aero' && (
            <g className="transition-all duration-500">
              <line x1="92%" y1="25%" x2={aeroPoint.x} y2={aeroPoint.y} className="stroke-brand/60" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx={aeroPoint.x} cy={aeroPoint.y} r="4" className="fill-brand animate-ping" />
              <circle cx={aeroPoint.x} cy={aeroPoint.y} r="2.5" className="fill-brand" />
            </g>
          )}
          {section === 'rear' && activeFeature === 'brakes' && (
            <g className="transition-all duration-500">
              <line x1="92%" y1="70%" x2={brakesPoint.x} y2={brakesPoint.y} className="stroke-brand/60" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx={brakesPoint.x} cy={brakesPoint.y} r="4" className="fill-brand animate-ping" />
              <circle cx={brakesPoint.x} cy={brakesPoint.y} r="2.5" className="fill-brand" />
            </g>
          )}
          {section === 'rear' && activeFeature === 'diffuser' && (
            <g className="transition-all duration-500">
              <line x1="8%" y1="75%" x2={diffuserPoint.x} y2={diffuserPoint.y} className="stroke-brand/60" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx={diffuserPoint.x} cy={diffuserPoint.y} r="4" className="fill-brand animate-ping" />
              <circle cx={diffuserPoint.x} cy={diffuserPoint.y} r="2.5" className="fill-brand" />
            </g>
          )}

          {/* Front Explainer SVG paths */}
          {section === 'front' && activeFeature === 'headlights' && (
            <g className="transition-all duration-500">
              <line x1="8%" y1="25%" x2={headlightsPoint.x} y2={headlightsPoint.y} className="stroke-brand/60" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx={headlightsPoint.x} cy={headlightsPoint.y} r="4" className="fill-brand animate-ping" />
              <circle cx={headlightsPoint.x} cy={headlightsPoint.y} r="2.5" className="fill-brand" />
            </g>
          )}
          {section === 'front' && activeFeature === 'hood' && (
            <g className="transition-all duration-500">
              <line x1="92%" y1="30%" x2={hoodPoint.x} y2={hoodPoint.y} className="stroke-brand/60" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx={hoodPoint.x} cy={hoodPoint.y} r="4" className="fill-brand animate-ping" />
              <circle cx={hoodPoint.x} cy={hoodPoint.y} r="2.5" className="fill-brand" />
            </g>
          )}
          {section === 'front' && activeFeature === 'intakes' && (
            <g className="transition-all duration-500">
              <line x1="8%" y1="70%" x2={intakesPoint.x} y2={intakesPoint.y} className="stroke-brand/60" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx={intakesPoint.x} cy={intakesPoint.y} r="4" className="fill-brand animate-ping" />
              <circle cx={intakesPoint.x} cy={intakesPoint.y} r="2.5" className="fill-brand" />
            </g>
          )}
          {section === 'front' && activeFeature === 'splitter' && (
            <g className="transition-all duration-500">
              <line x1="92%" y1="75%" x2={splitterPoint.x} y2={splitterPoint.y} className="stroke-brand/60" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx={splitterPoint.x} cy={splitterPoint.y} r="4" className="fill-brand animate-ping" />
              <circle cx={splitterPoint.x} cy={splitterPoint.y} r="2.5" className="fill-brand" />
            </g>
          )}
        </svg>

        {/* REAR CONTENT PANELS - Responsive */}
        <div className={`absolute left-[2%] md:left-[5%] lg:left-[10%] top-[20%] md:top-[25%] lg:top-[30%] w-[calc(100%-1rem)] xs:w-[calc(100%-2rem)] sm:w-auto z-20 transition-all duration-500 transform ${
          section === 'rear' && activeFeature === 'engine' ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-4 scale-95 pointer-events-none'
        }`}>
          <div className="glass-card p-4 md:p-6 rounded-2xl border-l-4 border-brand max-w-[240px] md:max-w-[340px]">
            <div className="flex items-center gap-3 mb-2">
              <Cpu className="w-4 h-4 md:w-5 md:h-5 text-brand" />
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/50 uppercase">01. POWERPLANT</span>
            </div>
            <h3 className="text-base md:text-xl font-bold text-white mb-2 uppercase">Electric Motor</h3>
            <p className="text-[10px] md:text-sm text-white/70 leading-relaxed font-sans">
              Rear-mounted high-voltage electric motor producing up to 1,019 horsepower, delivering instantaneous torque and race-track readiness.
            </p>
          </div>
        </div>

        <div className={`absolute right-[2%] md:right-[5%] lg:right-[10%] top-[20%] md:top-[25%] lg:top-[30%] w-[calc(100%-1rem)] xs:w-[calc(100%-2rem)] sm:w-auto z-20 transition-all duration-500 transform ${
          section === 'rear' && activeFeature === 'aero' ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-4 scale-95 pointer-events-none'
        }`}>
          <div className="glass-card p-4 md:p-6 rounded-2xl border-r-4 border-brand text-right md:text-left max-w-[240px] md:max-w-[340px] ml-auto">
            <div className="flex items-center justify-end md:justify-start gap-3 mb-2">
              <Activity className="w-4 h-4 md:w-5 md:h-5 text-brand" />
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/50 uppercase">02. DYNAMICS</span>
            </div>
            <h3 className="text-base md:text-xl font-bold text-white mb-2 uppercase">Carbon Rear Wing</h3>
            <p className="text-[10px] md:text-sm text-white/70 leading-relaxed font-sans">
              Dual-stage carbon-fiber rear spoiler and integrated winglets optimize downforce and control airflow detachment at speeds exceeding 300 km/h.
            </p>
          </div>
        </div>

        <div className={`absolute right-[2%] md:right-[5%] lg:right-[10%] top-[55%] md:top-[55%] lg:top-[55%] w-[calc(100%-1rem)] xs:w-[calc(100%-2rem)] sm:w-auto z-20 transition-all duration-500 transform ${
          section === 'rear' && activeFeature === 'brakes' ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
        }`}>
          <div className="glass-card p-4 md:p-6 rounded-2xl border-r-4 border-brand text-right md:text-left max-w-[240px] md:max-w-[340px] ml-auto">
            <div className="flex items-center justify-end md:justify-start gap-3 mb-2">
              <Shield className="w-4 h-4 md:w-5 md:h-5 text-brand" />
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/50 uppercase">03. CONTROL</span>
            </div>
            <h3 className="text-base md:text-xl font-bold text-white mb-2 uppercase">PCCB Carbon Brakes</h3>
            <p className="text-[10px] md:text-sm text-white/70 leading-relaxed font-sans">
              Porsche Ceramic Composite Brakes featuring yellow 10-piston aluminum monobloc fixed calipers for extreme fading resistance.
            </p>
          </div>
        </div>

        <div className={`absolute left-[2%] md:left-[5%] lg:left-[10%] top-[55%] md:top-[55%] lg:top-[60%] w-[calc(100%-1rem)] xs:w-[calc(100%-2rem)] sm:w-auto z-20 transition-all duration-500 transform ${
          section === 'rear' && activeFeature === 'diffuser' ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
        }`}>
          <div className="glass-card p-4 md:p-6 rounded-2xl border-l-4 border-brand max-w-[240px] md:max-w-[340px]">
            <div className="flex items-center gap-3 mb-2">
              <Zap className="w-4 h-4 md:w-5 md:h-5 text-brand" />
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/50 uppercase">04. FLUIDITY</span>
            </div>
            <h3 className="text-base md:text-xl font-bold text-white mb-2 uppercase">Rear Diffuser</h3>
            <p className="text-[10px] md:text-sm text-white/70 leading-relaxed font-sans">
              Fully channeled functional rear diffuser redirects underbody airflow to generate ground effect downforce and reduce wake turbulence.
            </p>
          </div>
        </div>

        {/* FRONT CONTENT PANELS - Responsive */}
        <div className={`absolute left-[2%] md:left-[5%] lg:left-[10%] top-[18%] md:top-[20%] lg:top-[25%] w-[calc(100%-1rem)] xs:w-[calc(100%-2rem)] sm:w-auto z-20 transition-all duration-500 transform ${
          section === 'front' && activeFeature === 'headlights' ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-4 scale-95 pointer-events-none'
        }`}>
          <div className="glass-card p-4 md:p-6 rounded-2xl border-l-4 border-brand max-w-[240px] md:max-w-[340px]">
            <div className="flex items-center gap-3 mb-2">
              <Sun className="w-4 h-4 md:w-5 md:h-5 text-brand" />
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/50 uppercase">01. LIGHTING</span>
            </div>
            <h3 className="text-base md:text-xl font-bold text-white mb-2 uppercase">Matrix LED Tech</h3>
            <p className="text-[10px] md:text-sm text-white/70 leading-relaxed font-sans">
              HD Matrix LED headlights with 32,000 individually controlled pixels projecting precise high-definition beams without blinding oncoming traffic.
            </p>
          </div>
        </div>

        <div className={`absolute right-[2%] md:right-[5%] lg:right-[10%] top-[18%] md:top-[20%] lg:top-[25%] w-[calc(100%-1rem)] xs:w-[calc(100%-2rem)] sm:w-auto z-20 transition-all duration-500 transform ${
          section === 'front' && activeFeature === 'hood' ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-4 scale-95 pointer-events-none'
        }`}>
          <div className="glass-card p-4 md:p-6 rounded-2xl border-r-4 border-brand text-right md:text-left max-w-[240px] md:max-w-[340px] ml-auto">
            <div className="flex items-center justify-end md:justify-start gap-3 mb-2">
              <Layers className="w-4 h-4 md:w-5 md:h-5 text-brand" />
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/50 uppercase">02. COMPONENT</span>
            </div>
            <h3 className="text-base md:text-xl font-bold text-white mb-2 uppercase">Aerodynamic Hood</h3>
            <p className="text-[10px] md:text-sm text-white/70 leading-relaxed font-sans">
              Extremely lightweight carbon fiber reinforced plastic (CFRP) hood featuring integrated ventilation air guide pathways.
            </p>
          </div>
        </div>

        <div className={`absolute left-[2%] md:left-[5%] lg:left-[10%] top-[55%] md:top-[55%] lg:top-[60%] w-[calc(100%-1rem)] xs:w-[calc(100%-2rem)] sm:w-auto z-20 transition-all duration-500 transform ${
          section === 'front' && activeFeature === 'intakes' ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
        }`}>
          <div className="glass-card p-4 md:p-6 rounded-2xl border-l-4 border-brand max-w-[240px] md:max-w-[340px]">
            <div className="flex items-center gap-3 mb-2">
              <Wind className="w-4 h-4 md:w-5 md:h-5 text-brand" />
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/50 uppercase">03. THERMALS</span>
            </div>
            <h3 className="text-base md:text-xl font-bold text-white mb-2 uppercase">Air Intakes</h3>
            <p className="text-[10px] md:text-sm text-white/70 leading-relaxed font-sans">
              Active cooling air flaps dynamically regulate optimal airflow to the electric motors and high-voltage battery cooling circuits.
            </p>
          </div>
        </div>

        <div className={`absolute right-[2%] md:right-[5%] lg:right-[10%] top-[55%] md:top-[55%] lg:top-[60%] w-[calc(100%-1rem)] xs:w-[calc(100%-2rem)] sm:w-auto z-20 transition-all duration-500 transform ${
          section === 'front' && activeFeature === 'splitter' ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
        }`}>
          <div className="glass-card p-4 md:p-6 rounded-2xl border-r-4 border-brand text-right md:text-left max-w-[240px] md:max-w-[340px] ml-auto">
            <div className="flex items-center justify-end md:justify-start gap-3 mb-2">
              <HelpCircle className="w-4 h-4 md:w-5 md:h-5 text-brand" />
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/50 uppercase">04. AERODYNAMICS</span>
            </div>
            <h3 className="text-base md:text-xl font-bold text-white mb-2 uppercase">Front Splitter</h3>
            <p className="text-[10px] md:text-sm text-white/70 leading-relaxed font-sans">
              Carbon fiber front splitter with integrated aerodynamic blades balances rear wing downforce to maintain stable high-speed tracking.
            </p>
          </div>
        </div>

        {/* PERFORMANCE STATS PANEL - Responsive */}
        <div className={`absolute inset-0 z-20 flex flex-col justify-center px-4 md:px-20 transition-all duration-700 transform ${
          section === 'stats' && activeStats ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-8 pointer-events-none'
        }`}>
          <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-4 gap-3 md:gap-8 max-w-6xl w-full mx-auto mt-16 md:mt-20">
            {/* 0-60 Stat */}
            <div className="glass-card p-4 md:p-8 rounded-2xl md:rounded-3xl flex flex-col justify-between border-b-2 border-brand/50">
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/40 uppercase">ACCELERATION</span>
              <div className="my-2 md:my-4">
                <span className="text-3xl xs:text-4xl md:text-6xl font-black font-mono tracking-tight text-white">{statsValue.zeroToSixty}</span>
                <span className="text-base md:text-2xl font-bold ml-1 text-brand">s</span>
              </div>
              <div className="border-t border-white/5 pt-3">
                <h4 className="text-[10px] md:text-xs font-bold text-white uppercase mb-1">0-60 MPH</h4>
                <p className="text-[8px] md:text-[10px] text-white/50">With Launch Control Overboost</p>
              </div>
            </div>

            {/* Top Speed Stat */}
            <div className="glass-card p-4 md:p-8 rounded-2xl md:rounded-3xl flex flex-col justify-between border-b-2 border-brand/50">
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/40 uppercase">V-MAX SPEED</span>
              <div className="my-2 md:my-4">
                <span className="text-3xl xs:text-4xl md:text-6xl font-black font-mono tracking-tight text-white">{statsValue.topSpeed}</span>
                <span className="text-base md:text-2xl font-bold ml-1 text-brand">MPH</span>
              </div>
              <div className="border-t border-white/5 pt-3">
                <h4 className="text-[10px] md:text-xs font-bold text-white uppercase mb-1">Top Track Speed</h4>
                <p className="text-[8px] md:text-[10px] text-white/50">Aerodynamically governed limit</p>
              </div>
            </div>

            {/* Horsepower Stat */}
            <div className="glass-card p-4 md:p-8 rounded-2xl md:rounded-3xl flex flex-col justify-between border-b-2 border-brand/50">
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/40 uppercase">PEAK POWER</span>
              <div className="my-2 md:my-4">
                <span className="text-3xl xs:text-4xl md:text-6xl font-black font-mono tracking-tight text-white">{statsValue.maxPower}</span>
                <span className="text-base md:text-2xl font-bold ml-1 text-brand">HP</span>
              </div>
              <div className="border-t border-white/5 pt-3">
                <h4 className="text-[10px] md:text-xs font-bold text-white uppercase mb-1">Max Output</h4>
                <p className="text-[8px] md:text-[10px] text-white/50">Dual motor configuration</p>
              </div>
            </div>

            {/* Torque Stat */}
            <div className="glass-card p-4 md:p-8 rounded-2xl md:rounded-3xl flex flex-col justify-between border-b-2 border-brand/50">
              <span className="text-[8px] md:text-[10px] font-extrabold tracking-[0.3em] text-white/40 uppercase">PROPULSION</span>
              <div className="my-2 md:my-4">
                <span className="text-3xl xs:text-4xl md:text-6xl font-black font-mono tracking-tight text-white">{statsValue.maxTorque}</span>
                <span className="text-base md:text-2xl font-bold ml-1 text-brand">LB-FT</span>
              </div>
              <div className="border-t border-white/5 pt-3">
                <h4 className="text-[10px] md:text-xs font-bold text-white uppercase mb-1">Instant Torque</h4>
                <p className="text-[8px] md:text-[10px] text-white/50">Available from 0 RPM</p>
              </div>
            </div>
          </div>

          {/* Drivetrain sub-info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4 max-w-6xl w-full mx-auto mt-4 md:mt-6">
            <div className="glass-card px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-brand"></div>
                <span className="text-[8px] md:text-xs font-bold tracking-widest text-white/60 uppercase">TRANSMISSION</span>
              </div>
              <span className="text-[10px] md:text-sm font-bold text-white uppercase text-glow">
                2-Speed Automatic (Rear Axle)
              </span>
            </div>
            <div className="glass-card px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-brand"></div>
                <span className="text-[8px] md:text-xs font-bold tracking-widest text-white/60 uppercase">DRIVETRAIN SYSTEM</span>
              </div>
              <span className="text-[10px] md:text-sm font-bold text-white uppercase text-glow">
                Porsche Traction Management (AWD)
              </span>
            </div>
          </div>

          {/* CTA Button */}
          <div className="flex justify-center mt-6 md:mt-12">
            <button className="flex items-center gap-2 px-6 md:px-8 py-2.5 md:py-3.5 rounded-full bg-brand hover:bg-brand/90 text-white text-[10px] md:text-xs font-extrabold tracking-[0.25em] uppercase transition-all duration-300 hover:scale-105 shadow-lg shadow-brand/20 cursor-pointer">
              <span>Experience Customizer</span>
              <ChevronRight className="w-3 h-3 md:w-4 md:h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Status Bar - Responsive */}
        <div className="w-full z-20 glass border-t border-white/5 px-3 md:px-12 py-2 md:py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 md:h-2 md:w-2 rounded-full bg-brand animate-pulse"></span>
            <span className="text-[7px] md:text-[9px] font-bold tracking-[0.2em] text-white/50 uppercase whitespace-nowrap hidden xs:inline">
              {section === 'intro' && 'Sequence 1: Rotating to Rear'}
              {section === 'rear' && 'Exploded Rear Architecture'}
              {section === 'transition' && 'Sequence 2: Rotating to Front'}
              {section === 'front' && 'Exploded Front Architecture'}
              {section === 'transition2' && 'Sequence 3: Aligning Side Profile'}
              {section === 'stats' && 'Performance Specifications Dashboard'}
            </span>
            <span className="text-[7px] md:text-[9px] font-bold tracking-[0.2em] text-white/50 uppercase xs:hidden">
              {section === 'intro' && 'Intro'}
              {section === 'rear' && 'Rear'}
              {section === 'transition' && 'Rotate'}
              {section === 'front' && 'Front'}
              {section === 'transition2' && 'Profile'}
              {section === 'stats' && 'Stats'}
            </span>
          </div>
          <div className="text-[7px] md:text-[9px] font-bold tracking-[0.25em] text-white/30 uppercase font-mono hidden sm:inline">
            Progress: {Math.round(scrollProgress * 100)}%
          </div>
          <div className="text-[7px] md:text-[9px] font-bold tracking-[0.25em] text-white/30 uppercase font-mono sm:hidden">
            {Math.round(scrollProgress * 100)}%
          </div>
        </div>

      </div>
    </div>
  );
};

export default PorscheShowcase;