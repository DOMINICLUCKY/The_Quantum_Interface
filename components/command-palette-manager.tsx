"use client";

import { useEffect, useMemo, useState } from 'react';
import { Command } from 'cmdk';

type RealmId = 'digital' | 'earth' | 'cosmic';

type CommandPaletteManagerProps = {
  realm: RealmId;
  setRealm: (realm: RealmId) => void;
};

type PaletteItem = {
  value: string;
  label: string;
  description: string;
  realm: RealmId;
  action: () => void;
};

const toolsByRealm: Record<RealmId, Array<{ value: string; label: string; description: string }>> = {
  digital: [
    { value: 'rem', label: 'REM Converter', description: 'Jump to the pixel and REM calculator.' },
    { value: 'aspect ratio', label: 'Aspect Ratio', description: 'Open the responsive aspect ratio tool.' },
    { value: 'color', label: 'Color Converter', description: 'Focus the HEX, RGB, and HSL converter.' },
    { value: 'binary', label: 'Binary Converter', description: 'Open the binary and decimal base converter.' }
  ],
  earth: [
    { value: 'commute', label: 'Commute Footprint', description: 'Open the commute inputs for carbon tracking.' },
    { value: 'diet', label: 'Diet Footprint', description: 'Open the diet selector in Earth Realm.' },
    { value: 'electricity', label: 'Electricity Usage', description: 'Jump to the monthly electricity input.' }
  ],
  cosmic: [
    { value: 'time travel', label: 'Time Travel', description: 'Jump to the relativity and time dilation calculator.' },
    { value: 'planetary age', label: 'Planetary Age', description: 'Open the age-on-planets calculator.' }
  ]
};

export function CommandPaletteManager({ realm, setRealm }: CommandPaletteManagerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isShortcut = (event.metaKey || event.ctrlKey) && key === 'k';

      if (isShortcut) {
        event.preventDefault();
        setOpen((current) => !current);
      }

      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) {
      setSearch('');
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const realmItems: PaletteItem[] = [
      {
        value: 'digital realm',
        label: 'Digital Realm',
        description: 'Switch to the developer toolkit.',
        realm: 'digital',
        action: () => setRealm('digital')
      },
      {
        value: 'earth realm',
        label: 'Earth Realm',
        description: 'Switch to the carbon footprint calculator.',
        realm: 'earth',
        action: () => setRealm('earth')
      },
      {
        value: 'cosmic realm',
        label: 'Cosmic Realm',
        description: 'Switch to the relativity and time travel tools.',
        realm: 'cosmic',
        action: () => setRealm('cosmic')
      }
    ];

    const toolItems = Object.entries(toolsByRealm).flatMap(([toolRealm, tools]) =>
      tools.map((tool) => ({
        value: tool.value,
        label: tool.label,
        description: tool.description,
        realm: toolRealm as RealmId,
        action: () => setRealm(toolRealm as RealmId)
      }))
    );

    return [...realmItems, ...toolItems];
  }, [setRealm]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 left-4 z-40 rounded-full border border-[var(--panel-border)] bg-[var(--panel)] px-4 py-2 font-mono text-[0.68rem] uppercase tracking-[0.3em] text-[var(--foreground)] shadow-glow backdrop-blur-xl transition hover:border-[var(--accent)] sm:bottom-6 sm:left-6"
      >
        Cmd K
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-md">
          <div className="w-full max-w-2xl rounded-[1.8rem] border border-white/10 bg-[rgba(6,10,20,0.88)] shadow-[0_30px_120px_rgba(0,0,0,0.55)] backdrop-blur-2xl">
            <Command className="overflow-hidden rounded-[1.8rem]">
              <div className="border-b border-white/10 px-4 py-4 sm:px-5">
                <Command.Input
                  value={search}
                  onValueChange={setSearch}
                  placeholder="Search realms, tools, or jump commands..."
                  className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/35"
                />
              </div>

              <Command.List className="max-h-[420px] overflow-auto p-2 sm:p-3">
                <Command.Empty className="px-4 py-10 text-center text-sm text-white/50">
                  No matching realm or tool found.
                </Command.Empty>

                <Command.Group heading="Realms" className="px-2 py-2 text-[0.65rem] uppercase tracking-[0.35em] text-white/45">
                  {items.slice(0, 3).map((item) => (
                    <Command.Item
                      key={item.value}
                      value={item.value}
                      onSelect={() => {
                        item.action();
                        setOpen(false);
                      }}
                      className="cursor-pointer rounded-2xl px-4 py-3 text-sm text-white outline-none data-[selected=true]:bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] data-[selected=true]:text-white data-[selected=true]:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium">{item.label}</p>
                          <p className="mt-1 text-xs text-white/50">{item.description}</p>
                        </div>
                        <span className="font-mono text-[0.65rem] uppercase tracking-[0.28em] text-[var(--accent)]">{item.realm}</span>
                      </div>
                    </Command.Item>
                  ))}
                </Command.Group>

                <Command.Group
                  heading="Tools in current realm"
                  className="px-2 py-2 text-[0.65rem] uppercase tracking-[0.35em] text-white/45"
                >
                  {items.slice(3).map((item) => (
                    <Command.Item
                      key={item.value}
                      value={item.value}
                      onSelect={() => {
                        item.action();
                        setOpen(false);
                      }}
                      className="cursor-pointer rounded-2xl px-4 py-3 text-sm text-white outline-none data-[selected=true]:bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] data-[selected=true]:text-white data-[selected=true]:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium">{item.label}</p>
                        <span className="font-mono text-[0.65rem] uppercase tracking-[0.28em] text-[var(--accent)]">{item.realm}</span>
                      </div>
                      <p className="mt-1 text-xs text-white/50">{item.description}</p>
                    </Command.Item>
                  ))}
                </Command.Group>
              </Command.List>
            </Command>
          </div>
        </div>
      ) : null}
    </>
  );
}