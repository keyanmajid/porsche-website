import React, { useState } from 'react';
import { MapPin, ArrowRight, CheckCircle2 } from 'lucide-react';

const TestDriveCTA = () => {
  const [form, setForm] = useState({ name: '', email: '', zip: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.email) return;
    // No backend wired up yet — this just simulates a successful submit.
    // Replace with a real request (e.g. fetch('/api/test-drive', {...}))
    // once you have somewhere to send this.
    setSubmitted(true);
  };

  return (
    <section
      id="test-drive"
      className="relative w-full bg-[#050505] py-24 md:py-32 px-6 md:px-12 overflow-hidden"
    >
      {/* Ambient background glow, consistent with the rest of the site */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative max-w-4xl mx-auto text-center">
        <p className="text-[10px] font-bold tracking-[0.4em] text-brand uppercase mb-3">
          NEXT STEP
        </p>
        <h2 className="text-4xl md:text-6xl font-black tracking-wider uppercase text-white mb-4">
          Book a Test Drive
        </h2>
        <p className="text-sm md:text-base text-white/50 max-w-xl mx-auto mb-12 leading-relaxed font-sans">
          Experience the GT3 RS in person at your nearest Porsche Centre. Leave your
          details and a specialist will reach out to schedule a time that works for you.
        </p>

        {submitted ? (
          <div className="glass-card max-w-md mx-auto p-8 rounded-3xl flex flex-col items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-brand" />
            <h3 className="text-lg font-bold text-white uppercase tracking-wide">Request received</h3>
            <p className="text-xs text-white/50 text-center">
              A specialist will contact {form.email} shortly to schedule your test drive.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="glass-card max-w-md mx-auto p-6 md:p-8 rounded-3xl flex flex-col gap-4 text-left"
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="td-name" className="text-[9px] font-bold tracking-[0.2em] text-white/40 uppercase">
                Full name
              </label>
              <input
                id="td-name"
                type="text"
                required
                value={form.name}
                onChange={handleChange('name')}
                placeholder="Jordan Reyes"
                className="glass-input rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 outline-none transition-colors duration-200"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="td-email" className="text-[9px] font-bold tracking-[0.2em] text-white/40 uppercase">
                Email
              </label>
              <input
                id="td-email"
                type="email"
                required
                value={form.email}
                onChange={handleChange('email')}
                placeholder="jordan@email.com"
                className="glass-input rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 outline-none transition-colors duration-200"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="td-zip" className="text-[9px] font-bold tracking-[0.2em] text-white/40 uppercase">
                ZIP / postal code (optional)
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-white/30 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="td-zip"
                  type="text"
                  value={form.zip}
                  onChange={handleChange('zip')}
                  placeholder="Find your nearest centre"
                  className="glass-input rounded-xl pl-10 pr-4 py-3 w-full text-sm text-white placeholder:text-white/25 outline-none transition-colors duration-200"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-brand hover:bg-brand/90 text-white text-xs font-extrabold tracking-[0.25em] uppercase transition-all duration-300 hover:scale-[1.02] shadow-lg shadow-brand/20 cursor-pointer"
            >
              <span>Request Test Drive</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </section>
  );
};

export default TestDriveCTA;