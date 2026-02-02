import { useState, useRef, useEffect } from 'react';
import type { ConnectionConfig, SavedConnection } from '../types';

const STORAGE_KEY = 'web-terminal-saved-connections';

interface SavedConnectionsProps {
  onSelect: (config: ConnectionConfig) => void;
}

export default function SavedConnections({ onSelect }: SavedConnectionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [savedConnections, setSavedConnections] = useState<SavedConnection[]>([]);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [newConnection, setNewConnection] = useState({
    name: '',
    host: '',
    port: '22',
    username: '',
    usePrivateKey: false,
  });
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setSavedConnections(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load saved connections:', e);
      }
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowSaveForm(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const saveConnections = (connections: SavedConnection[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(connections));
    setSavedConnections(connections);
  };

  const handleSave = () => {
    if (!newConnection.name.trim() || !newConnection.host.trim() || !newConnection.username.trim()) {
      return;
    }

    const connection: SavedConnection = {
      id: crypto.randomUUID(),
      name: newConnection.name.trim(),
      host: newConnection.host.trim(),
      port: parseInt(newConnection.port, 10) || 22,
      username: newConnection.username.trim(),
      usePrivateKey: newConnection.usePrivateKey,
    };

    saveConnections([...savedConnections, connection]);
    setNewConnection({ name: '', host: '', port: '22', username: '', usePrivateKey: false });
    setShowSaveForm(false);
  };

  const handleDelete = (id: string) => {
    saveConnections(savedConnections.filter((c) => c.id !== id));
  };

  const handleSelect = (connection: SavedConnection) => {
    // Prompt for password/key when connecting
    const password = connection.usePrivateKey
      ? undefined
      : prompt('Enter password:');

    const privateKey = connection.usePrivateKey
      ? prompt('Paste your private key:')
      : undefined;

    if (!connection.usePrivateKey && !password) return;
    if (connection.usePrivateKey && !privateKey) return;

    onSelect({
      host: connection.host,
      port: connection.port,
      username: connection.username,
      password: password || undefined,
      privateKey: privateKey || undefined,
      name: connection.name,
    });

    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-700 text-white rounded hover:bg-gray-600"
      >
        Saved Connections
        <span className="text-xs">▼</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50">
          <div className="p-3 border-b border-gray-700 flex justify-between items-center">
            <span className="text-white font-medium">Saved Connections</span>
            <button
              onClick={() => setShowSaveForm(!showSaveForm)}
              className="text-sm text-blue-400 hover:text-blue-300"
            >
              {showSaveForm ? 'Cancel' : '+ Add'}
            </button>
          </div>

          {showSaveForm && (
            <div className="p-3 border-b border-gray-700 space-y-2">
              <input
                type="text"
                placeholder="Connection name"
                value={newConnection.name}
                onChange={(e) => setNewConnection({ ...newConnection, name: e.target.value })}
                className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Host"
                  value={newConnection.host}
                  onChange={(e) => setNewConnection({ ...newConnection, host: e.target.value })}
                  className="flex-1 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                />
                <input
                  type="text"
                  placeholder="Port"
                  value={newConnection.port}
                  onChange={(e) => setNewConnection({ ...newConnection, port: e.target.value })}
                  className="w-16 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Username"
                value={newConnection.username}
                onChange={(e) => setNewConnection({ ...newConnection, username: e.target.value })}
                className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
              />
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={newConnection.usePrivateKey}
                  onChange={(e) => setNewConnection({ ...newConnection, usePrivateKey: e.target.checked })}
                />
                Use SSH key
              </label>
              <button
                onClick={handleSave}
                className="w-full px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
              >
                Save Connection
              </button>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto">
            {savedConnections.length === 0 ? (
              <div className="p-4 text-center text-gray-400 text-sm">
                No saved connections
              </div>
            ) : (
              savedConnections.map((connection) => (
                <div
                  key={connection.id}
                  className="flex items-center justify-between p-3 hover:bg-gray-700 transition"
                >
                  <button
                    onClick={() => handleSelect(connection)}
                    className="flex-1 text-left"
                  >
                    <div className="text-white text-sm">{connection.name}</div>
                    <div className="text-gray-400 text-xs">
                      {connection.username}@{connection.host}:{connection.port}
                      {connection.usePrivateKey && ' (key)'}
                    </div>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(connection.id);
                    }}
                    className="text-gray-500 hover:text-red-500 p-1"
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
