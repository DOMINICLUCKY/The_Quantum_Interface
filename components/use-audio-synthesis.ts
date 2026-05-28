"use client";

import { useCallback, useEffect } from 'react';

type AudioContextLike = AudioContext;

let sharedAudioContext: AudioContextLike | null = null;
let unlockListenersAttached = false;

function getAudioContext() {
  if (typeof window === 'undefined') {
    return null;
  }

  if (!sharedAudioContext) {
    const NativeAudioContext = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!NativeAudioContext) {
      return null;
    }

    sharedAudioContext = new NativeAudioContext();
  }

  return sharedAudioContext;
}

async function resumeAudioContext() {
  const audioContext = getAudioContext();

  if (!audioContext || audioContext.state === 'running') {
    return;
  }

  await audioContext.resume();
}

function unlockOnFirstGesture() {
  if (unlockListenersAttached || typeof window === 'undefined') {
    return;
  }

  unlockListenersAttached = true;

  const unlock = () => {
    void resumeAudioContext();
  };

  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
  window.addEventListener('keydown', unlock, { once: true, capture: true });
  window.addEventListener('touchstart', unlock, { once: true, capture: true });
}

function playEnvelope(options: {
  type: OscillatorType;
  frequency: number;
  attack: number;
  decay: number;
  sustain?: number;
  release?: number;
  gain: number;
  filterType?: BiquadFilterType;
  filterFrequency?: number;
  detune?: number;
  duration?: number;
}) {
  const audioContext = getAudioContext();

  if (!audioContext) {
    return;
  }

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const outputGain = audioContext.createGain();

  oscillator.type = options.type;
  oscillator.frequency.setValueAtTime(options.frequency, now);

  if (options.detune) {
    oscillator.detune.setValueAtTime(options.detune, now);
  }

  let lastNode: AudioNode = oscillator;

  if (options.filterType) {
    const filter = audioContext.createBiquadFilter();
    filter.type = options.filterType;
    filter.frequency.setValueAtTime(options.filterFrequency ?? options.frequency * 2, now);
    filter.Q.setValueAtTime(0.8, now);
    lastNode.connect(filter);
    lastNode = filter;
  }

  lastNode.connect(outputGain);
  outputGain.connect(audioContext.destination);

  outputGain.gain.cancelScheduledValues(now);
  outputGain.gain.setValueAtTime(0.0001, now);
  outputGain.gain.linearRampToValueAtTime(options.gain, now + options.attack);
  outputGain.gain.exponentialRampToValueAtTime(Math.max(options.sustain ?? options.gain * 0.15, 0.0001), now + options.attack + options.decay);

  const release = options.release ?? options.decay;
  outputGain.gain.exponentialRampToValueAtTime(0.0001, now + options.attack + options.decay + release);

  oscillator.start(now);
  oscillator.stop(now + options.attack + options.decay + release + 0.05);
}

function playDroneEnvelope() {
  const audioContext = getAudioContext();

  if (!audioContext) {
    return;
  }

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();
  const dryGain = audioContext.createGain();
  const wetGain = audioContext.createGain();
  const delay = audioContext.createDelay(0.4);
  const feedback = audioContext.createGain();
  const masterGain = audioContext.createGain();

  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(92, now);
  oscillator.frequency.exponentialRampToValueAtTime(78, now + 2.4);
  oscillator.detune.setValueAtTime(-8, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(850, now + 2.2);
  filter.Q.setValueAtTime(0.9, now);

  dryGain.gain.setValueAtTime(0.72, now);
  wetGain.gain.setValueAtTime(0.2, now);
  feedback.gain.setValueAtTime(0.18, now);
  delay.delayTime.setValueAtTime(0.17, now);

  oscillator.connect(filter);
  filter.connect(dryGain);
  filter.connect(delay);
  delay.connect(wetGain);
  delay.connect(feedback);
  feedback.connect(delay);

  dryGain.connect(masterGain);
  wetGain.connect(masterGain);
  masterGain.connect(audioContext.destination);

  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.16, now + 0.1);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

  oscillator.start(now);
  oscillator.stop(now + 2.75);
}

export function useAudioSynthesis(enabled: boolean) {
  useEffect(() => {
    unlockOnFirstGesture();
  }, []);

  const playClack = useCallback(() => {
    if (!enabled) {
      return;
    }

    void resumeAudioContext();
    playEnvelope({
      type: 'square',
      frequency: 1680,
      attack: 0.001,
      decay: 0.022,
      sustain: 0.16,
      release: 0.045,
      gain: 0.26,
      filterType: 'highpass',
      filterFrequency: 900,
      detune: -12,
      duration: 0.08
    });
  }, [enabled]);

  const playPop = useCallback(() => {
    if (!enabled) {
      return;
    }

    void resumeAudioContext();
    playEnvelope({
      type: 'sine',
      frequency: 520,
      attack: 0.003,
      decay: 0.045,
      sustain: 0.12,
      release: 0.08,
      gain: 0.24,
      filterType: 'lowpass',
      filterFrequency: 1800,
      detune: 6,
      duration: 0.14
    });
  }, [enabled]);

  const playDrone = useCallback(() => {
    if (!enabled) {
      return;
    }

    void resumeAudioContext();
    playDroneEnvelope();
  }, [enabled]);

  return {
    playClack,
    playPop,
    playDrone,
    resumeAudioContext
  };
}