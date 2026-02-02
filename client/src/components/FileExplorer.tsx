import { useState, useRef } from 'react';
import type { FileInfo } from '../types';

interface FileExplorerProps {
  files: FileInfo[];
  currentPath: string;
  onNavigate: (path: string) => void;
  onDownload: (path: string) => void;
  onUpload: (path: string, content: string) => void;
  onClose: () => void;
}

export default function FileExplorer({
  files,
  currentPath,
  onNavigate,
  onDownload,
  onUpload,
  onClose,
}: FileExplorerProps) {
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileClick = (file: FileInfo) => {
    if (file.isDirectory) {
      onNavigate(file.path);
      setSelectedFile(null);
    } else {
      setSelectedFile(file.path);
    }
  };

  const handleGoUp = () => {
    const parentPath = currentPath.split('/').slice(0, -1).join('/') || '/';
    onNavigate(parentPath);
    setSelectedFile(null);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const base64Content = btoa(content);
        const uploadPath = currentPath === '/'
          ? `/${file.name}`
          : `${currentPath}/${file.name}`;
        onUpload(uploadPath, base64Content);
      };
      reader.readAsBinaryString(file);
    }
  };

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  const formatDate = (date: Date): string => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg w-full max-w-3xl max-h-[80vh] flex flex-col shadow-xl">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-700">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-white">File Explorer</h2>
            <div className="flex items-center gap-2 bg-gray-700 rounded px-3 py-1">
              <span className="text-gray-400 text-sm">Path:</span>
              <span className="text-white text-sm font-mono">{currentPath}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-2 p-2 border-b border-gray-700">
          <button
            onClick={handleGoUp}
            disabled={currentPath === '/'}
            className="px-3 py-1 text-sm bg-gray-700 text-white rounded hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ↑ Up
          </button>
          <button
            onClick={() => onNavigate(currentPath)}
            className="px-3 py-1 text-sm bg-gray-700 text-white rounded hover:bg-gray-600"
          >
            ↻ Refresh
          </button>
          <button
            onClick={handleUploadClick}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            ↑ Upload
          </button>
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileUpload}
            className="hidden"
          />
          {selectedFile && (
            <button
              onClick={() => onDownload(selectedFile)}
              className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
            >
              ↓ Download
            </button>
          )}
        </div>

        {/* File List */}
        <div className="flex-1 overflow-auto">
          <table className="w-full">
            <thead className="bg-gray-700 sticky top-0">
              <tr>
                <th className="text-left py-2 px-4 text-sm text-gray-300">Name</th>
                <th className="text-left py-2 px-4 text-sm text-gray-300 w-24">Size</th>
                <th className="text-left py-2 px-4 text-sm text-gray-300 w-20">Perms</th>
                <th className="text-left py-2 px-4 text-sm text-gray-300 w-44">Modified</th>
              </tr>
            </thead>
            <tbody>
              {files.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-400">
                    No files found
                  </td>
                </tr>
              ) : (
                files.map((file) => (
                  <tr
                    key={file.path}
                    className={`border-b border-gray-700 cursor-pointer transition ${
                      selectedFile === file.path
                        ? 'bg-blue-900'
                        : 'hover:bg-gray-700'
                    }`}
                    onClick={() => handleFileClick(file)}
                    onDoubleClick={() => file.isDirectory && onNavigate(file.path)}
                  >
                    <td className="py-2 px-4">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">
                          {file.isDirectory ? '📁' : '📄'}
                        </span>
                        <span className="text-white text-sm">{file.name}</span>
                      </div>
                    </td>
                    <td className="py-2 px-4 text-gray-400 text-sm">
                      {file.isDirectory ? '-' : formatSize(file.size)}
                    </td>
                    <td className="py-2 px-4 text-gray-400 text-sm font-mono">
                      {file.permissions}
                    </td>
                    <td className="py-2 px-4 text-gray-400 text-sm">
                      {formatDate(file.modifiedAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center p-4 border-t border-gray-700">
          <span className="text-sm text-gray-400">
            {files.length} items
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
