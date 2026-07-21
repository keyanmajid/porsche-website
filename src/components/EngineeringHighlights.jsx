import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Cpu, Wind, Gauge, Armchair, Shield, Sparkles } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const highlights = [
  {
    id: 'engine',
    icon: Cpu,
    title: '4.0L Flat‑Six Engine',
    specs: '525 HP • 9,000 RPM',
    description: 'Naturally aspirated, high‑revving masterpiece derived from motorsport.',
  },
  {
    id: 'aero',
    icon: Wind,
    title: 'Active Aerodynamics',
    specs: 'DRS Rear Wing • 860kg Downforce',
    description: 'Adjustable wing and underbody diffuser deliver race‑level grip.',
  },
  {
    id: 'transmission',
    icon: Gauge,
    title: '7‑Speed PDK',
    specs: 'Lightning Fast Shifts',
    description: 'Dual‑clutch gearbox with torque vectoring and launch control.',
  },
  {
    id: 'suspension',
    icon: Armchair,
    title: 'Double Wishbone Suspension',
    specs: 'Track Precision',
    description: 'Front and rear double wishbones with adjustable dampers.',
  },
  {
    id: 'brakes',
    icon: Shield,
    title: 'Carbon Ceramic Brakes',
    specs: 'Fade Resistant',
    description: 'PCCB with 10‑piston calipers for unmatchable stopping power.',
  },
  {
    id: 'carbon',
    icon: Sparkles,
    title: 'Carbon Fiber Construction',
    specs: 'Lightweight Body',
    description: 'CRFP panels and roof reduce weight and lower center of gravity.',
  },
];

const EngineeringHighlights = () => {
  const sectionRef = useRef(null);
  const cardsRef = useRef([]);

  useEffect(() => {
    const cards = cardsRef.current.filter(Boolean);
    if (cards.length === 0) return;

    // Set initial opacity to 0 so they start hidden, then animate in
    gsap.set(cards, { opacity: 0, y: 60 });

    const ctx = gsap.context(() => {
      // Animate each card to visible with stagger
      gsap.to(cards, {
        opacity: 1,
        y: 0,
        duration: 1,
        stagger: 0.15,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          once: true, // only trigger once
          toggleActions: 'play none none none',
        },
      });

      // Force a refresh to ensure ScrollTrigger recalculates positions
      ScrollTrigger.refresh();
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="w-full py-20 px-4 md:px-12 bg-gradient-to-b from-[#0a0a0c] to-black">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <span className="text-[10px] font-extrabold tracking-[0.4em] text-brand uppercase">ENGINEERING HIGHLIGHTS</span>
          <h2 className="text-3xl md:text-5xl font-black tracking-wider uppercase text-white mt-3 leading-tight">
            Every Component Engineered for the Track
          </h2>
          <p className="text-sm text-white/50 mt-3 max-w-2xl mx-auto">
            From the naturally aspirated flat‑six to the active aerodynamics – each system is tuned for maximum performance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {highlights.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                ref={(el) => (cardsRef.current[index] = el)}
                className="group relative p-6 rounded-2xl bg-[#111115] border border-white/10 backdrop-blur-sm transition-all duration-500 hover:-translate-y-2.5 hover:bg-[#1a1a1f] hover:border-brand/40 hover:shadow-2xl hover:shadow-brand/5 cursor-default"
              >
                <div className="relative z-10 w-12 h-12 rounded-full bg-brand/10 flex items-center justify-center mb-4 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6 group-hover:bg-brand/20">
                  <Icon className="w-6 h-6 text-brand transition-transform duration-500 group-hover:scale-110" strokeWidth={1.5} />
                </div>
                <h3 className="text-xl font-bold text-white mb-1">{item.title}</h3>
                <p className="text-sm font-mono text-brand font-semibold mb-2">{item.specs}</p>
                <p className="text-sm text-white/70 leading-relaxed">{item.description}</p>
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-brand/50 transition-all duration-500 group-hover:w-3/4 rounded-full" />
              </div>
            );
          })}
        </div>

        <div className="text-center mt-12 text-[10px] text-white/30 tracking-widest">
          * All figures based on manufacturer’s specifications
        </div>
      </div>
    </section>
  );
};

export default EngineeringHighlights;