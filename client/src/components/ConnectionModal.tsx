import { useState, FormEvent } from 'react';
import type { ConnectionConfig } from '../types';

interface ConnectionModalProps {
  onConnect: (config: ConnectionConfig) => void;
  onClose: () => void;
  initialConfig?: Partial<ConnectionConfig>;
}

export default function ConnectionModal({ onConnect, onClose, initialConfig }: ConnectionModalProps) {
  const [host, setHost] = useState(initialConfig?.host || '');
  const [port, setPort] = useState(initialConfig?.port?.toString() || '22');
  const [username, setUsername] = useState(initialConfig?.username || '');
  const [password, setPassword] = useState(initialConfig?.password || '');
  const [privateKey, setPrivateKey] = useState(initialConfig?.privateKey || '');
  const [usePrivateKey, setUsePrivateKey] = useState(false);
  const [connectionName, setConnectionName] = useState(initialConfig?.name || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!host.trim()) {
      setError('Host is required');
      return;
    }
    if (!username.trim()) {
      setError('Username is required');
      return;
    }
    if (!usePrivateKey && !password.trim()) {
      setError('Password is required');
      return;
    }
    if (usePrivateKey && !privateKey.trim()) {
      setError('Private key is required');
      return;
    }

    onConnect({
      host: host.trim(),
      port: parseInt(port, 10) || 22,
      username: username.trim(),
      password: usePrivateKey ? undefined : password,
      privateKey: usePrivateKey ? privateKey : undefined,
      name: connectionName.trim() || undefined,
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPrivateKey(event.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-white">New SSH Connection</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-900 border border-red-700 rounded text-red-200 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Connection Name (optional)</label>
            <input
              type="text"
              value={connectionName}
              onChange={(e) => setConnectionName(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
              placeholder="My Server"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block text-sm text-gray-300 mb-1">Host</label>
              <input
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                placeholder="192.168.1.1"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">Port</label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                placeholder="22"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
              placeholder="root"
              required
            />
          </div>

          <div className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              id="usePrivateKey"
              checked={usePrivateKey}
              onChange={(e) => setUsePrivateKey(e.target.checked)}
              className="rounded border-gray-600"
            />
            <label htmlFor="usePrivateKey" className="text-sm text-gray-300">
              Use SSH Private Key
            </label>
          </div>

          {usePrivateKey ? (
            <div>
              <label className="block text-sm text-gray-300 mb-1">Private Key</label>
              <div className="space-y-2">
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:bg-gray-700 file:text-white hover:file:bg-gray-600"
                  accept=".pem,.key,.pub"
                />
                <textarea
                  value={privateKey}
                  onChange={(e) => setPrivateKey(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                  rows={4}
                  placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-sm text-gray-300 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                placeholder="••••••••"
              />
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
            >
              Connect
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
