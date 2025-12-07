import React from 'react';
import { FiX } from 'react-icons/fi';
import './MediaPreview.css';

function MediaPreview({ item, apiUrl, onClose }) {
  const fileUrl = `${apiUrl}/files/${item.path}`;
  const isImage = item.mimeType?.startsWith('image/');
  const isVideo = item.mimeType?.startsWith('video/');
  const isAudio = item.mimeType?.startsWith('audio/');

  return (
    <div className="media-preview-overlay" onClick={onClose}>
      <div className="media-preview-container" onClick={(e) => e.stopPropagation()}>
        <button className="close-button" onClick={onClose}>
          <FiX />
        </button>
        
        <div className="media-preview-header">
          <h3>{item.name}</h3>
        </div>

        <div className="media-preview-content">
          {isImage && (
            <img src={fileUrl} alt={item.name} className="preview-image" />
          )}
          
          {isVideo && (
            <video controls className="preview-video">
              <source src={fileUrl} type={item.mimeType} />
              Twoja przeglądarka nie obsługuje odtwarzania wideo.
            </video>
          )}
          
          {isAudio && (
            <div className="audio-preview">
              <div className="audio-info">
                <h4>{item.name}</h4>
                <p>{item.mimeType}</p>
              </div>
              <audio controls className="preview-audio">
                <source src={fileUrl} type={item.mimeType} />
                Twoja przeglądarka nie obsługuje odtwarzania audio.
              </audio>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MediaPreview;

