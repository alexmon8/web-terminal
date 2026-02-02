import type { Session } from '../types';

interface TabBarProps {
  sessions: Session[];
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onCloseSession: (sessionId: string) => void;
  onNewTab: () => void;
}

export default function TabBar({
  sessions,
  activeSessionId,
  onSelectSession,
  onCloseSession,
  onNewTab,
}: TabBarProps) {
  return (
    <div className="flex items-center bg-gray-800 border-b border-gray-700 px-2 overflow-x-auto">
      {sessions.map((session) => (
        <div
          key={session.id}
          className={`group flex items-center gap-2 px-4 py-2 cursor-pointer border-b-2 transition ${
            session.id === activeSessionId
              ? 'border-blue-500 bg-gray-700'
              : 'border-transparent hover:bg-gray-700'
          }`}
          onClick={() => onSelectSession(session.id)}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              session.connected ? 'bg-green-500' : 'bg-red-500'
            }`}
          />
          <span className="text-sm text-white truncate max-w-[150px]">
            {session.name}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onCloseSession(session.id);
            }}
            className="text-gray-500 hover:text-white opacity-0 group-hover:opacity-100 transition"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        onClick={onNewTab}
        className="flex items-center justify-center w-8 h-8 text-gray-400 hover:text-white hover:bg-gray-700 rounded mx-2 transition"
        title="New Tab"
      >
        +
      </button>
    </div>
  );
}
