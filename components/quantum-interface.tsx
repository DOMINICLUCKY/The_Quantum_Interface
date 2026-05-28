"use client";

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DigitalRealm } from '@/components/digital-realm';
import { CommandPaletteManager } from '@/components/command-palette-manager';
import { EarthRealm } from '@/components/earth-realm';
import { CosmicRealm } from '@/components/cosmic-realm';
import { useQuantumState } from '@/components/quantum-state-context';

const realms = [
  {
    id: 'digital',
    label: 'Digital Realm',
    subtitle: 'Developer Toolkit',
    tone: 'Neon terminals, monospace focus, fast calculations.'
  },
  {
    id: 'earth',
    label: 'Earth Realm',
    subtitle: 'Carbon Footprint',
    tone: 'Calm, grounded, and impact-aware.'
  },
  {
    id: 'cosmic',
    label: 'Cosmic Realm',
    subtitle: 'Relativity',
    tone: 'Space-borne, starfield-driven, and physics playful.'
  }
] as const;

type RealmId = (typeof realms)[number]['id'];

const realmCopy: Record<RealmId, { eyebrow: string; title: string; body: string }> = {
  digital: {
    eyebrow: 'Developer Toolkit',
    title: 'Build in the terminal glow.',
    body:
      'This shell will later host pixel-to-rem conversion, aspect ratio math, HEX and RGB translations, plus binary utilities.'
  },
  earth: {
    eyebrow: 'Carbon Footprint',
    title: 'Measure impact with a softer edge.',
    body:
      'This shell will later compare commute, diet, and electricity inputs against a global average using a gamified readout.'
  },
  cosmic: {
    eyebrow: 'Relativity Lab',
    title: 'Time bends here.',
    body:
      'This shell will later calculate planetary age differences and time dilation at near-light speed.'
  }
};

type HistoryFilter = 'all' | RealmId;

const historyFilters: Array<{ id: HistoryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'digital', label: 'Digital' },
  { id: 'earth', label: 'Earth' },
  { id: 'cosmic', label: 'Cosmic' }
];

function formatHistoryTime(timestamp: number) {
  const deltaMs = Date.now() - timestamp;
  const minutes = Math.floor(deltaMs / 60000);
  const hours = Math.floor(deltaMs / 3600000);
  const days = Math.floor(deltaMs / 86400000);

  if (minutes < 1) {
    return 'Just now';
  }

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  if (hours < 24) {
    return `${hours}h ago`;
  }

  if (days < 7) {
    return `${days}d ago`;
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(timestamp);
}

export function QuantumInterface() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const drawerRef = useRef<HTMLElement | null>(null);
  const lastFocusedElementRef = useRef<HTMLElement | null>(null);
  const { state, setState, clearHistory } = useQuantumState();
  const realm = state.realm;
  const audioEnabled = state.audioEnabled;
  const isEarthRealm = realm === 'earth';
  const filteredHistory = useMemo(() => {
    const history = state.history ?? [];

    if (historyFilter === 'all') {
      return history;
    }

    return history.filter((entry) => entry.realm === historyFilter);
  }, [historyFilter, state.history]);

  const recentHistory = filteredHistory.slice(0, 5);

  const setRealm = useMemo(
    () => (nextRealm: RealmId) => {
      setState((current) => ({ ...current, realm: nextRealm }));
    },
    [setState]
  );

  const setAudioEnabled = useMemo(
    () => (nextAudioEnabled: boolean) => {
      setState((current) => ({ ...current, audioEnabled: nextAudioEnabled }));
    },
    [setState]
  );

  useEffect(() => {
    document.documentElement.dataset.realm = realm;
  }, [realm]);

  useEffect(() => {
    setMenuOpen(false);
  }, [realm]);

  useEffect(() => {
    if (!isMobileViewport || !menuOpen) {
      document.body.style.overflow = '';
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) {
      lastFocusedElementRef.current = activeElement;
    }

    const focusableSelector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const focusFirstElement = () => {
      const drawer = drawerRef.current;
      if (!drawer) {
        return;
      }

      const focusableElements = Array.from(drawer.querySelectorAll<HTMLElement>(focusableSelector));
      const firstFocusable = focusableElements[0] ?? drawer;
      firstFocusable.focus();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') {
        return;
      }

      const drawer = drawerRef.current;
      if (!drawer) {
        return;
      }

      const focusableElements = Array.from(drawer.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) => !element.hasAttribute('disabled') && element.offsetParent !== null
      );

      if (focusableElements.length === 0) {
        event.preventDefault();
        drawer.focus();
        return;
      }

      const currentIndex = focusableElements.indexOf(document.activeElement as HTMLElement);
      const lastIndex = focusableElements.length - 1;

      if (event.shiftKey) {
        if (currentIndex <= 0) {
          event.preventDefault();
          focusableElements[lastIndex]?.focus();
        }
        return;
      }

      if (currentIndex === -1 || currentIndex >= lastIndex) {
        event.preventDefault();
        focusableElements[0]?.focus();
      }
    };

    focusFirstElement();
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      lastFocusedElementRef.current?.focus();
    };
  }, [isMobileViewport, menuOpen]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');

    const updateViewport = () => {
      setIsMobileViewport(mediaQuery.matches);
    };

    updateViewport();
    mediaQuery.addEventListener('change', updateViewport);

    return () => mediaQuery.removeEventListener('change', updateViewport);
  }, []);

  const current = realmCopy[realm];

  const activeRealm = realm === 'digital' ? <DigitalRealm /> : realm === 'earth' ? <EarthRealm /> : <CosmicRealm />;

  return (
    <main className="realm-shell relative min-h-screen px-4 py-4 text-[var(--foreground)] transition-all duration-500 sm:px-5 sm:py-6 lg:px-12" data-earth-theme={isEarthRealm ? 'true' : 'false'}>
      <CommandPaletteManager realm={realm} setRealm={setRealm} />
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-7xl gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-6 lg:items-stretch">
        <section
          className={`relative overflow-hidden rounded-[2rem] border p-4 shadow-glow backdrop-blur-xl transition-realm sm:p-6 lg:p-10 ${
            isEarthRealm
              ? 'border-emerald-800/30 bg-[#04100d]/90'
              : 'border-[var(--panel-border)] bg-[var(--panel)]'
          }`}
        >
          <div className="absolute inset-0 opacity-40">
            {realm === 'cosmic' ? <div className="starfield absolute inset-0 animate-pulse" /> : null}
          </div>

          <div className="relative z-10 flex h-full flex-col gap-8">
            <div className="flex items-center justify-between gap-4 lg:hidden">
              <div>
                <p className={`font-mono text-[0.65rem] uppercase tracking-[0.35em] ${isEarthRealm ? 'text-emerald-300/70' : 'text-[var(--muted)]'}`}>Navigation</p>
                <p className={`mt-2 text-sm font-medium ${isEarthRealm ? 'text-emerald-50' : 'text-[var(--foreground)]'}`}>{current.eyebrow}</p>
              </div>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-label="Toggle realm navigation"
                onClick={() => setMenuOpen((open) => !open)}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border transition ${
                  isEarthRealm
                    ? 'border-emerald-800/30 bg-black/30 text-emerald-50 hover:border-emerald-400/60'
                    : 'border-[var(--panel-border)] bg-black/10 text-[var(--foreground)] hover:border-[var(--accent)]'
                }`}
              >
                <span className="flex flex-col gap-1.5">
                  <span className={`h-0.5 w-5 rounded-full bg-current transition ${menuOpen ? 'translate-y-2 rotate-45' : ''}`} />
                  <span className={`h-0.5 w-5 rounded-full bg-current transition ${menuOpen ? 'opacity-0' : ''}`} />
                  <span className={`h-0.5 w-5 rounded-full bg-current transition ${menuOpen ? '-translate-y-2 -rotate-45' : ''}`} />
                </span>
              </button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={realm}
                initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -16, filter: 'blur(6px)' }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className="relative z-10"
              >
                {activeRealm}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        <aside
          ref={drawerRef}
          className={`fixed top-4 bottom-4 right-4 z-40 w-[min(84vw,20.5rem)] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[1.9rem] border p-4 shadow-glow backdrop-blur-xl transition-all duration-300 lg:static lg:z-auto lg:w-auto lg:max-w-none lg:translate-x-0 lg:rounded-[2rem] lg:p-5 ${
            isEarthRealm
              ? 'border-emerald-900/50 bg-black/50 text-emerald-50 lg:border lg:bg-black/40'
              : 'border-[var(--panel-border)] bg-[var(--panel)] text-[var(--foreground)] lg:border'
          }`}
          style={isMobileViewport ? { transform: menuOpen ? 'translateX(0)' : 'translateX(calc(100% + 1rem))', opacity: menuOpen ? 1 : 0, pointerEvents: menuOpen ? 'auto' : 'none' } : undefined}
          role={isMobileViewport ? 'dialog' : undefined}
          aria-modal={isMobileViewport ? 'true' : undefined}
          aria-hidden={!menuOpen}
          tabIndex={-1}
        >
          <div className="flex h-full flex-col justify-between gap-6 overflow-y-auto pr-1">
            <div className="space-y-4">
              <div className="flex items-center justify-between lg:block">
                <div className="flex items-center gap-3">
                  <p className={`font-mono text-xs uppercase tracking-[0.4em] ${isEarthRealm ? 'text-emerald-300/70' : 'text-[var(--muted)]'}`}>Navigation</p>
                  <button
                    type="button"
                    aria-label={audioEnabled ? 'Mute audio' : 'Enable audio'}
                    aria-pressed={!audioEnabled}
                    onClick={() => setAudioEnabled(!audioEnabled)}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border transition ${
                      isEarthRealm
                        ? 'border-emerald-800/30 bg-black/30 text-emerald-50 hover:border-emerald-400/60'
                        : 'border-[var(--panel-border)] bg-black/10 text-[var(--foreground)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {audioEnabled ? (
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                        <path d="M15 9a4 4 0 0 1 0 6" />
                        <path d="M17.5 6.5a7 7 0 0 1 0 11" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                        <path d="m16 9 5 6" />
                        <path d="m21 9-5 6" />
                      </svg>
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border text-sm lg:hidden ${
                    isEarthRealm
                      ? 'border-emerald-800/30 bg-black/30 text-emerald-50'
                      : 'border-[var(--panel-border)] bg-black/10 text-[var(--foreground)]'
                  }`}
                >
                  ×
                </button>
              </div>

              <div className="space-y-3">
                {realms.map((item) => {
                  const active = item.id === realm;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRealm(item.id)}
                      className={`w-full rounded-[1.4rem] border px-4 py-4 text-left transition duration-300 ${
                        active
                          ? isEarthRealm
                            ? 'border-emerald-400/60 bg-emerald-900/30 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                            : 'border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] shadow-[0_0_0_1px_rgba(255,255,255,0.04)]'
                          : isEarthRealm
                            ? 'border-transparent bg-black/20 hover:border-emerald-800/40 hover:bg-emerald-950/35'
                            : 'border-transparent bg-white/5 hover:border-[var(--panel-border)] hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className={`text-sm font-semibold ${isEarthRealm ? 'text-emerald-50' : 'text-[var(--foreground)]'}`}>{item.label}</p>
                          <p className={`font-mono text-[0.68rem] uppercase tracking-[0.28em] ${isEarthRealm ? 'text-emerald-300/70' : 'text-[var(--muted)]'}`}>
                            {item.subtitle}
                          </p>
                        </div>
                        <span
                          className={`h-2.5 w-2.5 rounded-full transition ${
                            active
                              ? isEarthRealm
                                ? 'bg-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.3)]'
                                : 'bg-[var(--accent)] shadow-[0_0_16px_var(--accent)]'
                              : isEarthRealm
                                ? 'bg-emerald-900/50'
                                : 'bg-white/25'
                          }`}
                        />
                      </div>
                      <p className={`mt-3 text-sm leading-6 ${isEarthRealm ? 'text-emerald-200/60' : 'text-[var(--muted)]'}`}>{item.tone}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`rounded-[1.6rem] p-4 ${isEarthRealm ? 'border border-emerald-900/50 bg-black/30' : 'border border-[var(--panel-border)] bg-black/10'}`}>
              <div className="flex items-center justify-between gap-3">
                <p className={`font-mono text-[0.68rem] uppercase tracking-[0.32em] ${isEarthRealm ? 'text-emerald-300/70' : 'text-[var(--muted)]'}`}>
                  History Log
                </p>
                <button
                  type="button"
                  onClick={clearHistory}
                  disabled={filteredHistory.length === 0}
                  className={`rounded-full border px-3 py-1 font-mono text-[0.65rem] uppercase tracking-[0.22em] transition ${
                    isEarthRealm
                      ? 'border-emerald-800/40 bg-black/20 text-emerald-100/70 hover:border-emerald-400/60 hover:text-emerald-50 disabled:border-emerald-900/30 disabled:text-emerald-900/40'
                      : 'border-[var(--panel-border)] bg-black/10 text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--foreground)] disabled:opacity-40'
                  }`}
                >
                  Clear
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {historyFilters.map((filter) => {
                  const active = filter.id === historyFilter;

                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => setHistoryFilter(filter.id)}
                      className={`rounded-full border px-3 py-1 font-mono text-[0.62rem] uppercase tracking-[0.2em] transition ${
                        active
                          ? isEarthRealm
                            ? 'border-emerald-400/60 bg-emerald-900/35 text-emerald-50'
                            : 'border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-[var(--foreground)]'
                          : isEarthRealm
                            ? 'border-emerald-900/40 bg-black/15 text-emerald-200/55 hover:border-emerald-700/50 hover:text-emerald-100'
                            : 'border-[var(--panel-border)] bg-black/10 text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--foreground)]'
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 space-y-2">
                {recentHistory.length > 0 ? (
                  recentHistory.map((entry) => (
                    <div
                      key={entry.id}
                      className={`rounded-[1rem] border px-3 py-3 ${
                        isEarthRealm ? 'border-emerald-900/40 bg-emerald-950/30' : 'border-[var(--panel-border)] bg-white/5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className={`truncate text-sm font-semibold ${isEarthRealm ? 'text-emerald-50' : 'text-[var(--foreground)]'}`}>
                            {entry.description}
                          </p>
                          <p className={`mt-1 text-xs leading-5 ${isEarthRealm ? 'text-emerald-200/60' : 'text-[var(--muted)]'}`}>
                            {entry.result}
                          </p>
                          <time
                            dateTime={new Date(entry.timestamp).toISOString()}
                            title={new Intl.DateTimeFormat(undefined, {
                              dateStyle: 'medium',
                              timeStyle: 'short'
                            }).format(entry.timestamp)}
                            className={`mt-2 block text-[0.62rem] uppercase tracking-[0.18em] ${isEarthRealm ? 'text-emerald-300/55' : 'text-[var(--muted)]'}`}
                          >
                            {formatHistoryTime(entry.timestamp)}
                          </time>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.2em] ${
                          isEarthRealm ? 'bg-emerald-900/30 text-emerald-300/70' : 'bg-white/10 text-[var(--muted)]'
                        }`}>
                          {entry.realm}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className={`rounded-[1rem] border border-dashed px-3 py-4 text-sm ${
                    isEarthRealm ? 'border-emerald-900/40 text-emerald-200/55' : 'border-[var(--panel-border)] text-[var(--muted)]'
                  }`}>
                    {historyFilter === 'all'
                      ? 'No calculations yet. Your latest actions will appear here.'
                      : 'No entries match this realm filter yet.'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </aside>

        {menuOpen ? (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          />
        ) : null}
      </div>
    </main>
  );
}