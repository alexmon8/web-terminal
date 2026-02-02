import { useState, useRef, useEffect } from 'react';
import type { TerminalTheme } from '../types';

interface ThemeSelectorProps {
  themes: TerminalTheme[];
  currentTheme: TerminalTheme;
  onThemeChange: (theme: TerminalTheme) => void;
}

export default function ThemeSelector({
  themes,
  currentTheme,
  onThemeChange,
}: ThemeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-700 text-white rounded hover:bg-gray-600"
      >
        <span
          className="w-4 h-4 rounded"
          style={{ backgroundColor: currentTheme.background }}
        />
        {currentTheme.name}
        <span className="text-xs">▼</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50 max-h-80 overflow-y-auto">
          {themes.map((theme) => (
            <button
              key={theme.name}
              onClick={() => {
                onThemeChange(theme);
                setIsOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-700 transition ${
                theme.name === currentTheme.name ? 'bg-gray-700' : ''
              }`}
            >
              <div
                className="w-8 h-8 rounded flex items-center justify-center text-xs"
                style={{
                  backgroundColor: theme.background,
                  color: theme.foreground,
                  border: `1px solid ${theme.foreground}40`,
                }}
              >
                Aa
              </div>
              <div className="flex-1 text-left">
                <div className="text-white text-sm">{theme.name}</div>
                <div className="flex gap-1 mt-1">
                  {[theme.red, theme.green, theme.yellow, theme.blue, theme.magenta, theme.cyan].map(
                    (color, i) => (
                      <span
                        key={i}
                        className="w-3 h-3 rounded-sm"
                        style={{ backgroundColor: color }}
                      />
                    )
                  )}
                </div>
              </div>
              {theme.name === currentTheme.name && (
                <span className="text-green-500">✓</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
