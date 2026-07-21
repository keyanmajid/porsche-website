import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { engineeringData } from "./EngineeringShowcase/data";
import EngineeringCard from "./EngineeringShowcase/EngineeringCard";

gsap.registerPlugin(ScrollTrigger);

export default function EngineeringShowcase() {

  const section = useRef();
  const progressBar = useRef();
  const mouseLight = useRef();

  useEffect(() => {

    const ctx = gsap.context(() => {

      gsap.from(".engineering-title", {
        opacity: 0,
        y: 80,
        duration: 1.2,
        ease: "power4.out",
        scrollTrigger: {
          trigger: section.current,
          start: "top 70%"
        }
      });

      gsap.to(progressBar.current, {
        height: "100%",
        ease: "none",
        scrollTrigger: {
          trigger: section.current,
          start: "top top",
          end: "bottom bottom",
          scrub: true
        }
      });

    }, section);

    const move = (e) => {

      gsap.to(mouseLight.current, {
        x: e.clientX - 250,
        y: e.clientY - 250,
        duration: 0.6,
        ease: "power3.out"
      });

    };

    window.addEventListener("mousemove", move);

    return () => {

      window.removeEventListener("mousemove", move);
      ctx.revert();

    };

  }, []);

  return (

    <section
      ref={section}
      className="relative bg-black overflow-hidden py-40"
    >

      {/* Mouse Spotlight */}

      <div
        ref={mouseLight}
        className="pointer-events-none absolute w-[500px] h-[500px] rounded-full bg-red-600/10 blur-[170px] z-0"
      />

      {/* Background Glow */}

      <div className="absolute left-[-300px] top-0 w-[900px] h-[900px] rounded-full bg-red-600/10 blur-[180px]" />

      <div className="absolute right-[-250px] bottom-0 w-[800px] h-[800px] rounded-full bg-white/5 blur-[160px]" />

      {/* Progress */}

      <div className="hidden lg:block fixed left-12 top-1/2 -translate-y-1/2 z-40">

        <div className="relative w-[2px] h-[60vh] bg-white/10">

          <div
            ref={progressBar}
            className="absolute top-0 left-0 w-full bg-brand origin-top"
            style={{ height: "0%" }}
          />

        </div>

        <div className="absolute left-1/2 top-0 -translate-x-1/2 flex flex-col justify-between h-[60vh]">

          {engineeringData.map((item) => (

            <div
              key={item.id}
              className="w-4 h-4 rounded-full bg-white/20 border border-white/20"
            />

          ))}

        </div>

      </div>

      {/* Content */}

      <div className="relative z-10 max-w-7xl mx-auto px-8">

        {/* Heading */}

        <div className="engineering-title text-center mb-40">

          <p className="tracking-[0.5em] uppercase text-brand text-xs font-bold mb-5">

            ENGINEERING

          </p>

          <h2 className="text-6xl md:text-7xl font-black text-white leading-none">

            Engineered Without
            <br />
            Compromise

          </h2>

          <div className="w-28 h-[3px] bg-brand mx-auto mt-8 rounded-full" />

          <p className="text-white/50 text-lg max-w-3xl mx-auto mt-8 leading-8">

            Every component of the Porsche 911 GT3 RS has been meticulously
            engineered for ultimate track performance while remaining road legal.

          </p>

        </div>

        {/* Cards */}

        <div className="space-y-56">

          {engineeringData.map((item, index) => (

            <div
              id={`card-${index}`}
              key={item.id}
            >

              <EngineeringCard

                data={item}

                reverse={index % 2 === 1}

              />

            </div>

          ))}

        </div>

      </div>

    </section>

  );

}