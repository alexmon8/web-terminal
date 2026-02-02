import { useState, useCallback, useRef, useEffect } from 'react';
import Terminal, { TerminalHandle } from './components/Terminal';
import TabBar from './components/TabBar';
import ConnectionModal from './components/ConnectionModal';
import FileExplorer from './components/FileExplorer';
import ThemeSelector from './components/ThemeSelector';
import SavedConnections from './components/SavedConnections';
import { useWebSocket } from './hooks/useWebSocket';
import { themes } from './themes';
import type { Session, ServerMessage, ConnectionConfig, TerminalTheme, FileInfo } from './types';

const STORAGE_KEY_SESSIONS = 'web-terminal-sessions';
const STORAGE_KEY_THEME = 'web-terminal-theme';

function App() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  const [showFileExplorer, setShowFileExplorer] = useState(false);
  const [currentFiles, setCurrentFiles] = useState<FileInfo[]>([]);
  const [currentPath, setCurrentPath] = useState('/');
  const [currentTheme, setCurrentTheme] = useState<TerminalTheme>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    if (saved) {
      const found = themes.find(t => t.name === saved);
      if (found) return found;
    }
    return themes[0];
  });

  const terminalsRef = useRef<Map<string, TerminalHandle>>(new Map());

  const handleMessage = useCallback((message: ServerMessage) => {
    switch (message.type) {
      case 'connected':
        setSessions(prev => prev.map(s =>
          s.id === message.sessionId ? { ...s, connected: true } : s
        ));
        terminalsRef.current.get(message.sessionId)?.write(
          '\r\n\x1b[32mConnected to server\x1b[0m\r\n'
        );
        break;

      case 'data':
        if (message.payload.data) {
          terminalsRef.current.get(message.sessionId)?.write(message.payload.data);
        }
        break;

      case 'disconnected':
        setSessions(prev => prev.map(s =>
          s.id === message.sessionId ? { ...s, connected: false } : s
        ));
        terminalsRef.current.get(message.sessionId)?.write(
          '\r\n\x1b[31mDisconnected from server\x1b[0m\r\n'
        );
        break;

      case 'error':
        terminalsRef.current.get(message.sessionId)?.write(
          `\r\n\x1b[31mError: ${message.payload.error}\x1b[0m\r\n`
        );
        break;

      case 'sftp':
        if (message.payload.files) {
          setCurrentFiles(message.payload.files);
        }
        break;

      case 'session-restored':
        setSessions(prev => prev.map(s =>
          s.id === message.sessionId ? { ...s, connected: true } : s
        ));
        terminalsRef.current.get(message.sessionId)?.write(
          '\r\n\x1b[33mSession restored\x1b[0m\r\n'
        );
        break;
    }
  }, []);

  const { send, isConnected } = useWebSocket(handleMessage);

  // Restore sessions on mount
  useEffect(() => {
    const savedSessionIds = localStorage.getItem(STORAGE_KEY_SESSIONS);
    if (savedSessionIds) {
      try {
        const sessionIds: string[] = JSON.parse(savedSessionIds);
        sessionIds.forEach(sessionId => {
          send({
            type: 'reconnect',
            sessionId,
            payload: {},
          });
        });
      } catch (e) {
        console.error('Failed to restore sessions:', e);
      }
    }
  }, [send]);

  // Save session IDs when sessions change
  useEffect(() => {
    const connectedSessionIds = sessions.filter(s => s.connected).map(s => s.id);
    localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(connectedSessionIds));
  }, [sessions]);

  const handleConnect = useCallback((config: ConnectionConfig) => {
    const sessionId = crypto.randomUUID();
    const session: Session = {
      id: sessionId,
      name: config.name || `${config.username}@${config.host}`,
      connected: false,
      config,
    };

    setSessions(prev => [...prev, session]);
    setActiveSessionId(sessionId);
    setShowConnectionModal(false);

    send({
      type: 'connect',
      sessionId,
      payload: {
        host: config.host,
        port: config.port,
        username: config.username,
        password: config.password,
        privateKey: config.privateKey,
      },
    });
  }, [send]);

  const handleTerminalData = useCallback((sessionId: string, data: string) => {
    send({
      type: 'data',
      sessionId,
      payload: { data },
    });
  }, [send]);

  const handleTerminalResize = useCallback((sessionId: string, cols: number, rows: number) => {
    send({
      type: 'resize',
      sessionId,
      payload: { cols, rows },
    });
  }, [send]);

  const handleCloseSession = useCallback((sessionId: string) => {
    send({
      type: 'disconnect',
      sessionId,
      payload: {},
    });
    terminalsRef.current.delete(sessionId);
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      const remaining = sessions.filter(s => s.id !== sessionId);
      setActiveSessionId(remaining.length > 0 ? remaining[remaining.length - 1].id : null);
    }
  }, [send, activeSessionId, sessions]);

  const handleNewTab = useCallback(() => {
    setShowConnectionModal(true);
  }, []);

  const handleThemeChange = useCallback((theme: TerminalTheme) => {
    setCurrentTheme(theme);
    localStorage.setItem(STORAGE_KEY_THEME, theme.name);
  }, []);

  const handleOpenFileExplorer = useCallback(() => {
    if (activeSessionId) {
      setShowFileExplorer(true);
      send({
        type: 'sftp',
        sessionId: activeSessionId,
        payload: { action: 'list', path: currentPath },
      });
    }
  }, [activeSessionId, currentPath, send]);

  const handleNavigate = useCallback((path: string) => {
    if (activeSessionId) {
      setCurrentPath(path);
      send({
        type: 'sftp',
        sessionId: activeSessionId,
        payload: { action: 'list', path },
      });
    }
  }, [activeSessionId, send]);

  const handleDownload = useCallback((path: string) => {
    if (activeSessionId) {
      send({
        type: 'sftp',
        sessionId: activeSessionId,
        payload: { action: 'download', path },
      });
    }
  }, [activeSessionId, send]);

  const handleUpload = useCallback((path: string, content: string) => {
    if (activeSessionId) {
      send({
        type: 'sftp',
        sessionId: activeSessionId,
        payload: { action: 'upload', path, content },
      });
    }
  }, [activeSessionId, send]);

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center gap-4">
          <h1 className="text-white font-semibold">Web Terminal</h1>
          <span className={`text-xs px-2 py-1 rounded ${isConnected ? 'bg-green-600' : 'bg-red-600'} text-white`}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <SavedConnections onSelect={handleConnect} />
          <ThemeSelector
            themes={themes}
            currentTheme={currentTheme}
            onThemeChange={handleThemeChange}
          />
          {activeSessionId && (
            <button
              onClick={handleOpenFileExplorer}
              className="px-3 py-1 text-sm bg-gray-700 text-white rounded hover:bg-gray-600"
            >
              Files
            </button>
          )}
        </div>
      </div>

      {/* Tab Bar */}
      <TabBar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={setActiveSessionId}
        onCloseSession={handleCloseSession}
        onNewTab={handleNewTab}
      />

      {/* Terminal Area */}
      <div className="flex-1 relative" style={{ backgroundColor: currentTheme.background }}>
        {sessions.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <button
              onClick={handleNewTab}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              New Connection
            </button>
          </div>
        ) : (
          sessions.map(session => (
            <Terminal
              key={session.id}
              ref={(handle) => {
                if (handle) {
                  terminalsRef.current.set(session.id, handle);
                }
              }}
              onData={(data) => handleTerminalData(session.id, data)}
              onResize={(cols, rows) => handleTerminalResize(session.id, cols, rows)}
              theme={currentTheme}
              isActive={session.id === activeSessionId}
            />
          ))
        )}
      </div>

      {/* Connection Modal */}
      {showConnectionModal && (
        <ConnectionModal
          onConnect={handleConnect}
          onClose={() => setShowConnectionModal(false)}
        />
      )}

      {/* File Explorer */}
      {showFileExplorer && (
        <FileExplorer
          files={currentFiles}
          currentPath={currentPath}
          onNavigate={handleNavigate}
          onDownload={handleDownload}
          onUpload={handleUpload}
          onClose={() => setShowFileExplorer(false)}
        />
      )}
    </div>
  );
}

export default App;
