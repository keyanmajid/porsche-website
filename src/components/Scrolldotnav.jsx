import React, { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Define the sections this nav tracks. `hash` should match an `id` on the
// target section element so clicking a dot can scroll to it directly.
const SECTIONS = [
  { id: 'showcase-intro', label: 'Design' },
  { id: 'showcase-rear', label: 'Rear' },
  { id: 'showcase-front', label: 'Front' },
  { id: 'showcase-stats', label: 'Performance' },
  { id: '3d-viewer', label: 'Explore' },
  { id: 'test-drive', label: 'Test Drive' },
];

const ScrollDotNav = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Show the nav once the user has scrolled past the very first screen,
    // so it doesn't compete with the hero on first load.
    const showTrigger = ScrollTrigger.create({
      trigger: document.body,
      start: 'top -10%',
      onEnter: () => setVisible(true),
      onLeaveBack: () => setVisible(false),
    });

    // Create one ScrollTrigger per section purely for tracking which one
    // is currently in view — no pinning/scrubbing here.
    const triggers = SECTIONS.map((section, index) => {
      const el = document.getElementById(section.id);
      if (!el) return null;

      return ScrollTrigger.create({
        trigger: el,
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => {
          if (self.isActive) setActiveIndex(index);
        },
      });
    });

    return () => {
      showTrigger.kill();
      triggers.forEach((t) => t && t.kill());
    };
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <nav
      className={`fixed right-6 md:right-8 top-1/2 -translate-y-1/2 z-50 hidden md:flex flex-col items-end gap-4 transition-all duration-500 ${
        visible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4 pointer-events-none'
      }`}
      aria-label="Section navigation"
    >
      {SECTIONS.map((section, index) => {
        const isActive = index === activeIndex;
        return (
          <button
            key={section.id}
            onClick={() => scrollToSection(section.id)}
            className="group flex items-center gap-3 cursor-pointer"
            aria-label={`Go to ${section.label} section`}
            aria-current={isActive ? 'true' : undefined}
          >
            <span
              className={`text-[9px] font-bold tracking-[0.2em] uppercase transition-all duration-300 whitespace-nowrap ${
                isActive
                  ? 'text-white opacity-100 translate-x-0'
                  : 'text-white/40 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0'
              }`}
            >
              {section.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                isActive
                  ? 'h-2.5 w-2.5 bg-brand shadow-[0_0_8px_rgba(227,6,19,0.6)]'
                  : 'h-1.5 w-1.5 bg-white/25 group-hover:bg-white/50'
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
};

export default ScrollDotNav;