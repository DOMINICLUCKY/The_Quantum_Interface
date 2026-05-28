"use client";

import { ChangeEvent, useMemo } from 'react';
import { useQuantumState } from '@/components/quantum-state-context';
import { useAudioSynthesis } from '@/components/use-audio-synthesis';

function clampNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatRem(value: number) {
  return `${value.toFixed(4).replace(/\.0+$/, '').replace(/(\.\d*?[1-9])0+$/, '$1')}rem`;
}

function formatRatio(value: number) {
  return Number.isInteger(value) ? `${value}` : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

function normalizeHex(value: string) {
  const trimmed = value.trim().replace(/^#/, '').toUpperCase();

  if (/^[0-9A-F]{3}$/.test(trimmed)) {
    return trimmed
      .split('')
      .map((character) => character + character)
      .join('');
  }

  if (/^[0-9A-F]{6}$/.test(trimmed)) {
    return trimmed;
  }

  return '';
}

function hexToRgb(hex: string) {
  const normalized = normalizeHex(hex);

  if (!normalized) {
    return null;
  }

  const red = Number.parseInt(normalized.slice(0, 2), 16);
  const green = Number.parseInt(normalized.slice(2, 4), 16);
  const blue = Number.parseInt(normalized.slice(4, 6), 16);

  return { red, green, blue };
}

function rgbToHsl(red: number, green: number, blue: number) {
  const redFraction = red / 255;
  const greenFraction = green / 255;
  const blueFraction = blue / 255;

  const max = Math.max(redFraction, greenFraction, blueFraction);
  const min = Math.min(redFraction, greenFraction, blueFraction);
  const lightness = (max + min) / 2;

  if (max === min) {
    return { hue: 0, saturation: 0, lightness };
  }

  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);

  let hue = 0;

  switch (max) {
    case redFraction:
      hue = (greenFraction - blueFraction) / delta + (greenFraction < blueFraction ? 6 : 0);
      break;
    case greenFraction:
      hue = (blueFraction - redFraction) / delta + 2;
      break;
    default:
      hue = (redFraction - greenFraction) / delta + 4;
      break;
  }

  hue *= 60;

  return { hue, saturation, lightness };
}

function binaryToDecimal(binary: string) {
  if (!binary) {
    return null;
  }

  if (!/^[01]+$/.test(binary)) {
    return null;
  }

  return Number.parseInt(binary, 2);
}

function decimalToBinary(decimal: string) {
  if (decimal.trim() === '') {
    return null;
  }

  const parsed = Number(decimal);

  if (!Number.isInteger(parsed) || parsed < 0) {
    return null;
  }

  return parsed.toString(2);
}

export function DigitalRealm() {
  const { state, setState, addToHistory } = useQuantumState();
  const { digital, audioEnabled } = state;
  const { playClack } = useAudioSynthesis(audioEnabled);

  function updateDigital(nextValues: Partial<typeof digital>) {
    setState((current) => ({
      ...current,
      digital: {
        ...current.digital,
        ...nextValues
      }
    }));
  }

  const remValue = useMemo(() => {
    const base = clampNumber(digital.baseFontSize) || 16;
    return clampNumber(digital.pixels) / base;
  }, [digital.baseFontSize, digital.pixels]);

  const aspectHeight = useMemo(() => {
    const width = clampNumber(digital.ratioWidth);
    const height = clampNumber(digital.ratioHeight);
    const targetWidth = clampNumber(digital.newWidth);

    if (!width || !height || !targetWidth) {
      return 0;
    }

    return (targetWidth * height) / width;
  }, [digital.newWidth, digital.ratioHeight, digital.ratioWidth]);

  const color = useMemo(() => {
    const rgb = hexToRgb(digital.hex);

    if (!rgb) {
      return null;
    }

    const hsl = rgbToHsl(rgb.red, rgb.green, rgb.blue);

    return {
      rgb,
      hsl: {
        hue: Math.round(hsl.hue),
        saturation: Math.round(hsl.saturation * 100),
        lightness: Math.round(hsl.lightness * 100)
      },
      normalizedHex: `#${normalizeHex(digital.hex)}`
    };
  }, [digital.hex]);

  const decimalFromBinary = useMemo(() => binaryToDecimal(digital.binary), [digital.binary]);
  const binaryFromDecimal = useMemo(() => decimalToBinary(digital.decimal), [digital.decimal]);

  function triggerClack() {
    playClack();
  }

  function logHistory(description: string, result: string) {
    addToHistory('digital', description, result);
  }

  function handleDecimalChange(event: ChangeEvent<HTMLInputElement>) {
    triggerClack();
    const nextDecimal = event.target.value.replace(/[^\d]/g, '');
    updateDigital({ decimal: nextDecimal });

    const nextBinary = decimalToBinary(nextDecimal);
    updateDigital({ binary: nextBinary ?? '' });

    if (nextBinary !== null) {
      logHistory('Base Converter', `${nextDecimal || 0} → ${nextBinary}`);
    }
  }

  function handleBinaryChange(event: ChangeEvent<HTMLInputElement>) {
    triggerClack();
    const nextBinary = event.target.value.replace(/[^01]/g, '');
    updateDigital({ binary: nextBinary });

    const nextDecimal = binaryToDecimal(nextBinary);
    updateDigital({ decimal: nextDecimal === null ? '' : String(nextDecimal) });

    if (nextDecimal !== null) {
      logHistory('Base Converter', `${nextBinary || 0} → ${nextDecimal}`);
    }
  }

  return (
    <section className="space-y-6 text-[var(--foreground)]">
      <div className="space-y-3">
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.38em] text-[var(--accent)]">Developer Toolkit</p>
        <h2 className="text-3xl font-semibold md:text-4xl">Digital Realm</h2>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted)] md:text-base">
          Dark-mode utilities for fast front-end calculations, wrapped in a neon, terminal-style interface.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <article className="rounded-[1.75rem] border border-[var(--panel-border)] bg-black/30 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-md transition-realm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-[var(--accent)]">01</p>
              <h3 className="mt-2 text-lg font-semibold">Pixel to REM Converter</h3>
            </div>
            <span className="rounded-full border border-[var(--panel-border)] bg-white/5 px-3 py-1 font-mono text-[0.68rem] text-[var(--muted)]">
              live
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-[var(--muted)]">
                Base font size
              </span>
              <input
                type="number"
                min="1"
                step="1"
                value={digital.baseFontSize}
                onChange={(event) => {
                  triggerClack();
                  const nextBaseFontSize = event.target.value;
                  updateDigital({ baseFontSize: nextBaseFontSize });
                  const base = clampNumber(nextBaseFontSize) || 16;
                  const pixels = clampNumber(digital.pixels);
                  logHistory('Pixel to REM', `${pixels}px at ${base}px = ${formatRem(pixels / base)}`);
                }}
                className="w-full rounded-2xl border border-[var(--panel-border)] bg-[#050b12] px-4 py-3 font-mono text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]"
              />
            </label>
            <label className="space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-[var(--muted)]">Pixels</span>
              <input
                type="number"
                min="0"
                step="1"
                value={digital.pixels}
                onChange={(event) => {
                  triggerClack();
                  const nextPixels = event.target.value;
                  updateDigital({ pixels: nextPixels });
                  const base = clampNumber(digital.baseFontSize) || 16;
                  const pixels = clampNumber(nextPixels);
                  logHistory('Pixel to REM', `${pixels}px at ${base}px = ${formatRem(pixels / base)}`);
                }}
                className="w-full rounded-2xl border border-[var(--panel-border)] bg-[#050b12] px-4 py-3 font-mono text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]"
              />
            </label>
          </div>

          <div className="mt-5 rounded-2xl border border-[var(--panel-border)] bg-[#07131d] p-4">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.26em] text-[var(--muted)]">Output</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[var(--accent)]">{formatRem(remValue)}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">{digital.pixels || 0}px at {digital.baseFontSize || 16}px base.</p>
          </div>
        </article>

        <article className="rounded-[1.75rem] border border-[var(--panel-border)] bg-black/30 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-md transition-realm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-[var(--accent)]">02</p>
              <h3 className="mt-2 text-lg font-semibold">Aspect Ratio Calculator</h3>
            </div>
            <span className="rounded-full border border-[var(--panel-border)] bg-white/5 px-3 py-1 font-mono text-[0.68rem] text-[var(--muted)]">
              resize
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label className="space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-[var(--muted)]">Width</span>
              <input
                type="number"
                min="1"
                step="1"
                value={digital.ratioWidth}
                onChange={(event) => {
                  triggerClack();
                  const nextWidth = event.target.value;
                  updateDigital({ ratioWidth: nextWidth });
                  const width = clampNumber(nextWidth);
                  const height = clampNumber(digital.ratioHeight);
                  const targetWidth = clampNumber(digital.newWidth);

                  if (width && height && targetWidth) {
                    logHistory('Aspect Ratio', `${width}×${height} scaled to ${targetWidth}px = ${formatRatio((targetWidth * height) / width)}px`);
                  }
                }}
                className="w-full rounded-2xl border border-[var(--panel-border)] bg-[#050b12] px-4 py-3 font-mono text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]"
              />
            </label>
            <label className="space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-[var(--muted)]">Height</span>
              <input
                type="number"
                min="1"
                step="1"
                value={digital.ratioHeight}
                onChange={(event) => {
                  triggerClack();
                  const nextHeight = event.target.value;
                  updateDigital({ ratioHeight: nextHeight });
                  const width = clampNumber(digital.ratioWidth);
                  const height = clampNumber(nextHeight);
                  const targetWidth = clampNumber(digital.newWidth);

                  if (width && height && targetWidth) {
                    logHistory('Aspect Ratio', `${width}×${height} scaled to ${targetWidth}px = ${formatRatio((targetWidth * height) / width)}px`);
                  }
                }}
                className="w-full rounded-2xl border border-[var(--panel-border)] bg-[#050b12] px-4 py-3 font-mono text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]"
              />
            </label>
            <label className="space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-[var(--muted)]">
                New width
              </span>
              <input
                type="number"
                min="1"
                step="1"
                value={digital.newWidth}
                onChange={(event) => {
                  triggerClack();
                  const nextNewWidth = event.target.value;
                  updateDigital({ newWidth: nextNewWidth });
                  const width = clampNumber(digital.ratioWidth);
                  const height = clampNumber(digital.ratioHeight);
                  const targetWidth = clampNumber(nextNewWidth);

                  if (width && height && targetWidth) {
                    logHistory('Aspect Ratio', `${width}×${height} scaled to ${targetWidth}px = ${formatRatio((targetWidth * height) / width)}px`);
                  }
                }}
                className="w-full rounded-2xl border border-[var(--panel-border)] bg-[#050b12] px-4 py-3 font-mono text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]"
              />
            </label>
          </div>

          <div className="mt-5 rounded-2xl border border-[var(--panel-border)] bg-[#07131d] p-4">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.26em] text-[var(--muted)]">Output</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[var(--accent)]">
              {aspectHeight ? `${formatRatio(aspectHeight)}px` : '0px'}
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {digital.ratioWidth || 0}×{digital.ratioHeight || 0} scales proportionally to {digital.newWidth || 0}px wide.
            </p>
          </div>
        </article>

        <article className="rounded-[1.75rem] border border-[var(--panel-border)] bg-black/30 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-md transition-realm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-[var(--accent)]">03</p>
              <h3 className="mt-2 text-lg font-semibold">Color Converter</h3>
            </div>
            <span className="rounded-full border border-[var(--panel-border)] bg-white/5 px-3 py-1 font-mono text-[0.68rem] text-[var(--muted)]">
              hex / rgb / hsl
            </span>
          </div>

          <div className="mt-5 space-y-4">
            <label className="space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-[var(--muted)]">HEX</span>
              <input
                type="text"
                value={digital.hex}
                onChange={(event) => {
                  triggerClack();
                  const nextHex = event.target.value;
                  updateDigital({ hex: nextHex });
                  const rgb = hexToRgb(nextHex);

                  if (rgb) {
                    const hsl = rgbToHsl(rgb.red, rgb.green, rgb.blue);
                    logHistory('Color Converter', `${normalizeHex(nextHex)} → rgb(${rgb.red}, ${rgb.green}, ${rgb.blue}) / hsl(${Math.round(hsl.hue)}, ${Math.round(hsl.saturation * 100)}%, ${Math.round(hsl.lightness * 100)}%)`);
                  }
                }}
                placeholder="#57F5FF"
                className="w-full rounded-2xl border border-[var(--panel-border)] bg-[#050b12] px-4 py-3 font-mono text-sm uppercase tracking-[0.12em] text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]"
              />
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--panel-border)] bg-[#07131d] p-4">
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.26em] text-[var(--muted)]">RGB</p>
                <p className="mt-2 font-mono text-lg text-[var(--accent)]">
                  {color ? `rgb(${color.rgb.red}, ${color.rgb.green}, ${color.rgb.blue})` : 'Invalid HEX'}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--panel-border)] bg-[#07131d] p-4">
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.26em] text-[var(--muted)]">HSL</p>
                <p className="mt-2 font-mono text-lg text-[var(--accent)]">
                  {color
                    ? `hsl(${color.hsl.hue}, ${color.hsl.saturation}%, ${color.hsl.lightness}%)`
                    : 'Invalid HEX'}
                </p>
              </div>
            </div>
          </div>
        </article>

        <article className="rounded-[1.75rem] border border-[var(--panel-border)] bg-black/30 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-md transition-realm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-[var(--accent)]">04</p>
              <h3 className="mt-2 text-lg font-semibold">Base Converter</h3>
            </div>
            <span className="rounded-full border border-[var(--panel-border)] bg-white/5 px-3 py-1 font-mono text-[0.68rem] text-[var(--muted)]">
              binary / decimal
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-[var(--muted)]">Binary</span>
              <input
                type="text"
                inputMode="numeric"
                value={digital.binary}
                onChange={handleBinaryChange}
                placeholder="101010"
                className="w-full rounded-2xl border border-[var(--panel-border)] bg-[#050b12] px-4 py-3 font-mono text-sm tracking-[0.18em] text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]"
              />
            </label>
            <label className="space-y-2">
              <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-[var(--muted)]">Decimal</span>
              <input
                type="text"
                inputMode="numeric"
                value={digital.decimal}
                onChange={handleDecimalChange}
                placeholder="42"
                className="w-full rounded-2xl border border-[var(--panel-border)] bg-[#050b12] px-4 py-3 font-mono text-sm text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]"
              />
            </label>
          </div>

          <div className="mt-5 rounded-2xl border border-[var(--panel-border)] bg-[#07131d] p-4">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.26em] text-[var(--muted)]">Output</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[var(--muted)]">Binary to decimal</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-[var(--accent)]">
                  {decimalFromBinary === null ? 'Invalid binary' : decimalFromBinary}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[var(--muted)]">Decimal to binary</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-[var(--accent)]">
                  {binaryFromDecimal === null ? 'Invalid decimal' : binaryFromDecimal}
                </p>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}