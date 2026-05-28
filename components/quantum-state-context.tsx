"use client";

import { Dispatch, ReactNode, SetStateAction, createContext, useContext, useEffect, useState } from 'react';

export type RealmId = 'digital' | 'earth' | 'cosmic';

export type DigitalState = {
  baseFontSize: string;
  pixels: string;
  ratioWidth: string;
  ratioHeight: string;
  newWidth: string;
  hex: string;
  binary: string;
  decimal: string;
};

export type EarthState = {
  milesDriven: string;
  vehicleType: 'Gas' | 'Electric' | 'Public Transit';
  dietType: 'Meat-heavy' | 'Omnivore' | 'Vegetarian' | 'Vegan';
  monthlyElectricity: string;
};

export type CosmicState = {
  earthAge: string;
  travelYears: string;
};

export type HistoryEntry = {
  id: string;
  realm: RealmId;
  description: string;
  result: string;
  timestamp: number;
};

export type QuantumState = {
  realm: RealmId;
  audioEnabled: boolean;
  digital: DigitalState;
  earth: EarthState;
  cosmic: CosmicState;
  history: HistoryEntry[];
};

type QuantumContextValue = {
  state: QuantumState;
  setState: Dispatch<SetStateAction<QuantumState>>;
  addToHistory: (realm: RealmId, description: string, result: string) => void;
  clearHistory: () => void;
};

const STORAGE_KEY = 'the-quantum-interface-state-v1';

const defaultState: QuantumState = {
  realm: 'digital',
  audioEnabled: true,
  digital: {
    baseFontSize: '16',
    pixels: '24',
    ratioWidth: '1920',
    ratioHeight: '1080',
    newWidth: '1280',
    hex: '#57F5FF',
    binary: '101010',
    decimal: '42'
  },
  earth: {
    milesDriven: '24',
    vehicleType: 'Gas',
    dietType: 'Omnivore',
    monthlyElectricity: '320'
  },
  cosmic: {
    earthAge: '32',
    travelYears: '5'
  },
  history: []
};

declare global {
  interface Window {
    __QI_STATE__?: QuantumState;
  }
}

const QuantumContext = createContext<QuantumContextValue | null>(null);

function readInitialState() {
  if (typeof window === 'undefined') {
    return defaultState;
  }

  if (window.__QI_STATE__) {
    const initialState = window.__QI_STATE__;

    return {
      ...defaultState,
      ...initialState,
      digital: { ...defaultState.digital, ...initialState.digital },
      earth: { ...defaultState.earth, ...initialState.earth },
      cosmic: { ...defaultState.cosmic, ...initialState.cosmic },
      history: Array.isArray(initialState.history) ? initialState.history.slice(0, 100) : []
    };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaultState;
    }

    const parsed = JSON.parse(raw) as Partial<QuantumState>;
    return {
      ...defaultState,
      ...parsed,
      digital: { ...defaultState.digital, ...parsed.digital },
      earth: { ...defaultState.earth, ...parsed.earth },
      cosmic: { ...defaultState.cosmic, ...parsed.cosmic },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 100) : []
    };
  } catch {
    return defaultState;
  }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<QuantumState>(readInitialState);

  function addToHistory(realm: RealmId, description: string, result: string) {
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      realm,
      description,
      result,
      timestamp: Date.now()
    };

    setState((current) => ({
      ...current,
      history: [entry, ...current.history].slice(0, 100)
    }));
  }

  function clearHistory() {
    setState((current) => ({
      ...current,
      history: []
    }));
  }

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage failures and keep the in-memory state working.
    }
  }, [state]);

  return <QuantumContext.Provider value={{ state, setState, addToHistory, clearHistory }}>{children}</QuantumContext.Provider>;
}

export function useQuantumState() {
  const context = useContext(QuantumContext);

  if (!context) {
    throw new Error('useQuantumState must be used within AppStateProvider');
  }

  return context;
}
