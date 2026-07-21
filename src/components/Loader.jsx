import React, { useEffect, useState } from 'react';

const Loader = ({ progress, isLoaded, onEnter }) => {
  const [mounted, setMounted] = useState(true);
  const [fade, setFade] = useState(false);

  useEffect(() => {
    if (!mounted) return;
  }, [mounted]);

  const handleEnterClick = () => {
    setFade(true);
    setTimeout(() => {
      setMounted(false);
      onEnter();
    }, 800); // Allow fade-out animation to complete
  };

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black transition-all duration-1000 ease-in-out ${
        fade ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Background ambient lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand/5 rounded-full blur-[120px] pointer-events-none"></div>
      
      {/* Brand logo / title */}
      <div className="text-center mb-12 z-10">
        <h1 className="text-3xl md:text-5xl font-black tracking-[0.3em] text-white uppercase mb-2 animate-pulse-slow">
          PORSCHE
        </h1>
        <p className="text-[10px] md:text-xs font-semibold tracking-[0.4em] text-white/40 uppercase">
          Digital Showcase Experience
        </p>
      </div>

      {/* Loader Graphic */}
      <div className="relative flex items-center justify-center w-48 h-48 mb-8 z-10">
        {/* Outer glowing track ring */}
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="96"
            cy="96"
            r="80"
            className="stroke-white/5"
            strokeWidth="3"
            fill="transparent"
          />
          <circle
            cx="96"
            cy="96"
            r="80"
            className="stroke-brand transition-all duration-300 ease-out"
            strokeWidth="3"
            fill="transparent"
            strokeDasharray={2 * Math.PI * 80}
            strokeDashoffset={2 * Math.PI * 80 * (1 - progress / 100)}
            strokeLinecap="round"
          />
        </svg>

        {/* Center Progress Text */}
        <div className="absolute flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold tracking-tight text-white font-mono">
            {progress}%
          </span>
          <span className="text-[9px] font-bold tracking-[0.2em] text-white/30 uppercase mt-1">
            {isLoaded ? 'Ready' : 'Preloading'}
          </span>
        </div>
      </div>

      {/* Interaction button / status */}
      <div className="h-16 flex items-center justify-center z-10">
        {isLoaded ? (
          <button
            onClick={handleEnterClick}
            className="px-8 py-3 rounded-full bg-brand hover:bg-brand/90 text-white text-xs font-extrabold tracking-[0.25em] uppercase shadow-lg shadow-brand/20 transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer border border-brand/50 text-glow"
          >
            Enter Experience
          </button>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand animate-ping"></span>
              <span className="text-xs text-white/60 tracking-widest uppercase">
                Loading Sequence 1 Assets...
              </span>
            </div>
            <span className="text-[9px] text-white/30 tracking-wider">
              Sequences 2 & 3 will load dynamically during scroll
            </span>
          </div>
        )}
      </div>

      {/* Bottom instructions indicator */}
      <div className="absolute bottom-10 text-[9px] tracking-[0.35em] text-white/20 uppercase text-center font-bold max-w-xs px-4">
        Best experienced on desktop • Use scroll wheel
      </div>
    </div>
  );
};

export default Loader;
