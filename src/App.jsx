import React, { useState, useEffect } from 'react';
import Loader from './components/Loader';
import Navbar from './components/Navbar';
import PorscheShowcase from './components/PorscheShowcase';
import InteractiveModelViewer from './components/InteractiveModelViewer';
import EngineeringHighlights from './components/EngineeringHighlights';
import Scrolldotnav from './components/Scrolldotnav';
import TestDriveCTA from './components/TestDriveCTA';
import loaderManager from './utils/loaderManager';
import EngineeringShowcase from './components/EngineeringShowcase';
function App() {
  const [progress, setProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    loaderManager.loadSequence(1);

    const unsubscribe = loaderManager.subscribe((sequences) => {
      const seq1 = sequences[1];

      setProgress(seq1.progress);

      if (seq1.loaded) {
        setIsLoaded(true);
      }
    });

    return unsubscribe;
  }, []);

  const handleEnter = () => {
    setEntered(true);
  };

  return (
    <div className="relative w-full min-h-screen bg-black text-white selection:bg-brand selection:text-white">

      {!entered && (
        <Loader
          progress={progress}
          isLoaded={isLoaded}
          onEnter={handleEnter}
        />
      )}

      {entered && (
        <div className="transition-all duration-1000">

          <Scrolldotnav />

          <Navbar />

          {/* Hero + Exploded Scroll */}
          <section id="showcase">
            <PorscheShowcase />
          </section>

          {/* Interactive Configurator */}
          <section id="configurator">
            <InteractiveModelViewer />
          </section>

          {/* Engineering Story */}
        <section id="engineering-showcase">
    <EngineeringShowcase />
</section>

<section id="engineering-highlights">
    <EngineeringHighlights />
</section>

          {/* Future Sections */}

          {/*
          <section id="performance">
            <PerformanceStats />
          </section>

          <section id="gallery">
            <Gallery />
          </section>

          <section id="specifications">
            <Specifications />
          </section>

          <section id="driving-modes">
            <DrivingModes />
          </section>
          */}

          {/* CTA */}
          <section id="test-drive">
            <TestDriveCTA />
          </section>

          {/* Footer */}
          <footer className="w-full bg-[#050505] border-t border-white/5 py-12 px-6">

            <div className="max-w-7xl mx-auto flex flex-col items-center gap-4">

              <h2 className="text-2xl font-black tracking-[0.4em] uppercase">
                PORSCHE
              </h2>

              <p className="text-xs tracking-[0.3em] text-white/30 uppercase">
                911 GT3 RS Experience
              </p>

              <div className="w-24 h-px bg-white/10" />

              <p className="text-[10px] tracking-[0.25em] text-white/30 uppercase">
                © {new Date().getFullYear()} Dr. Ing. h.c. F. Porsche AG.
                <br />
                Designed & Developed by Keyan Majid
              </p>

            </div>

          </footer>

        </div>
      )}

    </div>
  );
}

export default App;