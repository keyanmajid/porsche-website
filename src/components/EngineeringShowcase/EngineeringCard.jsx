import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Counter from "./Counter";

gsap.registerPlugin(ScrollTrigger);

export default function EngineeringCard({ data, reverse }) {
  const cardRef = useRef(null);
  const imageRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(imageRef.current, {
        x: reverse ? 120 : -120,
        opacity: 0,
        scale: 0.9,
        duration: 1.2,
        ease: "power4.out",
        scrollTrigger: {
          trigger: cardRef.current,
          start: "top 80%",
        },
      });

      gsap.from(contentRef.current.children, {
        y: 40,
        opacity: 0,
        stagger: 0.12,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: cardRef.current,
          start: "top 80%",
        },
      });

      gsap.to(imageRef.current, {
        y: -40,
        ease: "none",
        scrollTrigger: {
          trigger: cardRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    }, cardRef);

    return () => ctx.revert();
  }, [reverse]);

  return (
    <div
        ref={cardRef}
        id={`card-${data.id}`}
      className={`grid lg:grid-cols-2 gap-20 items-center ${
        reverse ? "lg:[&>*:first-child]:order-2" : ""
      }`}
    >
      {/* IMAGE */}
      <div
        ref={imageRef}
        className="group relative overflow-hidden rounded-[32px]"
      >
        <div className="absolute inset-0 rounded-[32px] bg-gradient-to-tr from-brand/20 to-transparent opacity-0 group-hover:opacity-100 transition duration-500" />

        <img
          src={data.image}
          alt={data.title}
          className="w-full h-[550px] object-cover rounded-[32px]
          transition duration-700 group-hover:scale-105"
        />

        {/* Floating Badge */}
        <div
          className="
          absolute
          top-8
          left-8
          px-5
          py-3
          rounded-full
          bg-black/50
          backdrop-blur-xl
          border
          border-white/10
        "
        >
          <span className="text-brand text-xs tracking-[0.3em] uppercase font-bold">
            Porsche Engineering
          </span>
        </div>
      </div>

      {/* CONTENT */}
      <div ref={contentRef}>
        <span
          className="
          uppercase
          tracking-[0.45em]
          text-brand
          text-xs
          font-bold
        "
        >
          {data.subtitle}
        </span>

        <h2
          className="
          text-5xl
          lg:text-6xl
          font-black
          text-white
          mt-4
          leading-tight
        "
        >
          {data.title}
        </h2>

        <div className="w-28 h-1 bg-brand rounded-full mt-8 mb-8" />

        <p
          className="
          text-white/65
          text-lg
          leading-8
          max-w-xl
        "
        >
          {data.description}
        </p>

        {/* STATS */}
        <div className="grid grid-cols-2 gap-10 mt-12">
          {data.stats.map((stat, i) => (
            <div key={i}>
              <Counter
                value={stat.value}
                suffix={stat.suffix}
              />

              <div className="h-[2px] w-full bg-white/10 mt-4 mb-3">
                <div className="h-full w-1/2 bg-brand" />
              </div>

              <span className="text-white/40 uppercase tracking-[0.3em] text-xs">
                Performance
              </span>
            </div>
          ))}
        </div>

        {/* Button */}
        <button
          className="
          group
          mt-14
          px-8
          py-4
          rounded-full
          bg-white/5
          border
          border-white/10
          hover:border-brand
          hover:bg-brand
          transition-all
          duration-500
          text-white
          font-semibold
          tracking-wider
        "
        >
          Learn More

          <span className="inline-block ml-3 transition-transform duration-500 group-hover:translate-x-2">
            →
          </span>
        </button>
      </div>
    </div>
  );
}