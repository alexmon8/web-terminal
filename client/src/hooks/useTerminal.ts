import { useRef, useCallback } from 'react';
import type { TerminalHandle } from '../components/Terminal';

export function useTerminal() {
  const terminalsRef = useRef<Map<string, TerminalHandle>>(new Map());

  const registerTerminal = useCallback((sessionId: string, handle: TerminalHandle) => {
    terminalsRef.current.set(sessionId, handle);
  }, []);

  const unregisterTerminal = useCallback((sessionId: string) => {
    terminalsRef.current.delete(sessionId);
  }, []);

  const getTerminal = useCallback((sessionId: string): TerminalHandle | undefined => {
    return terminalsRef.current.get(sessionId);
  }, []);

  const writeToTerminal = useCallback((sessionId: string, data: string) => {
    const terminal = terminalsRef.current.get(sessionId);
    if (terminal) {
      terminal.write(data);
    }
  }, []);

  const focusTerminal = useCallback((sessionId: string) => {
    const terminal = terminalsRef.current.get(sessionId);
    if (terminal) {
      terminal.focus();
    }
  }, []);

  const clearTerminal = useCallback((sessionId: string) => {
    const terminal = terminalsRef.current.get(sessionId);
    if (terminal) {
      terminal.clear();
    }
  }, []);

  const getTerminalSize = useCallback((sessionId: string): { cols: number; rows: number } | undefined => {
    const terminal = terminalsRef.current.get(sessionId);
    if (terminal) {
      return terminal.getSize();
    }
    return undefined;
  }, []);

  const fitTerminal = useCallback((sessionId: string) => {
    const terminal = terminalsRef.current.get(sessionId);
    if (terminal) {
      terminal.fit();
    }
  }, []);

  return {
    registerTerminal,
    unregisterTerminal,
    getTerminal,
    writeToTerminal,
    focusTerminal,
    clearTerminal,
    getTerminalSize,
    fitTerminal,
  };
}
