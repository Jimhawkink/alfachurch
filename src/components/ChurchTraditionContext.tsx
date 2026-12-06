'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  ChurchTradition,
  ScopedTradition,
  TRADITION_META,
  TraditionPreset,
} from '@/lib/tradition';
import {
  getActiveTradition,
  setActiveTradition,
  TRADITION_CHANGE_EVENT,
} from '@/lib/client-api';

interface ChurchTraditionContextValue {
  tradition: ChurchTradition;
  scopedTradition: ScopedTradition;
  meta: TraditionPreset;
  switchVersion: number;
  setTradition: (next: ChurchTradition) => void;
}

const ChurchTraditionContext = createContext<ChurchTraditionContextValue>({
  tradition: 'sabbath',
  scopedTradition: 'sabbath',
  meta: TRADITION_META.sabbath,
  switchVersion: 0,
  setTradition: () => {},
});

export function ChurchTraditionProvider({ children }: { children: React.ReactNode }) {
  const [tradition, setTraditionState] = useState<ChurchTradition>('sabbath');
  const [switchVersion, setSwitchVersion] = useState(0);

  useEffect(() => {
    setTraditionState(getActiveTradition());

    const onExternal = (e: Event) => {
      const detail = (e as CustomEvent<ChurchTradition>).detail;
      if (detail) {
        setTraditionState(detail);
        setSwitchVersion((v) => v + 1);
      }
    };
    window.addEventListener(TRADITION_CHANGE_EVENT, onExternal);
    return () => window.removeEventListener(TRADITION_CHANGE_EVENT, onExternal);
  }, []);

  const setTradition = useCallback((next: ChurchTradition) => {
    const saved = setActiveTradition(next);
    setTraditionState(saved);
    setSwitchVersion((v) => v + 1);
  }, []);

  const scopedTradition: ScopedTradition = tradition === 'sunday' ? 'sunday' : 'sabbath';
  const meta = TRADITION_META[tradition] || TRADITION_META.sabbath;

  return (
    <ChurchTraditionContext.Provider value={{ tradition, scopedTradition, meta, switchVersion, setTradition }}>
      {children}
    </ChurchTraditionContext.Provider>
  );
}

export function useChurchTradition() {
  return useContext(ChurchTraditionContext);
}
