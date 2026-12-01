import React, { createContext, useContext } from 'react';
import { ChurchUserSession } from '../lib/security';
import { ChurchMobileBundle } from '../lib/churchApi';

interface SessionCtx {
  session: ChurchUserSession | null;
  setSession: (s: ChurchUserSession | null) => void;
  bundle: ChurchMobileBundle | null;
  offline: boolean;
  refreshBundle: () => Promise<void>;
}

export const SessionContext = createContext<SessionCtx>({
  session: null,
  setSession: () => {},
  bundle: null,
  offline: false,
  refreshBundle: async () => {},
});

export const useChurchSession = () => useContext(SessionContext);
