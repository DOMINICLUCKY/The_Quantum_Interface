"use client";

import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useQuantumState } from '@/components/quantum-state-context';
import { useAudioSynthesis } from '@/components/use-audio-synthesis';

const GLOBAL_AVERAGE = 13;

const commuteFactors = {
  Gas: 0.404,
  Electric: 0.12,
  'Public Transit': 0.06
} as const;

const dietFactors = {
  'Meat-heavy': 7.5,
  Omnivore: 5.2,
  Vegetarian: 3.4,
  Vegan: 2.4
} as const;

function clampNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : 0;
}

function NumberTicker({ value, decimals = 1 }: { value: number; decimals?: number }) {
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

function clampPercent(value: number) {
  return Math.min(Math.max(value, 0), 100);
}

export function EarthRealm() {
  const { state, setState, addToHistory } = useQuantumState();
  const { earth, audioEnabled } = state;
  const [commuteReduction, setCommuteReduction] = useState(0);
  const [meatReduction, setMeatReduction] = useState(0);
  const { playPop } = useAudioSynthesis(audioEnabled);

  function logHistory(description: string, result: string) {
    addToHistory('earth', description, result);
  }

  function calculateFootprint(nextEarth: typeof earth) {
    const miles = clampNumber(nextEarth.milesDriven);
    const kWh = clampNumber(nextEarth.monthlyElectricity);
    const commuteDaily = miles * commuteFactors[nextEarth.vehicleType];
    const dietDaily = dietFactors[nextEarth.dietType];
    const electricityDaily = (kWh * 0.000707) / 30;

    return commuteDaily + dietDaily + electricityDaily;
  }

  function calculateWhatIf(nextEarth: typeof earth, nextCommuteReduction: number, nextMeatReduction: number) {
    const miles = clampNumber(nextEarth.milesDriven);
    const kWh = clampNumber(nextEarth.monthlyElectricity);
    const commuteDaily = miles * commuteFactors[nextEarth.vehicleType] * (1 - clampPercent(nextCommuteReduction) / 100);
    const currentDietDaily = dietFactors[nextEarth.dietType];
    const veganBaseline = dietFactors.Vegan;
    const dietDaily = currentDietDaily - (currentDietDaily - veganBaseline) * (clampPercent(nextMeatReduction) / 100);
    const electricityDaily = (kWh * 0.000707) / 30;

    return commuteDaily + dietDaily + electricityDaily;
  }

  const footprint = useMemo(() => {
    return calculateFootprint(earth);
  }, [earth.dietType, earth.milesDriven, earth.monthlyElectricity, earth.vehicleType]);

  const whatIfFootprint = useMemo(() => {
    return calculateWhatIf(earth, commuteReduction, meatReduction);
  }, [commuteReduction, earth.dietType, earth.milesDriven, earth.monthlyElectricity, earth.vehicleType, meatReduction]);

  const progress = Math.min((footprint / GLOBAL_AVERAGE) * 100, 160);
  const delta = GLOBAL_AVERAGE - footprint;
  const isBelowAverage = footprint < GLOBAL_AVERAGE;
  const whatIfDelta = footprint - whatIfFootprint;
  const chartMax = Math.max(footprint, whatIfFootprint, GLOBAL_AVERAGE, 1);

  function triggerPop() {
    playPop();
  }

  function updateEarth(nextValues: Partial<typeof earth>) {
    setState((current) => ({
      ...current,
      earth: {
        ...current.earth,
        ...nextValues
      }
    }));
  }

  return (
    <section className="space-y-6 rounded-[2rem] border border-emerald-800/20 bg-[#061411]/90 p-4 text-emerald-50 shadow-[0_24px_90px_rgba(0,0,0,0.35)] backdrop-blur-xl md:p-6">
      <div className="space-y-3">
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.38em] text-emerald-300/70">Carbon Footprint</p>
        <h2 className="text-3xl font-semibold text-white md:text-4xl">Earth Realm</h2>
        <p className="max-w-2xl text-sm leading-6 text-emerald-200/60 md:text-base">
          A calm, earth-toned calculator that estimates a daily footprint from commute, diet, and electricity usage.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <article className="rounded-2xl border border-emerald-800/30 bg-emerald-950/30 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-md transition-realm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-emerald-300/70">Daily Inputs</p>
              <h3 className="mt-2 text-lg font-semibold text-emerald-50">Sustainable activity mixer</h3>
            </div>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-900/30 px-3 py-1 font-mono text-[0.68rem] text-emerald-300/70 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              live estimate
            </span>
          </div>

          <div className="mt-5 space-y-5">
            <label className="block space-y-2">
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-emerald-300/70">
                  Commute miles per day
                </span>
                <span className="font-mono text-sm text-emerald-50">{earth.milesDriven || 0} mi</span>
              </div>
              <input
                type="range"
                min="0"
                max="120"
                step="1"
                value={earth.milesDriven}
                onChange={(event) => {
                  triggerPop();
                  const nextMilesDriven = event.target.value;
                  const nextEarth = { ...earth, milesDriven: nextMilesDriven };
                  updateEarth({ milesDriven: nextMilesDriven });
                  logHistory('Daily footprint', `${nextMilesDriven} mi commute -> ${calculateFootprint(nextEarth).toFixed(1)} kg CO2/day`);
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-emerald-950/70 accent-emerald-400"
              />
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block space-y-2">
                <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-emerald-300/70">Vehicle</span>
                <select
                  value={earth.vehicleType}
                  onChange={(event) => {
                    triggerPop();
                    const nextVehicleType = event.target.value as typeof earth.vehicleType;
                    const nextEarth = { ...earth, vehicleType: nextVehicleType };
                    updateEarth({ vehicleType: nextVehicleType });
                    logHistory('Daily footprint', `${nextVehicleType} commute -> ${calculateFootprint(nextEarth).toFixed(1)} kg CO2/day`);
                  }}
                  className="w-full rounded-2xl border border-emerald-800/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-50 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/35 focus:shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                >
                  {Object.keys(commuteFactors).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-2">
                <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-emerald-300/70">Diet</span>
                <select
                  value={earth.dietType}
                  onChange={(event) => {
                    triggerPop();
                    const nextDietType = event.target.value as typeof earth.dietType;
                    const nextEarth = { ...earth, dietType: nextDietType };
                    updateEarth({ dietType: nextDietType });
                    logHistory('Daily footprint', `${nextDietType} diet -> ${calculateFootprint(nextEarth).toFixed(1)} kg CO2/day`);
                  }}
                  className="w-full rounded-2xl border border-emerald-800/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-50 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/35 focus:shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                >
                  {Object.keys(dietFactors).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-emerald-300/70">
                Monthly electricity usage (kWh)
              </span>
              <input
                type="number"
                min="0"
                step="1"
                value={earth.monthlyElectricity}
                onChange={(event) => {
                  triggerPop();
                  const nextMonthlyElectricity = event.target.value;
                  const nextEarth = { ...earth, monthlyElectricity: nextMonthlyElectricity };
                  updateEarth({ monthlyElectricity: nextMonthlyElectricity });
                  logHistory('Daily footprint', `${nextMonthlyElectricity || 0} kWh/month -> ${calculateFootprint(nextEarth).toFixed(1)} kg CO2/day`);
                }}
                className="w-full rounded-2xl border border-emerald-800/30 bg-emerald-950/30 px-4 py-3 font-mono text-sm text-emerald-50 outline-none transition placeholder:text-emerald-200/35 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/35 focus:shadow-[0_0_15px_rgba(16,185,129,0.3)]"
              />
            </label>
          </div>
        </article>

        <article className="rounded-2xl border border-emerald-800/30 bg-emerald-950/30 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-md transition-realm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-emerald-300/70">Output</p>
              <h3 className="mt-2 text-lg font-semibold text-white">Daily footprint</h3>
            </div>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-900/30 px-3 py-1 font-mono text-[0.68rem] text-emerald-300/70 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              vs global average
            </span>
          </div>

          <div className="mt-5 rounded-2xl border border-emerald-800/30 bg-emerald-950/30 p-5 text-center backdrop-blur-md">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.3em] text-emerald-300/70">Estimated CO2</p>
            <p className="mt-3 text-5xl font-semibold tracking-tight text-white drop-shadow-[0_0_15px_rgba(52,211,153,0.4)]">
              <NumberTicker value={footprint} decimals={1} />
            </p>
            <p className="mt-2 text-sm text-emerald-200/60">kg CO2/day</p>

            <div className="mt-5 rounded-full bg-emerald-950/70 p-1">
              <div
                className="h-3 rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-300 transition-all duration-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 text-sm">
              <span className="text-emerald-200/60">Global average: {GLOBAL_AVERAGE} kg/day</span>
              <span className={isBelowAverage ? 'font-medium text-emerald-300' : 'font-medium text-white'}>
                <NumberTicker value={Math.abs(delta)} decimals={1} /> {isBelowAverage ? 'below average' : 'above average'}
              </span>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-emerald-800/30 bg-emerald-950/30 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-emerald-300/70">What-If Scenarios</p>
                <h4 className="mt-2 text-base font-semibold text-white">Model your potential savings</h4>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-900/30 px-3 py-1 font-mono text-[0.68rem] text-emerald-300/70 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                live preview
              </span>
            </div>

            <div className="mt-5 space-y-5">
              <label className="block space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-emerald-300/70">
                    What if I reduced my commute by {clampPercent(commuteReduction)}%?
                  </span>
                  <span className="font-mono text-sm text-emerald-50">-{clampPercent(commuteReduction)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={commuteReduction}
                  onChange={(event) => {
                    triggerPop();
                    const nextCommuteReduction = Number(event.target.value);
                    setCommuteReduction(nextCommuteReduction);
                    logHistory('What-if scenario', `${clampPercent(nextCommuteReduction)}% commute reduction -> ${calculateWhatIf(earth, nextCommuteReduction, meatReduction).toFixed(1)} kg CO2/day`);
                  }}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-emerald-950/70 accent-emerald-400"
                />
              </label>

              <label className="block space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-emerald-300/70">
                    What if I ate {clampPercent(meatReduction)}% less meat?
                  </span>
                  <span className="font-mono text-sm text-emerald-50">-{clampPercent(meatReduction)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={meatReduction}
                  onChange={(event) => {
                    triggerPop();
                    const nextMeatReduction = Number(event.target.value);
                    setMeatReduction(nextMeatReduction);
                    logHistory('What-if scenario', `${clampPercent(nextMeatReduction)}% meat reduction -> ${calculateWhatIf(earth, commuteReduction, nextMeatReduction).toFixed(1)} kg CO2/day`);
                  }}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-emerald-950/70 accent-emerald-400"
                />
              </label>

              <div className="rounded-2xl border border-emerald-800/30 bg-emerald-950/30 p-4 backdrop-blur-md">
                <div className="flex items-center justify-between gap-3 text-sm text-emerald-200/60">
                  <span>Current footprint</span>
                  <span>What-if footprint</span>
                </div>

                <div className="mt-4 flex items-end gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex h-48 items-end rounded-xl border border-emerald-800/30 bg-emerald-950/50 p-3">
                      <div
                        className="w-full rounded-[0.8rem] bg-gradient-to-t from-emerald-700 via-emerald-500 to-emerald-300 shadow-[0_12px_24px_rgba(16,185,129,0.25)] transition-all duration-500"
                        style={{ height: `${(footprint / chartMax) * 100}%` }}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-xs uppercase tracking-[0.24em] text-emerald-300/70">Current</p>
                      <p className="mt-1 text-lg font-semibold text-white">
                        <NumberTicker value={footprint} decimals={1} /> kg/day
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex h-48 items-end rounded-xl border border-emerald-800/30 bg-emerald-950/50 p-3">
                      <div
                        className="w-full rounded-[0.8rem] bg-gradient-to-t from-emerald-600 via-emerald-400 to-lime-300 shadow-[0_12px_24px_rgba(16,185,129,0.25)] transition-all duration-500"
                        style={{ height: `${(whatIfFootprint / chartMax) * 100}%` }}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-xs uppercase tracking-[0.24em] text-emerald-300/70">What-if</p>
                      <p className="mt-1 text-lg font-semibold text-white">
                        <NumberTicker value={whatIfFootprint} decimals={1} /> kg/day
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                  <span className="text-emerald-200/60">Projected change</span>
                  <span className={whatIfDelta >= 0 ? 'font-medium text-emerald-300' : 'font-medium text-white'}>
                    <NumberTicker value={Math.abs(whatIfDelta)} decimals={1} /> {whatIfDelta >= 0 ? 'saved' : 'added'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-800/30 bg-emerald-950/30 p-4 backdrop-blur-md">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-emerald-300/70">Commute</p>
              <p className="mt-2 text-lg font-semibold text-white">
                <NumberTicker value={clampNumber(earth.milesDriven) * commuteFactors[earth.vehicleType]} decimals={1} />
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-800/30 bg-emerald-950/30 p-4 backdrop-blur-md">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-emerald-300/70">Diet</p>
              <p className="mt-2 text-lg font-semibold text-white">
                <NumberTicker value={dietFactors[earth.dietType]} decimals={1} />
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-800/30 bg-emerald-950/30 p-4 backdrop-blur-md">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-emerald-300/70">Electricity</p>
              <p className="mt-2 text-lg font-semibold text-white">
                <NumberTicker value={((clampNumber(earth.monthlyElectricity) * 0.000707) / 30) || 0} decimals={2} />
              </p>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}