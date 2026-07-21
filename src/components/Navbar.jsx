import React from 'react';

const Navbar = () => {
  return (
    <nav className="fixed top-0 left-0 w-full z-50 glass border-b border-white/5 py-4 px-6 md:px-12 flex justify-between items-center transition-all duration-300">
      {/* Brand Logo */}
      <div className="flex items-center gap-3">
        <span className="text-xl md:text-2xl font-black tracking-[0.25em] text-white uppercase font-sans">
          PORSCHE
        </span>
        <span className="h-4 w-px bg-white/20 hidden sm:inline-block"></span>
        <span className="text-xs font-semibold tracking-wider text-white/50 uppercase hidden sm:inline-block">
          Taycan Turbo GT
        </span>
      </div>

      {/* Nav items */}
      <div className="hidden md:flex items-center gap-8">
        <a href="#rear" className="text-xs font-semibold tracking-widest text-white/60 hover:text-white transition-colors duration-200 uppercase">
          01. Rear Explainer
        </a>
        <a href="#front" className="text-xs font-semibold tracking-widest text-white/60 hover:text-white transition-colors duration-200 uppercase">
          02. Front Explainer
        </a>
        <a href="#stats" className="text-xs font-semibold tracking-widest text-white/60 hover:text-white transition-colors duration-200 uppercase">
          03. Performance
        </a>
      </div>

      {/* Customize CTA */}
      <div>
        <button className="relative px-5 py-2 overflow-hidden group rounded-full border border-white/10 hover:border-brand/40 bg-white/[0.02] transition-all duration-300 cursor-pointer">
          <span className="relative z-10 text-xs font-bold tracking-widest text-white uppercase group-hover:text-brand transition-colors duration-300">
            Build Yours
          </span>
          <div className="absolute inset-0 -translate-x-full group-hover:translate-x-0 bg-white/[0.04] transition-transform duration-500 ease-out"></div>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
