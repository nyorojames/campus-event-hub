import { useEffect, useRef, useState } from 'react';
import { Alert, Button, CloseButton, Col, Form, Row, Spinner } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

// 1234567 → "1,2 MB" (Turkish) / "1.2 MB" (English); small files in KB
function formatFileSize(bytes, locale) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${mb.toLocaleString(locale, { maximumFractionDigits: 1 })} MB`;
}

// One chosen photo, shown before it is uploaded
function PhotoPreview({ file, disabled, onRemove }) {
  const { t, locale } = useLanguage();
  const imgRef = useRef(null);

  // The file is still on the user's computer. createObjectURL gives it a temporary
  // local address so <img> can show it; the cleanup frees it when the preview goes away.
  useEffect(() => {
    const url = URL.createObjectURL(file);
    imgRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="upload-preview">
      <img ref={imgRef} alt={file.name} className="upload-preview-img" />
      <CloseButton
        className="upload-preview-remove"
        aria-label={t('albumMgr.removeFile', { name: file.name })}
        title={t('albumMgr.removeFile', { name: file.name })}
        disabled={disabled}
        onClick={onRemove}
      />
      <div className="small text-truncate mt-1" title={file.name}>
        {file.name}
      </div>
      <div className="small text-muted">{formatFileSize(file.size, locale)}</div>
    </div>
  );
}

// Upload form under an album: drop or pick photos, preview them, upload them.
// The server checks type, size (5 MB) and count (10); its error message is shown in red.
export default function AlbumUploadForm({ albumId, albumTitle, onUploaded }) {
  const { t, locale } = useLanguage();
  const [files, setFiles] = useState([]); // the chosen photos (File objects)
  const [caption, setCaption] = useState('');
  const [dragging, setDragging] = useState(false); // a file is being dragged over the box
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add the newly chosen or dropped photos to the list
  function addFiles(newFiles) {
    setError('');
    setSuccess('');
    setFiles([...files, ...newFiles]);
  }

  function removeFile(fileToRemove) {
    setFiles(files.filter((file) => file !== fileToRemove));
  }

  function clearSelection() {
    setFiles([]);
  }

  // Dragging photos onto the box. preventDefault stops the browser from opening the photo itself.
  function handleDragOver(e) {
    e.preventDefault();
    setDragging(true);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    if (!uploading) {
      addFiles(e.dataTransfer.files);
    }
  }

  // Files are sent as FormData (not JSON); multer reads them on the server
  async function handleUpload(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setUploading(true);

    try {
      const formData = new FormData();
      if (caption.trim()) {
        formData.append('caption', caption.trim());
      }
      for (const file of files) {
        formData.append('photos', file);
      }

      const res = await apiFetch(`/api/albums/${albumId}/photos`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setSuccess(
        t('albumMgr.uploadedMsg', {
          count: data.photos?.length || files.length,
          title: albumTitle,
        })
      );
      setFiles([]);
      setCaption('');
      await onUploaded();
    } catch (err) {
      setError(err.message || t('app.serverError'));
    } finally {
      setUploading(false);
    }
  }

  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const inputId = `album-upload-files-${albumId}`;

  return (
    <Form onSubmit={handleUpload} className="bg-light border rounded p-3 mt-3">
      {error && (
        <Alert variant="danger" role="alert" className="py-2">
          {error}
        </Alert>
      )}
      {success && (
        <Alert variant="success" role="status" className="py-2">
          {success}
        </Alert>
      )}

      {/* The real file input is hidden; the drop box below is its <label>, so clicking the box
          opens the file picker. Keyboard users can still Tab to the input (focus shows on the box). */}
      <input
        id={inputId}
        type="file"
        className="visually-hidden"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={uploading}
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = ''; // so the same file can be chosen again after removing it
        }}
      />
      <label
        htmlFor={inputId}
        className={`upload-dropzone${dragging ? ' is-dragging' : ''}${uploading ? ' is-disabled' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <svg
          className="upload-dropzone-icon mb-2"
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
        <span className="d-block fw-semibold">{t('albumMgr.dropTitle')}</span>
        <span className="d-block small">{t('albumMgr.dropBrowse')}</span>
        <span className="d-block small text-muted mt-1">{t('albumMgr.fileHelp')}</span>
      </label>

      {/* Previews of the chosen photos */}
      {files.length > 0 && (
        <Row xs={3} sm={4} md={5} className="g-3 mt-1">
          {files.map((file, index) => (
            <Col key={index}>
              <PhotoPreview
                file={file}
                disabled={uploading}
                onRemove={() => removeFile(file)}
              />
            </Col>
          ))}
        </Row>
      )}

      <Row className="g-2 align-items-end mt-2">
        <Col xs={12} md={6}>
          <Form.Group controlId={`album-upload-caption-${albumId}`}>
            <Form.Label className="small fw-semibold mb-1">
              {t('albumMgr.captionForAll')}
            </Form.Label>
            <Form.Control
              type="text"
              size="sm"
              maxLength={200}
              placeholder={t('albumMgr.captionPlaceholder')}
              value={caption}
              disabled={uploading}
              onChange={(e) => setCaption(e.target.value)}
            />
          </Form.Group>
        </Col>

        <Col xs={12} md={6} className="d-flex flex-wrap align-items-center justify-content-md-end gap-2">
          {files.length > 0 && (
            <>
              <span className="small text-muted me-auto me-md-0">
                {t('albumMgr.selectedCount', {
                  count: files.length,
                  size: formatFileSize(totalSize, locale),
                })}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline-secondary"
                disabled={uploading}
                onClick={clearSelection}
              >
                {t('albumMgr.clearSelection')}
              </Button>
            </>
          )}
          <Button
            type="submit"
            size="sm"
            variant="primary"
            disabled={uploading || files.length === 0}
          >
            {uploading ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" aria-hidden="true" />
                {t('albumMgr.uploading')}
              </>
            ) : files.length > 0 ? (
              t('albumMgr.uploadCountBtn', { count: files.length })
            ) : (
              t('albumMgr.uploadBtn')
            )}
          </Button>
        </Col>
      </Row>
    </Form>
  );
}
