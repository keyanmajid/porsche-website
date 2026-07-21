import React, { Suspense, useState, useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, useFBX, Bounds, useProgress, Html } from '@react-three/drei';
import gsap from 'gsap';
import {
  Rotate3d, Compass, Play, Pause, Palette, CircleDot, Armchair,
  Gauge, Sparkles, Sun, Moon, Building2, Aperture, RotateCcw, Check,
  Pipette, Image as ImageIcon, X, Settings
} from 'lucide-react';

// ---------------------------------------------------------------------
// Procedural carbon-fiber texture
// ---------------------------------------------------------------------
const createCarbonFiberTexture = () => {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, size, size);

  const weave = 8;
  for (let y = 0; y < size; y += weave) {
    for (let x = 0; x < size; x += weave) {
      const alt = ((x / weave) + (y / weave)) % 2 === 0;
      ctx.fillStyle = alt ? '#1c1c1c' : '#050505';
      ctx.fillRect(x, y, weave, weave);

      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + weave);
      ctx.lineTo(x + weave, y);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  texture.needsUpdate = true;
  return texture;
};

// Loader fallback
const Loader3D = () => {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="flex flex-col items-center gap-3 w-64 bg-black/80 px-8 py-6 rounded-3xl border border-white/5 shadow-2xl backdrop-blur-md">
        <div className="relative flex items-center justify-center w-16 h-16">
          <div className="absolute inset-0 rounded-full border-2 border-white/10"></div>
          <div className="absolute inset-0 rounded-full border-2 border-t-brand border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
          <span className="text-[10px] font-extrabold text-white tracking-widest">{Math.round(progress)}%</span>
        </div>
        <div className="text-center">
          <span className="text-xs font-bold text-white tracking-widest uppercase block mb-1">
            Loading GT3 RS
          </span>
          <span className="text-[9px] text-white/30 tracking-wider uppercase block">
            Resolving high-res geometry
          </span>
        </div>
      </div>
    </Html>
  );
};

// CarModel component
const CarModel = ({ selectedColor, wheelColor, interiorColor, caliperColor, carbonFiberTrim }) => {
  const fbx = useFBX('/models/gt3rs/FINAL_MODEL_911_991_2.fbx');
  const carbonTexture = useMemo(() => createCarbonFiberTexture(), []);

  // Diagnostic: log all mesh/material names to help with customization tuning
  useEffect(() => {
    if (!fbx) return;
    console.group('GT3 RS model materials (for color-matching diagnostics)');
    fbx.traverse((child) => {
      if (child.isMesh) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          console.log(`Mesh: "${child.name}" -> Material: "${m?.name}" (type: ${m?.type})`);
        });
      }
    });
    console.groupEnd();
  }, [fbx]);

  useEffect(() => {
    fbx.traverse((child) => {
      if (!child.isMesh) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((material) => {
        if (!material) return;
        child.castShadow = true;
        child.receiveShadow = true;

        if (!material.userData.__origSnapshot) {
          material.userData.__origSnapshot = {
            color: material.color ? material.color.clone() : null,
            map: material.map || null,
            roughness: material.roughness,
            metalness: material.metalness,
          };
        }
        const orig = material.userData.__origSnapshot;

        const matName = material.name?.toLowerCase() || '';
        const meshName = child.name?.toLowerCase() || '';
        const tag = `${matName} ${meshName}`;

        const isPaint =
          tag.includes('paint') || tag.includes('body') || tag.includes('car_paint') ||
          tag.includes('carpaint') || tag.includes('exterior') || tag.includes('shell');

        const isGlass = tag.includes('glass') || tag.includes('window');
        const isChrome = tag.includes('chrome') || tag.includes('metal');

        const isTire = tag.includes('tire') || tag.includes('tyre');
        // Only color the metal rim, not the whole wheel. Look for "rim" or "alloy".
        const isWheelRim = !isTire && (tag.includes('rim') || tag.includes('alloy'));

        const isCaliper = tag.includes('caliper');

        const isInterior =
          tag.includes('seat') || tag.includes('interior') || tag.includes('dash') ||
          tag.includes('leather') || tag.includes('cabin');

        const isCarbonTrim = tag.includes('trim') || tag.includes('carbon');

        if (isPaint) {
          material.color.set(selectedColor);
          material.roughness = 0.15;
          material.metalness = 0.85;
          if ('clearcoat' in material) {
            material.clearcoat = 1.0;
            material.clearcoatRoughness = 0.1;
          }
          material.needsUpdate = true;
        } else if (isGlass) {
          material.transparent = true;
          material.opacity = 0.4;
          material.roughness = 0.1;
          material.needsUpdate = true;
        } else if (isCaliper) {
          material.color.set(caliperColor);
          material.roughness = 0.3;
          material.metalness = 0.6;
          material.needsUpdate = true;
        } else if (isWheelRim) {
          material.color.set(wheelColor);
          material.roughness = 0.25;
          material.metalness = 0.9;
          material.needsUpdate = true;
        } else if (isChrome) {
          material.roughness = 0.1;
          material.metalness = 0.95;
          material.needsUpdate = true;
        } else if (isCarbonTrim) {
          if (carbonFiberTrim) {
            material.map = carbonTexture;
            material.color.set('#ffffff');
            material.roughness = 0.35;
            material.metalness = 0.15;
          } else if (orig) {
            material.map = orig.map;
            if (orig.color) material.color.copy(orig.color);
            material.roughness = orig.roughness;
            material.metalness = orig.metalness;
          }
          material.needsUpdate = true;
        } else if (isInterior) {
          material.color.set(interiorColor);
          material.roughness = 0.6;
          material.metalness = 0.05;
          material.needsUpdate = true;
        }
      });
    });
  }, [fbx, selectedColor, wheelColor, interiorColor, caliperColor, carbonFiberTrim, carbonTexture]);

  return <primitive object={fbx} />;
};

// CameraAnimator (unchanged)
const CameraAnimator = ({ preset }) => {
  const { camera, controls } = useThree();
  const prevPresetRef = useRef('');

  useEffect(() => {
    if (!preset || preset === prevPresetRef.current) return;
    prevPresetRef.current = preset;

    let targetPos = [5, 2.5, 5];
    let targetLook = [0, 0, 0];

    if (preset === 'front') {
      targetPos = [0, 1.0, 5.0];
    } else if (preset === 'side') {
      targetPos = [5.0, 0.8, 0];
    } else if (preset === 'rear') {
      targetPos = [0, 1.0, -5.0];
    } else if (preset === 'detail') {
      targetPos = [2.2, 0.4, 2.2];
    } else if (preset === 'default') {
      targetPos = [5, 2.0, 5];
    }

    gsap.to(camera.position, {
      x: targetPos[0],
      y: targetPos[1],
      z: targetPos[2],
      duration: 1.5,
      ease: 'power3.out',
      onUpdate: () => {
        camera.lookAt(targetLook[0], targetLook[1], targetLook[2]);
        if (controls) controls.update();
      }
    });

    if (controls) {
      gsap.to(controls.target, {
        x: targetLook[0],
        y: targetLook[1],
        z: targetLook[2],
        duration: 1.5,
        ease: 'power3.out',
        onUpdate: () => {
          controls.update();
        }
      });
    }
  }, [preset, camera, controls]);

  return null;
};

// Main component
const InteractiveModelViewer = () => {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [preset, setPreset] = useState('');
  const [envPreset, setEnvPreset] = useState('city');

  // Default to garage (CSS backdrop)
  const [showEnvBackground, setShowEnvBackground] = useState(false);

  // Customization panel visibility
  const [showCustomization, setShowCustomization] = useState(true);

  // Customization state
  const [selectedColor, setSelectedColor] = useState('#00e330');
  const [wheelColor, setWheelColor] = useState('#1a1a1a');
  const [interiorColor, setInteriorColor] = useState('#1c1c1c');
  const [caliperColor, setCaliperColor] = useState('#e30613');
  const [carbonFiberTrim, setCarbonFiberTrim] = useState(false);

  const [activeTab, setActiveTab] = useState('paint');

  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '200px' }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const paintSwatches = [
    { name: 'Lizard Green', hex: '#00e330' },
    { name: 'Lava Orange', hex: '#f05000' },
    { name: 'Guards Red', hex: '#e30613' },
    { name: 'Miami Blue', hex: '#00b5e2' },
    { name: 'Chalk Grey', hex: '#d0d1d3' },
  ];

  const wheelSwatches = [
    { name: 'Satin Black', hex: '#1a1a1a' },
    { name: 'Platinum Silver', hex: '#c7c9cc' },
    { name: 'Gloss Bronze', hex: '#8a5a2b' },
    { name: 'Titanium Grey', hex: '#5c5f63' },
  ];

  const interiorSwatches = [
    { name: 'Black Leather', hex: '#1c1c1c' },
    { name: 'Bordeaux Red', hex: '#5c1420' },
    { name: 'Slate Grey', hex: '#4a4d52' },
    { name: 'Chalk Stitching', hex: '#d8d3c8' },
  ];

  const caliperSwatches = [
    { name: 'Guards Red', hex: '#e30613' },
    { name: 'Racing Yellow', hex: '#f2c200' },
    { name: 'Stealth Black', hex: '#111111' },
    { name: 'Titanium Blue', hex: '#1f5c8a' },
  ];

  const presets = [
    { id: 'front', label: 'Front Angle' },
    { id: 'side', label: 'Side Profile' },
    { id: 'rear', label: 'Rear Wing' },
    { id: 'detail', label: 'Wheel Detail' },
  ];

  const envOptions = [
    { id: 'city', label: 'City', icon: Building2 },
    { id: 'sunset', label: 'Sunset', icon: Sun },
    { id: 'studio', label: 'Studio', icon: Aperture },
    { id: 'night', label: 'Night', icon: Moon },
  ];

  const tabs = [
    { id: 'paint', label: 'Paint', icon: Palette },
    { id: 'wheels', label: 'Wheels', icon: CircleDot },
    { id: 'interior', label: 'Interior', icon: Armchair },
    { id: 'calipers', label: 'Calipers', icon: Gauge },
  ];

  const handleInteractionStart = () => {
    setAutoRotate(false);
    setHasInteracted(true);
  };

  const handleResetView = () => {
    setPreset('default');
    setHasInteracted(true);
  };

  const SwatchRow = ({ options, value, onChange }) => {
    const isCustom = !options.some((o) => o.hex === value);
    return (
      <div className="flex items-center gap-2.5 flex-wrap">
        {options.map((opt) => (
          <button
            key={opt.hex}
            onClick={() => onChange(opt.hex)}
            title={opt.name}
            className={`h-8 w-8 rounded-full border transition-all duration-300 relative cursor-pointer ${
              value === opt.hex
                ? 'border-brand scale-110 shadow-lg shadow-brand/20'
                : 'border-white/10 hover:border-white/30 hover:scale-105'
            }`}
            style={{ backgroundColor: opt.hex }}
          >
            {value === opt.hex && (
              <span className="absolute inset-0 flex items-center justify-center">
                <Check className="w-3.5 h-3.5 text-white drop-shadow-[0_0_2px_rgba(0,0,0,0.8)]" />
              </span>
            )}
          </button>
        ))}

        <label
          title="Pick a custom color"
          className={`h-8 w-8 rounded-full border-2 border-dashed relative cursor-pointer overflow-hidden flex items-center justify-center transition-all duration-300 ${
            isCustom
              ? 'border-brand scale-110 shadow-lg shadow-brand/20'
              : 'border-white/20 hover:border-white/40 hover:scale-105'
          }`}
          style={{
            background: isCustom
              ? value
              : 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)',
          }}
        >
          {isCustom ? (
            <Check className="w-3.5 h-3.5 text-white drop-shadow-[0_0_2px_rgba(0,0,0,0.8)]" />
          ) : (
            <Pipette className="w-3.5 h-3.5 text-white drop-shadow-[0_0_2px_rgba(0,0,0,0.8)]" />
          )}
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </label>
      </div>
    );
  };

  const currentLabel = (options, value) => options.find((o) => o.hex === value)?.name || 'Custom';

  return (
    <section
      ref={sectionRef}
      className="relative w-full h-screen bg-[#050505] flex flex-col justify-between overflow-hidden"
      id="3d-viewer"
    >
      {/* CSS garage backdrop */}
      {!showEnvBackground && (
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-[#1a1a1f] via-[#111115] to-[#0a0a0c]" />
          <div className="absolute inset-0 opacity-10" style={{
            backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 120px)',
          }} />
          <div
            className="absolute bottom-0 left-0 w-full h-1/2 opacity-50"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '60px 60px',
              maskImage: 'linear-gradient(to top, black, transparent 70%)',
              WebkitMaskImage: 'linear-gradient(to top, black, transparent 70%)',
            }}
          />
          <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full bg-white/5 blur-[120px]" />
          <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-[300px] h-[300px] rounded-full bg-brand/5 blur-[100px]" />
          <div className="absolute top-1/3 left-0 w-[400px] h-[400px] rounded-full bg-white/[0.02] blur-[100px]" />
          <div className="absolute top-1/3 right-0 w-[400px] h-[400px] rounded-full bg-white/[0.02] blur-[100px]" />
        </div>
      )}

      {/* Ambient vignette */}
      <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-black to-transparent z-10 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-black to-transparent z-10 pointer-events-none" />

      {/* Header Info - responsive text sizes */}
      <div className="absolute top-16 sm:top-24 left-4 md:left-12 z-20 pointer-events-none max-w-[80%] sm:max-w-md">
        <p className="text-[8px] sm:text-[10px] font-bold tracking-[0.4em] text-brand uppercase mb-1">
          INTERACTIVE 3D PLATFORM
        </p>
        <h2 className="text-xl sm:text-3xl md:text-5xl font-black tracking-wider uppercase text-white mb-1 sm:mb-2 leading-tight">
          EXPLORE EVERY ANGLE
        </h2>
        <p className="text-[10px] sm:text-xs text-white/50 leading-relaxed font-sans hidden sm:block">
          Click and drag to rotate the Porsche 911 GT3 RS in full 3D space. Scroll to zoom. Customize paint, wheels, interior, and calipers below.
        </p>
      </div>

      {/* Floating gesture hint - hidden on mobile */}
      <div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex-col items-center gap-3 pointer-events-none transition-all duration-700 hidden sm:flex ${
          hasInteracted ? 'opacity-0 scale-90' : 'opacity-100 scale-100'
        }`}
      >
        <div className="h-16 w-16 rounded-full bg-brand/10 border border-brand/40 flex items-center justify-center animate-pulse-slow">
          <Rotate3d className="w-8 h-8 text-brand animate-bounce" />
        </div>
        <span className="text-[9px] font-extrabold tracking-[0.3em] text-white/60 uppercase">
          Drag to orbit
        </span>
      </div>

      {/* Main 3D Canvas */}
      <div className="absolute inset-0 z-10">
        {inView && (
          <Canvas
            camera={{ position: [5, 2.0, 5], fov: 38 }}
            pixelRatio={Math.min(window.devicePixelRatio, 2)}
            frameloop={inView ? 'always' : 'never'}
            gl={{ alpha: true, antialias: true }}
          >
            <ambientLight intensity={0.6} />
            <directionalLight position={[10, 15, 10]} intensity={1.8} castShadow />
            <directionalLight position={[-10, 10, -10]} intensity={0.8} />
            <directionalLight position={[0, 10, -15]} intensity={1.4} />

            <Suspense fallback={<Loader3D />}>
              <Bounds fit clip observe margin={1.1}>
                <CarModel
                  selectedColor={selectedColor}
                  wheelColor={wheelColor}
                  interiorColor={interiorColor}
                  caliperColor={caliperColor}
                  carbonFiberTrim={carbonFiberTrim}
                />
              </Bounds>

              <ContactShadows
                position={[0, -0.9, 0]}
                opacity={0.65}
                scale={10}
                blur={2.5}
                far={2}
              />

              <Environment preset={envPreset} background={showEnvBackground} blur={0.7} />
              <CameraAnimator preset={preset} />
            </Suspense>

            <OrbitControls
              enablePan={false}
              minDistance={3.5}
              maxDistance={7.5}
              autoRotate={autoRotate}
              autoRotateSpeed={0.5}
              onStart={handleInteractionStart}
              makeDefault
            />
          </Canvas>
        )}
      </div>

      {/* Customization panel - responsive: full width on mobile, fixed on larger */}
      {showCustomization && (
        <div className="absolute left-2 sm:left-4 md:left-12 bottom-2 sm:bottom-4 md:bottom-20 z-20 w-[calc(100%-1rem)] sm:w-[calc(100%-2rem)] md:w-[280px] max-w-[280px] mx-auto md:mx-0">
          <div className="glass-card rounded-2xl border border-white/10 overflow-hidden backdrop-blur-md relative">
            <button
              onClick={() => setShowCustomization(false)}
              className="absolute top-2 right-2 z-30 p-1 rounded-full hover:bg-white/10 transition-colors duration-200 text-white/40 hover:text-white"
              aria-label="Close customization panel"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex border-b border-white/5 pt-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex flex-col items-center gap-1 py-2.5 transition-all duration-200 cursor-pointer relative ${
                      active ? 'text-brand' : 'text-white/40 hover:text-white/70'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[8px] font-bold tracking-widest uppercase">{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-brand rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-3 sm:p-4">
              {activeTab === 'paint' && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[9px] font-extrabold tracking-[0.2em] text-white/40 uppercase">
                      Exterior Paint
                    </span>
                    <span className="text-[9px] font-bold text-white/70">
                      {currentLabel(paintSwatches, selectedColor)}
                    </span>
                  </div>
                  <SwatchRow options={paintSwatches} value={selectedColor} onChange={setSelectedColor} />
                </div>
              )}

              {activeTab === 'wheels' && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[9px] font-extrabold tracking-[0.2em] text-white/40 uppercase">
                      Wheel Finish
                    </span>
                    <span className="text-[9px] font-bold text-white/70">
                      {currentLabel(wheelSwatches, wheelColor)}
                    </span>
                  </div>
                  <SwatchRow options={wheelSwatches} value={wheelColor} onChange={setWheelColor} />
                </div>
              )}

              {activeTab === 'interior' && (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[9px] font-extrabold tracking-[0.2em] text-white/40 uppercase">
                        Cabin Trim
                      </span>
                      <span className="text-[9px] font-bold text-white/70">
                        {currentLabel(interiorSwatches, interiorColor)}
                      </span>
                    </div>
                    <SwatchRow options={interiorSwatches} value={interiorColor} onChange={setInteriorColor} />
                  </div>

                  <button
                    onClick={() => setCarbonFiberTrim(!carbonFiberTrim)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                      carbonFiberTrim
                        ? 'bg-brand/10 border-brand/40 text-brand'
                        : 'bg-white/[0.02] border-white/5 text-white/60 hover:text-white hover:border-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-bold tracking-widest uppercase">Carbon Fiber Trim</span>
                    </span>
                    <span
                      className={`h-4 w-7 rounded-full relative transition-colors duration-200 ${
                        carbonFiberTrim ? 'bg-brand' : 'bg-white/10'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all duration-200 ${
                          carbonFiberTrim ? 'left-3.5' : 'left-0.5'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              )}

              {activeTab === 'calipers' && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[9px] font-extrabold tracking-[0.2em] text-white/40 uppercase">
                      Brake Calipers
                    </span>
                    <span className="text-[9px] font-bold text-white/70">
                      {currentLabel(caliperSwatches, caliperColor)}
                    </span>
                  </div>
                  <SwatchRow options={caliperSwatches} value={caliperColor} onChange={setCaliperColor} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating button to reopen customization panel */}
      {!showCustomization && (
        <button
          onClick={() => setShowCustomization(true)}
          className="absolute left-4 md:left-12 bottom-4 md:bottom-20 z-20 p-3 rounded-full bg-brand/20 border border-brand/40 text-brand hover:bg-brand/30 transition-all duration-200 backdrop-blur-md"
          aria-label="Open customization panel"
        >
          <Settings className="w-5 h-5" />
        </button>
      )}

      {/* Right HUD - responsive: smaller on mobile */}
      <div className="absolute right-2 sm:right-4 md:right-12 bottom-2 sm:bottom-4 md:bottom-20 z-20 flex flex-col gap-3 items-end">
        <span className="text-[8px] sm:text-[9px] font-extrabold tracking-[0.2em] text-white/40 uppercase hidden sm:block">
          Camera Presets
        </span>
        <div className="flex flex-col gap-1.5 w-28 sm:w-36">
          {presets.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setPreset(item.id);
                setHasInteracted(true);
              }}
              className={`px-2 sm:px-4 py-1.5 sm:py-2 text-[8px] sm:text-[10px] font-bold tracking-widest text-left rounded-lg transition-all duration-200 cursor-pointer border ${
                preset === item.id
                  ? 'bg-brand text-white border-brand shadow-md shadow-brand/10 text-glow'
                  : 'bg-white/[0.02] border-white/5 text-white/60 hover:text-white hover:border-white/10 hover:bg-white/[0.04]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          onClick={handleResetView}
          className="flex items-center gap-2 px-2 sm:px-4 py-1.5 sm:py-2 mt-1 text-[8px] sm:text-[10px] font-bold tracking-widest rounded-lg border border-white/5 bg-white/[0.02] text-white/50 hover:text-white hover:border-white/10 transition-all duration-200 cursor-pointer w-28 sm:w-36 justify-center"
        >
          <RotateCcw className="w-3 h-3 sm:w-3 sm:h-3" />
          <span className="hidden sm:inline">Reset View</span>
          <span className="sm:hidden">Reset</span>
        </button>

        <span className="text-[8px] sm:text-[9px] font-extrabold tracking-[0.2em] text-white/40 uppercase mt-2 sm:mt-3">
          Lighting
        </span>
        <div className="flex gap-1.5">
          {envOptions.map((opt) => {
            const Icon = opt.icon;
            const active = envPreset === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setEnvPreset(opt.id)}
                title={opt.label}
                className={`h-6 w-6 sm:h-8 sm:w-8 rounded-lg border flex items-center justify-center transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-brand/15 border-brand/40 text-brand'
                    : 'bg-white/[0.02] border-white/5 text-white/40 hover:text-white/70 hover:border-white/10'
                }`}
              >
                <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setShowEnvBackground(!showEnvBackground)}
          className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-1.5 sm:py-2 mt-1 text-[8px] sm:text-[10px] font-bold tracking-widest rounded-lg border transition-all duration-200 cursor-pointer w-28 sm:w-36 justify-center ${
            showEnvBackground
              ? 'bg-brand/10 border-brand/40 text-brand'
              : 'bg-white/[0.02] border-white/5 text-white/50 hover:text-white hover:border-white/10'
          }`}
        >
          <ImageIcon className="w-3 h-3 sm:w-3 sm:h-3" />
          <span className="hidden sm:inline">{showEnvBackground ? 'HDRI Backdrop' : 'Garage Backdrop'}</span>
          <span className="sm:hidden">{showEnvBackground ? 'HDRI' : 'Garage'}</span>
        </button>
      </div>

      {/* Auto-rotate toggle - responsive positioning */}
      <div className="absolute top-16 sm:top-24 right-4 md:right-12 z-20 flex items-center gap-3">
        <button
          onClick={() => setAutoRotate(!autoRotate)}
          className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-1 sm:py-2 rounded-full border border-white/10 hover:border-white/20 bg-white/[0.02] transition-all duration-200 cursor-pointer text-[8px] sm:text-[9px]"
        >
          {autoRotate ? (
            <>
              <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-brand" />
              <span className="hidden sm:inline text-white/80 tracking-widest uppercase">Pause Idle Rotation</span>
              <span className="sm:hidden text-white/80">Pause</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
              <span className="hidden sm:inline text-white/80 tracking-widest uppercase">Resume Rotation</span>
              <span className="sm:hidden text-white/80">Resume</span>
            </>
          )}
        </button>
      </div>

      {/* Bottom Status Bar - responsive */}
      <div className="w-full z-20 glass border-t border-white/5 px-3 sm:px-6 md:px-12 py-2 sm:py-3.5 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-brand animate-spin-slow" />
          <span className="text-[7px] sm:text-[9px] font-bold tracking-[0.2em] text-white/50 uppercase hidden xs:inline">
            3D Viewer Active • Drag viewport to rotate • Scroll to zoom
          </span>
          <span className="text-[7px] sm:text-[9px] font-bold tracking-[0.2em] text-white/50 uppercase xs:hidden">
            3D Viewer
          </span>
        </div>
        <span className="text-[7px] sm:text-[9px] font-bold tracking-[0.25em] text-white/30 uppercase font-mono hidden sm:inline">
          {envPreset.toUpperCase()} LIGHTING • WebGL Renderer
        </span>
        <span className="text-[7px] sm:text-[9px] font-bold tracking-[0.25em] text-white/30 uppercase font-mono sm:hidden">
          {envPreset.toUpperCase()}
        </span>
      </div>
    </section>
  );
};

export default InteractiveModelViewer;