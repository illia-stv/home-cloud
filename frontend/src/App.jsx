import React, { useState, useEffect } from 'react';
import FileBrowser from './components/FileBrowser';
import UploadZone from './components/UploadZone';
import MediaPreview from './components/MediaPreview';
import './App.css';

// In production, use relative URLs (nginx will proxy to backend)
// In development, use the backend URL directly
const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3001' : '');

function App() {
  const [currentPath, setCurrentPath] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const loadFiles = async (path = '') => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/files?path=${encodeURIComponent(path)}`);
      const data = await response.json();
      setFiles(data.items || []);
    } catch (error) {
      console.error('Error loading files:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFiles(currentPath);
  }, [currentPath]);

  const handleFolderClick = (path) => {
    setCurrentPath(path);
  };

  const handleFileClick = (file) => {
    if (file.type === 'file') {
      const isMedia = file.mimeType?.startsWith('image/') || 
                     file.mimeType?.startsWith('video/') || 
                     file.mimeType?.startsWith('audio/');
      if (isMedia) {
        setPreviewItem(file);
      }
    }
  };

  const handleBack = () => {
    const parts = currentPath.split('/').filter(p => p);
    parts.pop();
    setCurrentPath(parts.join('/'));
  };

  const handleUploadSuccess = () => {
    loadFiles(currentPath);
    setShowUpload(false);
  };

  const handleDelete = async (item) => {
    if (!confirm(`Czy na pewno chcesz usunąć ${item.name}?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/files?path=${encodeURIComponent(item.path)}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        loadFiles(currentPath);
      }
    } catch (error) {
      console.error('Error deleting:', error);
      alert('Błąd podczas usuwania');
    }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) {
      alert('Podaj nazwę folderu');
      return;
    }

    try {
      const url = API_URL || '';
      const response = await fetch(`${url}/api/folder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: newFolderName.trim(),
          path: currentPath 
        })
      });

      if (response.ok) {
        setNewFolderName('');
        setShowCreateFolder(false);
        loadFiles(currentPath);
      } else {
        const error = await response.json();
        alert(error.error || 'Błąd podczas tworzenia folderu');
      }
    } catch (error) {
      console.error('Error creating folder:', error);
      alert('Błąd podczas tworzenia folderu');
    }
  };

  const handleMove = async (item, targetFolderPath) => {
    try {
      const url = API_URL || '';
      const response = await fetch(`${url}/api/files/move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourcePath: item.path,
          targetPath: targetFolderPath
        })
      });

      if (response.ok) {
        loadFiles(currentPath);
      } else {
        const error = await response.json();
        alert(error.error || 'Błąd podczas przenoszenia');
      }
    } catch (error) {
      console.error('Error moving:', error);
      alert('Błąd podczas przenoszenia');
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>🏠 Home Cloud</h1>
        <div className="header-actions">
          <button 
            onClick={() => {
              setShowCreateFolder(!showCreateFolder);
              setShowUpload(false);
            }} 
            className="btn-primary"
          >
            {showCreateFolder ? 'Anuluj' : 'Nowy folder'}
          </button>
          <button onClick={() => {
            setShowUpload(!showUpload);
            setShowCreateFolder(false);
          }} className="btn-primary">
            {showUpload ? 'Anuluj' : 'Upload'}
          </button>
        </div>
      </header>

      <div className="app-content">
        {showCreateFolder && (
          <div className="create-folder-form">
            <form onSubmit={handleCreateFolder}>
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Nazwa folderu"
                autoFocus
                className="folder-name-input"
              />
              <button type="submit" className="btn-primary">Utwórz</button>
            </form>
          </div>
        )}

        {showUpload && (
          <UploadZone
            currentPath={currentPath}
            onUploadSuccess={handleUploadSuccess}
            apiUrl={API_URL}
          />
        )}

        <FileBrowser
          files={files}
          currentPath={currentPath}
          loading={loading}
          onFolderClick={handleFolderClick}
          onFileClick={handleFileClick}
          onBack={handleBack}
          onDelete={handleDelete}
          onMove={handleMove}
          apiUrl={API_URL}
        />

        {previewItem && (
          <MediaPreview
            item={previewItem}
            apiUrl={API_URL}
            onClose={() => setPreviewItem(null)}
          />
        )}
      </div>
    </div>
  );
}

export default App;

