import React, { useState } from 'react';
import { FiFolder, FiFile, FiArrowLeft, FiTrash2, FiImage, FiMusic, FiVideo } from 'react-icons/fi';
import './FileBrowser.css';

function FileBrowser({ files, currentPath, loading, onFolderClick, onFileClick, onBack, onDelete, onMove, apiUrl }) {
  const [draggedItem, setDraggedItem] = useState(null);
  const [dragOverFolder, setDragOverFolder] = useState(null);
  const getFileIcon = (file) => {
    if (file.type === 'folder') {
      return <FiFolder className="icon folder-icon" />;
    }
    
    if (file.mimeType?.startsWith('image/')) {
      return <FiImage className="icon image-icon" />;
    }
    if (file.mimeType?.startsWith('video/')) {
      return <FiVideo className="icon video-icon" />;
    }
    if (file.mimeType?.startsWith('audio/')) {
      return <FiMusic className="icon audio-icon" />;
    }
    
    return <FiFile className="icon file-icon" />;
  };

  const formatSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('pl-PL');
  };

  if (loading) {
    return (
      <div className="file-browser loading">
        <div className="spinner"></div>
        <p>Ładowanie...</p>
      </div>
    );
  }

  return (
    <div className="file-browser">
      <div className="browser-header">
        {currentPath && (
          <button onClick={onBack} className="back-button">
            <FiArrowLeft /> Wstecz
          </button>
        )}
        <div className="current-path">
          {currentPath || '/'}
        </div>
      </div>

      <div className="file-list">
        {files.length === 0 ? (
          <div className="empty-state">
            <FiFolder className="empty-icon" />
            <p>Folder jest pusty</p>
          </div>
        ) : (
          files.map((file, index) => (
            <div
              key={index}
              className={`file-item ${file.type} ${draggedItem?.path === file.path ? 'dragging' : ''} ${dragOverFolder === file.path && file.type === 'folder' ? 'drag-over' : ''}`}
              onClick={() => file.type === 'folder' ? onFolderClick(file.path) : onFileClick(file)}
              draggable={true}
              onDragStart={(e) => {
                setDraggedItem(file);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', file.path);
              }}
              onDragEnd={() => {
                setDraggedItem(null);
                setDragOverFolder(null);
              }}
              onDragOver={(e) => {
                if (file.type === 'folder' && draggedItem && draggedItem.path !== file.path) {
                  // Prevent dropping folder into itself or its subfolder
                  const draggedPath = draggedItem.path.toLowerCase();
                  const targetPath = file.path.toLowerCase();
                  if (!targetPath.startsWith(draggedPath + '/')) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    setDragOverFolder(file.path);
                  }
                }
              }}
              onDragLeave={() => {
                if (dragOverFolder === file.path) {
                  setDragOverFolder(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (file.type === 'folder' && draggedItem && draggedItem.path !== file.path && onMove) {
                  // Prevent dropping folder into itself or its subfolder
                  const draggedPath = draggedItem.path.toLowerCase();
                  const targetPath = file.path.toLowerCase();
                  if (!targetPath.startsWith(draggedPath + '/')) {
                    onMove(draggedItem, file.path);
                  }
                }
                setDraggedItem(null);
                setDragOverFolder(null);
              }}
            >
              <div className="file-icon">{getFileIcon(file)}</div>
              <div className="file-info">
                <div className="file-name">{file.name}</div>
                <div className="file-meta">
                  {file.type === 'file' && (
                    <>
                      <span>{formatSize(file.size)}</span>
                      <span>•</span>
                    </>
                  )}
                  <span>{formatDate(file.modified)}</span>
                </div>
              </div>
              <button
                className="delete-button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(file);
                }}
                title="Usuń"
              >
                <FiTrash2 />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default FileBrowser;

