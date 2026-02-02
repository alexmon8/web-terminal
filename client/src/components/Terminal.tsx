import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import 'xterm/css/xterm.css';
import type { TerminalTheme } from '../types';

export interface TerminalHandle {
  write: (data: string) => void;
  focus: () => void;
  clear: () => void;
  getSize: () => { cols: number; rows: number };
  fit: () => void;
}

interface TerminalProps {
  onData: (data: string) => void;
  onResize: (cols: number, rows: number) => void;
  theme?: TerminalTheme;
  isActive: boolean;
}

const Terminal = forwardRef<TerminalHandle, TerminalProps>(
  ({ onData, onResize, theme, isActive }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const terminalRef = useRef<XTerm | null>(null);
    const fitAddonRef = useRef<FitAddon | null>(null);

    useImperativeHandle(ref, () => ({
      write: (data: string) => {
        terminalRef.current?.write(data);
      },
      focus: () => {
        terminalRef.current?.focus();
      },
      clear: () => {
        terminalRef.current?.clear();
      },
      getSize: () => ({
        cols: terminalRef.current?.cols ?? 80,
        rows: terminalRef.current?.rows ?? 24,
      }),
      fit: () => {
        fitAddonRef.current?.fit();
      },
    }));

    useEffect(() => {
      if (!containerRef.current) return;

      const terminal = new XTerm({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: 'Menlo, Monaco, "Courier New", monospace',
        theme: theme ? {
          background: theme.background,
          foreground: theme.foreground,
          cursor: theme.cursor,
          cursorAccent: theme.cursorAccent,
          selectionBackground: theme.selection,
          black: theme.black,
          red: theme.red,
          green: theme.green,
          yellow: theme.yellow,
          blue: theme.blue,
          magenta: theme.magenta,
          cyan: theme.cyan,
          white: theme.white,
          brightBlack: theme.brightBlack,
          brightRed: theme.brightRed,
          brightGreen: theme.brightGreen,
          brightYellow: theme.brightYellow,
          brightBlue: theme.brightBlue,
          brightMagenta: theme.brightMagenta,
          brightCyan: theme.brightCyan,
          brightWhite: theme.brightWhite,
        } : undefined,
      });

      const fitAddon = new FitAddon();
      const webLinksAddon = new WebLinksAddon();

      terminal.loadAddon(fitAddon);
      terminal.loadAddon(webLinksAddon);

      terminal.open(containerRef.current);
      fitAddon.fit();

      terminalRef.current = terminal;
      fitAddonRef.current = fitAddon;

      terminal.onData((data) => {
        onData(data);
      });

      terminal.onResize(({ cols, rows }) => {
        onResize(cols, rows);
      });

      const handleResize = () => {
        fitAddon.fit();
      };

      window.addEventListener('resize', handleResize);

      // Initial resize notification
      onResize(terminal.cols, terminal.rows);

      return () => {
        window.removeEventListener('resize', handleResize);
        terminal.dispose();
      };
    }, []);

    // Update theme when it changes
    useEffect(() => {
      if (terminalRef.current && theme) {
        terminalRef.current.options.theme = {
          background: theme.background,
          foreground: theme.foreground,
          cursor: theme.cursor,
          cursorAccent: theme.cursorAccent,
          selectionBackground: theme.selection,
          black: theme.black,
          red: theme.red,
          green: theme.green,
          yellow: theme.yellow,
          blue: theme.blue,
          magenta: theme.magenta,
          cyan: theme.cyan,
          white: theme.white,
          brightBlack: theme.brightBlack,
          brightRed: theme.brightRed,
          brightGreen: theme.brightGreen,
          brightYellow: theme.brightYellow,
          brightBlue: theme.brightBlue,
          brightMagenta: theme.brightMagenta,
          brightCyan: theme.brightCyan,
          brightWhite: theme.brightWhite,
        };
      }
    }, [theme]);

    // Focus when becoming active
    useEffect(() => {
      if (isActive) {
        setTimeout(() => {
          terminalRef.current?.focus();
          fitAddonRef.current?.fit();
        }, 0);
      }
    }, [isActive]);

    return (
      <div
        ref={containerRef}
        className="h-full w-full"
        style={{ display: isActive ? 'block' : 'none' }}
      />
    );
  }
);

Terminal.displayName = 'Terminal';

export default Terminal;
