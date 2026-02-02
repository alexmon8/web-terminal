import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { Session, TerminalTheme, ConnectionConfig } from '../types';
import { themes } from '../themes';

interface AppContextType {
  sessions: Session[];
  activeSessionId: string | null;
  currentTheme: TerminalTheme;
  isConnected: boolean;
  addSession: (config: ConnectionConfig) => string;
  removeSession: (sessionId: string) => void;
  setActiveSession: (sessionId: string | null) => void;
  updateSessionStatus: (sessionId: string, connected: boolean) => void;
  setTheme: (theme: TerminalTheme) => void;
  setWebSocketConnected: (connected: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY_THEME = 'web-terminal-theme';

export function AppProvider({ children }: { children: ReactNode }) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<TerminalTheme>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    if (saved) {
      const found = themes.find(t => t.name === saved);
      if (found) return found;
    }
    return themes[0];
  });

  const addSession = useCallback((config: ConnectionConfig): string => {
    const sessionId = crypto.randomUUID();
    const session: Session = {
      id: sessionId,
      name: config.name || `${config.username}@${config.host}`,
      connected: false,
      config,
    };
    setSessions(prev => [...prev, session]);
    setActiveSessionId(sessionId);
    return sessionId;
  }, []);

  const removeSession = useCallback((sessionId: string) => {
    setSessions(prev => {
      const remaining = prev.filter(s => s.id !== sessionId);
      if (activeSessionId === sessionId && remaining.length > 0) {
        setActiveSessionId(remaining[remaining.length - 1].id);
      } else if (remaining.length === 0) {
        setActiveSessionId(null);
      }
      return remaining;
    });
  }, [activeSessionId]);

  const updateSessionStatus = useCallback((sessionId: string, connected: boolean) => {
    setSessions(prev => prev.map(s =>
      s.id === sessionId ? { ...s, connected } : s
    ));
  }, []);

  const setTheme = useCallback((theme: TerminalTheme) => {
    setCurrentTheme(theme);
    localStorage.setItem(STORAGE_KEY_THEME, theme.name);
  }, []);

  const setWebSocketConnected = useCallback((connected: boolean) => {
    setIsConnected(connected);
  }, []);

  return (
    <AppContext.Provider
      value={{
        sessions,
        activeSessionId,
        currentTheme,
        isConnected,
        addSession,
        removeSession,
        setActiveSession: setActiveSessionId,
        updateSessionStatus,
        setTheme,
        setWebSocketConnected,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
