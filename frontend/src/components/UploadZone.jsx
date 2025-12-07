import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FiUpload, FiCheck } from 'react-icons/fi';
import './UploadZone.css';

function UploadZone({ currentPath, onUploadSuccess, apiUrl }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const uploadFile = async (file, filePath = '') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('path', filePath);

    const xhr = new XMLHttpRequest();
    
    // Build URL with path as query parameter (more reliable with multipart)
    // If apiUrl is empty (production), use relative URL
    let uploadUrl = '/api/upload';
    if (apiUrl) {
      const url = new URL(`${apiUrl}/api/upload`);
      if (filePath) {
        url.searchParams.append('path', filePath);
      }
      uploadUrl = url.toString();
    } else if (filePath) {
      // Use relative URL with query parameter
      uploadUrl = `/api/upload?path=${encodeURIComponent(filePath)}`;
    }

    return new Promise((resolve, reject) => {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentComplete = (e.loaded / e.total) * 100;
          setProgress(prev => ({ ...prev, [file.name]: percentComplete }));
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          try {
            const errorResponse = JSON.parse(xhr.responseText);
            reject(new Error(errorResponse.error || 'Upload failed'));
          } catch (e) {
            reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
          }
        }
      });

      xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
      xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

      xhr.open('POST', uploadUrl);
      xhr.send(formData);
    });
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    setUploading(true);
    setProgress({});
    setUploadedFiles([]);

    try {
      const uploadPromises = acceptedFiles.map(async (file) => {
        try {
          // Preserve folder structure if file has webkitRelativePath
          let filePath = currentPath;
          if (file.webkitRelativePath) {
            const relativePath = file.webkitRelativePath;
            const pathParts = relativePath.split('/').filter(p => p);
            pathParts.pop(); // Remove filename
            if (pathParts.length > 0) {
              // Create folder structure if needed
              let parentPath = currentPath;
              for (let i = 0; i < pathParts.length; i++) {
                const folderName = pathParts[i];
                const folderPath = parentPath ? `${parentPath}/${folderName}` : folderName;
                
                try {
                  await fetch(`${apiUrl}/api/folder`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: folderName, path: parentPath })
                  });
                } catch (err) {
                  // Folder might already exist, continue
                }
                
                parentPath = folderPath;
              }
              filePath = parentPath;
            }
          }

          const result = await uploadFile(file, filePath);
          setUploadedFiles(prev => [...prev, file.name]);
          return result;
        } catch (error) {
          console.error(`Error uploading ${file.name}:`, error);
          throw error;
        }
      });

      await Promise.all(uploadPromises);
      onUploadSuccess();
    } catch (error) {
      console.error('Upload error:', error);
      alert('Błąd podczas przesyłania plików');
    } finally {
      setUploading(false);
      setTimeout(() => {
        setProgress({});
        setUploadedFiles([]);
      }, 3000);
    }
  }, [currentPath, apiUrl, onUploadSuccess]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled: uploading
  });

  return (
    <div className="upload-zone-container">
      <div
        {...getRootProps()}
        className={`upload-zone ${isDragActive ? 'active' : ''} ${uploading ? 'uploading' : ''}`}
      >
        <input {...getInputProps()} />
        <FiUpload className="upload-icon" />
        <p className="upload-text">
          {uploading ? 'Przesyłanie...' : isDragActive ? 'Upuść pliki tutaj' : 'Przeciągnij pliki tutaj lub kliknij, aby wybrać'}
        </p>
        <p className="upload-hint">Obsługiwane są również foldery</p>
      </div>

      {uploading && Object.keys(progress).length > 0 && (
        <div className="upload-progress">
          {Object.entries(progress).map(([fileName, percent]) => (
            <div key={fileName} className="progress-item">
              <div className="progress-header">
                <span className="progress-filename">{fileName}</span>
                {uploadedFiles.includes(fileName) ? (
                  <FiCheck className="progress-check" />
                ) : (
                  <span className="progress-percent">{Math.round(percent)}%</span>
                )}
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default UploadZone;

