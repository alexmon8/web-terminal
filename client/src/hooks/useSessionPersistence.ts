import { useEffect, useCallback } from 'react';

const STORAGE_KEY = 'web-terminal-active-sessions';

interface SessionData {
  sessionId: string;
  name: string;
  host: string;
  username: string;
}

export function useSessionPersistence() {
  const saveSession = useCallback((sessionData: SessionData) => {
    const existing = getSavedSessions();
    const updated = [...existing.filter(s => s.sessionId !== sessionData.sessionId), sessionData];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const removeSession = useCallback((sessionId: string) => {
    const existing = getSavedSessions();
    const updated = existing.filter(s => s.sessionId !== sessionId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const getSavedSessions = useCallback((): SessionData[] => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved sessions:', e);
      }
    }
    return [];
  }, []);

  const clearAllSessions = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    saveSession,
    removeSession,
    getSavedSessions,
    clearAllSessions,
  };
}

export function useSessionRestore(
  onRestore: (sessions: SessionData[]) => void
) {
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const sessions: SessionData[] = JSON.parse(saved);
        if (sessions.length > 0) {
          onRestore(sessions);
        }
      } catch (e) {
        console.error('Failed to restore sessions:', e);
      }
    }
  }, [onRestore]);
}
