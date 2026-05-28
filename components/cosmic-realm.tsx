"use client";

import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { BlockMath } from 'react-katex';
import { useQuantumState } from '@/components/quantum-state-context';
import { useAudioSynthesis } from '@/components/use-audio-synthesis';
import { QuantumErrorBoundary } from '@/components/quantum-error-boundary';

const PLANET_YEARS = {
  Mars: 1.88,
  Jupiter: 11.86,
  Venus: 0.62
} as const;

const LIGHT_SPEED_FACTOR = 0.9;

function clampNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : 0;
}

function formatValue(value: number) {
  return value.toFixed(2).replace(/\.00$/, '');
}

function Starfield() {
  const pointsRef = useRef<THREE.Points>(null);
  const { pointer, camera } = useThree();

  const positions = useMemo(() => {
    const starCount = 900;
    const array = new Float32Array(starCount * 3);

    for (let index = 0; index < starCount; index += 1) {
      const offset = index * 3;
      const radius = 12 + Math.random() * 14;
      const angle = Math.random() * Math.PI * 2;

      array[offset] = Math.cos(angle) * radius;
      array[offset + 1] = (Math.random() - 0.5) * 12;
      array[offset + 2] = -Math.random() * 28;
    }

    return array;
  }, []);

  useFrame((state, delta) => {
    const points = pointsRef.current;

    if (!points) {
      return;
    }

    points.rotation.z += delta * 0.015;
    points.rotation.y += delta * 0.03;

    camera.position.x += (pointer.x * 1.2 - camera.position.x) * 0.035;
    camera.position.y += (pointer.y * 0.75 - camera.position.y) * 0.035;
    camera.lookAt(0, 0, -12);

    const geometry = points.geometry as THREE.BufferGeometry;
    const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;

    for (let index = 0; index < attribute.count; index += 1) {
      const z = attribute.getZ(index) + delta * 2.5;

      if (z > 2) {
        const radius = 12 + Math.random() * 14;
        const angle = Math.random() * Math.PI * 2;
        attribute.setXYZ(
          index,
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 12,
          -28 - Math.random() * 10
        );
        continue;
      }

      attribute.setZ(index, z);
    }

    attribute.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={positions} count={positions.length / 3} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#9dd7ff" size={0.09} sizeAttenuation transparent opacity={0.92} depthWrite={false} />
    </points>
  );
}

function NumberTicker({ value, decimals = 2 }: { value: number; decimals?: number }) {
  const motionValue = useMotionValue(0);
  const rounded = useTransform(motionValue, (latest) => latest.toFixed(decimals).replace(/\.0+$/, '').replace(/(\.\d*?[1-9])0+$/, '$1'));

  useEffect(() => {
    const controls = animate(motionValue, value, {
      type: 'spring',
      stiffness: 260,
      damping: 24,
      mass: 0.7,
      restDelta: 0.001
    });
    return () => controls.stop();
  }, [motionValue, value]);

  return <motion.span>{rounded}</motion.span>;
}

function CosmicFallback() {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[1.9rem] bg-[linear-gradient(135deg,#07111f_0%,#14244b_34%,#3a4f7a_68%,#8ba1c9_100%)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(157,215,255,0.36),transparent_42%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.16),transparent_28%)] opacity-80" />
      <div className="absolute inset-x-0 bottom-4 flex justify-center px-4">
        <div className="rounded-full border border-white/15 bg-black/20 px-3 py-2 text-center text-[0.68rem] text-white/85 backdrop-blur-md">
          Advanced WebGL effects disabled for compatibility.
        </div>
      </div>
    </div>
  );
}

function CosmicScene({ audioEnabled, earthAge, travelYears }: { audioEnabled: boolean; earthAge: string; travelYears: string }) {
  const { playDrone } = useAudioSynthesis(audioEnabled);
  const hasMounted = useRef(false);

  useEffect(() => {
    if (!audioEnabled) {
      return;
    }

    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }

    playDrone();
  }, [audioEnabled, earthAge, travelYears, playDrone]);

  return (
    <div className="absolute inset-0 opacity-70">
      <Canvas
        className="absolute inset-0"
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 8], fov: 60 }}
        gl={{ alpha: true, antialias: true }}
      >
        <color attach="background" args={['#050816']} />
        <fog attach="fog" args={['#050816', 10, 36]} />
        <ambientLight intensity={0.45} />
        <Starfield />
      </Canvas>
    </div>
  );
}

export function CosmicRealm() {
  const { state, setState, addToHistory } = useQuantumState();
  const { cosmic, audioEnabled } = state;

  function logHistory(description: string, result: string) {
    addToHistory('cosmic', description, result);
  }

  const planetaryAges = useMemo(() => {
    const age = clampNumber(cosmic.earthAge);

    return {
      Mars: age / PLANET_YEARS.Mars,
      Jupiter: age / PLANET_YEARS.Jupiter,
      Venus: age / PLANET_YEARS.Venus
    };
  }, [cosmic.earthAge]);

  const timeDilation = useMemo(() => {
    const earthYears = clampNumber(cosmic.travelYears);
    const lorentzFactor = 1 / Math.sqrt(1 - LIGHT_SPEED_FACTOR ** 2);

    return {
      properTime: earthYears,
      earthTimePassed: earthYears * lorentzFactor,
      lorentzFactor
    };
  }, [cosmic.travelYears]);

  function updateCosmic(nextValues: Partial<typeof cosmic>) {
    setState((current) => ({
      ...current,
      cosmic: {
        ...current.cosmic,
        ...nextValues
      }
    }));
  }

  return (
    <section className="space-y-6 text-[var(--foreground)]">
      <div className="space-y-3">
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.38em] text-[var(--accent)]">Relativity Lab</p>
        <h2 className="text-3xl font-semibold md:text-4xl">Cosmic Realm</h2>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted)] md:text-base">
          A floating, glassmorphic physics playground for planetary age shifts and near-light-speed time dilation.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
        <article className="overflow-hidden rounded-[1.9rem] border border-white/10 bg-[radial-gradient(circle_at_top,rgba(141,178,255,0.16),transparent_42%),linear-gradient(180deg,rgba(10,12,30,0.9),rgba(4,6,22,0.96))] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.42)] backdrop-blur-md transition-realm">
          <QuantumErrorBoundary fallback={<CosmicFallback />}>
            <CosmicScene audioEnabled={audioEnabled} earthAge={cosmic.earthAge} travelYears={cosmic.travelYears} />
          </QuantumErrorBoundary>

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-[var(--accent)]">01</p>
              <h3 className="mt-2 text-lg font-semibold text-white">Planetary Age Calculator</h3>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[0.68rem] text-white/70">
              orbital periods
            </span>
          </div>

          <div className="relative z-10 mt-5 space-y-5">
            <label className="block space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-white/60">Earth age in years</span>
              <input
                type="number"
                min="0"
                step="1"
                value={cosmic.earthAge}
                onChange={(event) => {
                  const nextEarthAge = event.target.value;
                  updateCosmic({ earthAge: nextEarthAge });
                  const age = clampNumber(nextEarthAge);
                  logHistory(
                    'Planetary Age',
                    `Earth age ${age || 0} -> Mars ${formatValue(age / PLANET_YEARS.Mars)}, Jupiter ${formatValue(age / PLANET_YEARS.Jupiter)}, Venus ${formatValue(age / PLANET_YEARS.Venus)}`
                  );
                }}
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 font-mono text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_24%,transparent)]"
              />
            </label>

            <div className="grid gap-4 md:grid-cols-3">
              {Object.entries(planetaryAges).map(([planet, age]) => (
                <div key={planet} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-white/55">{planet}</p>
                  <p className="mt-2 text-2xl font-semibold text-[var(--accent)]">{formatValue(age)}</p>
                  <p className="mt-1 text-xs text-white/45">planetary years</p>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="rounded-[1.9rem] border border-white/10 bg-[linear-gradient(180deg,rgba(12,14,36,0.86),rgba(7,10,22,0.96))] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.42)] backdrop-blur-md transition-realm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-[var(--accent)]">02</p>
              <h3 className="mt-2 text-lg font-semibold text-white">Time Dilation Calculator</h3>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[0.68rem] text-white/70">
              90% c
            </span>
          </div>

          <div className="mt-5 space-y-5">
            <label className="block space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-white/60">
                Years spent traveling on ship
              </span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={cosmic.travelYears}
                onChange={(event) => {
                  const nextTravelYears = event.target.value;
                  updateCosmic({ travelYears: nextTravelYears });
                  const earthYears = clampNumber(nextTravelYears);
                  const lorentzFactor = 1 / Math.sqrt(1 - LIGHT_SPEED_FACTOR ** 2);
                  logHistory(
                    'Time Dilation',
                    `${earthYears || 0} ship years -> ${formatValue(earthYears * lorentzFactor)} Earth years at γ ${formatValue(lorentzFactor)}`
                  );
                }}
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 font-mono text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_24%,transparent)]"
              />
            </label>

            <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.26em] text-white/55">Lorentz factor</p>
              <p className="mt-2 text-4xl font-semibold text-[var(--accent)]">
                <NumberTicker value={timeDilation.lorentzFactor} decimals={2} />
              </p>
              <div className="mt-3 rounded-2xl border border-cyan-300/20 bg-slate-950/50 px-4 py-3 text-[var(--accent)] shadow-[0_0_32px_rgba(141,178,255,0.12)]">
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.26em] text-white/55">Formula</p>
                <BlockMath
                  math="t' = \frac{t}{\sqrt{1 - v^2/c^2}}"
                  renderError={(error) => <span className="text-sm text-rose-300">{error.message}</span>}
                />
              </div>
              <p className="mt-2 text-sm text-white/55">
                Using the Lorentz factor with velocity fixed at 90% of the speed of light.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-white/55">Your ship time</p>
                <p className="mt-2 text-2xl font-semibold text-white">
                  <NumberTicker value={timeDilation.properTime} decimals={2} /> years
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-white/55">Earth time passed</p>
                <p className="mt-2 text-2xl font-semibold text-[var(--accent)]">
                  <NumberTicker value={timeDilation.earthTimePassed} decimals={2} /> years
                </p>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}