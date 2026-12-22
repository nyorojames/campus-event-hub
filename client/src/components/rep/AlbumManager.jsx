import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Row,
  Spinner,
} from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

// Upload form under each album: pick photos, optional caption, upload
function AlbumUploadForm({ albumId, albumTitle, onUploaded }) {
  const { t } = useLanguage();
  const [caption, setCaption] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef(null);

  // Files are sent as FormData (not JSON); multer reads them on the server
  async function handleUpload(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!files || files.length === 0) {
      setError(t('albumMgr.needFile'));
      return;
    }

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

      setCaption('');
      setFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setSuccess(
        t('albumMgr.uploadedMsg', {
          count: data.photos?.length || 1,
          title: albumTitle,
        })
      );
      await onUploaded();
    } catch (err) {
      setError(err.message || t('app.serverError'));
    } finally {
      setUploading(false);
    }
  }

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

      <Row className="g-2 align-items-end">
        <Col xs={12} md={5}>
          <Form.Group controlId={`album-upload-files-${albumId}`}>
            <Form.Label className="small fw-semibold">
              {t('albumMgr.addPhotos')}
            </Form.Label>
            <Form.Control
              ref={fileInputRef}
              type="file"
              size="sm"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
            />
            <Form.Text className="text-muted">
              {t('albumMgr.fileHelp')}
            </Form.Text>
          </Form.Group>
        </Col>

        <Col xs={12} md={4}>
          <Form.Group controlId={`album-upload-caption-${albumId}`}>
            <Form.Label className="small fw-semibold">
              {t('albumMgr.caption')}
            </Form.Label>
            <Form.Control
              type="text"
              size="sm"
              maxLength={200}
              placeholder={t('albumMgr.captionPlaceholder')}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </Form.Group>
        </Col>

        <Col xs={12} md={3} className="d-grid">
          <Button
            type="submit"
            size="sm"
            variant="primary"
            disabled={uploading}
          >
            {uploading ? (
              <>
                <Spinner
                  animation="border"
                  size="sm"
                  className="me-1"
                  aria-hidden="true"
                />
                {t('albumMgr.uploading')}
              </>
            ) : (
              t('albumMgr.uploadBtn')
            )}
          </Button>
        </Col>
      </Row>
    </Form>
  );
}

// Small form for "rename album" and "edit caption": sends PATCH url with { field: value }
function InlineEditForm({ url, field, initialValue, label, maxLength, minLength, onSaved, onCancel }) {
  const { t } = useLanguage();
  const [value, setValue] = useState(initialValue || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await apiFetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      await onSaved();
    } catch (err) {
      setError(err.message || t('app.serverError'));
      setSaving(false);
    }
  }

  return (
    <Form onSubmit={handleSubmit} className="d-flex flex-column gap-2">
      <Form.Control
        size="sm"
        aria-label={label}
        value={value}
        minLength={minLength}
        maxLength={maxLength}
        required={Boolean(minLength)}
        autoFocus
        onChange={(e) => setValue(e.target.value)}
      />
      {error && <div className="small text-danger">{error}</div>}
      <div className="d-flex gap-2">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? t('common.saving') : t('common.save')}
        </Button>
        <Button type="button" size="sm" variant="outline-secondary" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </div>
    </Form>
  );
}

// Rep Panel "Albümler" tab: create albums, upload/edit/delete photos
export default function AlbumManager({ clubs, posts, albums, onChanged }) {
  const { t } = useLanguage();
  // The "new album" form
  const [clubId, setClubId] = useState(() =>
    clubs[0]?.id ? String(clubs[0].id) : ''
  );
  const [title, setTitle] = useState('');
  const [postId, setPostId] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');
  // Errors and busy buttons for delete actions
  // Forms stay hidden until their button is clicked
  const [showCreate, setShowCreate] = useState(false);
  const [uploadAlbumId, setUploadAlbumId] = useState(null); // album whose upload form is open
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState('');
  // What is being edited right now, e.g. "album-5" or "photo-12" (only one at a time)
  const [editingKey, setEditingKey] = useState('');

  // After a rename or caption edit: close the form and reload
  async function finishEdit() {
    setEditingKey('');
    await onChanged();
  }

  // If the selected club is not in the list anymore, pick the first club
  useEffect(() => {
    if (clubs.length > 0 && !clubs.some((c) => String(c.id) === clubId)) {
      setClubId(String(clubs[0].id));
    }
  }, [clubs, clubId]);

  // Reps of more than one club choose the club and see club names on the albums
  const hasManyClubs = clubs.length > 1;
  const fieldWidth = hasManyClubs ? 4 : 6;

  // Events of the selected club, for the "link to event" dropdown
  const clubEvents = posts.filter(
    (post) => post.type === 'event' && String(post.club_id) === String(clubId)
  );

  // Create a new album
  async function handleCreateAlbum(e) {
    e.preventDefault();
    setCreateError('');
    setCreateSuccess('');
    setCreating(true);

    try {
      const res = await apiFetch('/api/albums', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clubId: Number(clubId),
          title,
          postId: postId ? Number(postId) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setTitle('');
      setPostId('');
      setShowCreate(false);
      setUploadAlbumId(data.album.id); // next step: add photos to the new album
      setCreateSuccess(
        t('albumMgr.createdMsg', {
          title: data.album.title,
        })
      );
      await onChanged();
    } catch (err) {
      setCreateError(err.message || t('app.serverError'));
    } finally {
      setCreating(false);
    }
  }

  // Delete an album with all its photos (after a confirm box)
  async function handleDeleteAlbum(album) {
    if (!window.confirm(t('albumMgr.confirmDeleteAlbum', { title: album.title }))) {
      return;
    }
    setActionError('');
    setBusyId(`album-${album.id}`);
    try {
      const res = await apiFetch(`/api/albums/${album.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      await onChanged();
    } catch (err) {
      setActionError(err.message || t('app.serverError'));
    } finally {
      setBusyId('');
    }
  }

  // Delete one photo (after a confirm box)
  async function handleDeletePhoto(photoId) {
    if (!window.confirm(t('albumMgr.confirmDeletePhoto'))) {
      return;
    }
    setActionError('');
    setBusyId(`photo-${photoId}`);
    try {
      const res = await apiFetch(`/api/photos/${photoId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      await onChanged();
    } catch (err) {
      setActionError(err.message || t('app.serverError'));
    } finally {
      setBusyId('');
    }
  }

  return (
    <div>
      <Button
        type="button"
        className="mb-3"
        variant={showCreate ? 'outline-secondary' : 'primary'}
        onClick={() => setShowCreate(!showCreate)}
      >
        {showCreate ? t('common.cancel') : t('albumMgr.newAlbumBtn')}
      </Button>

      {createSuccess && (
        <Alert variant="success" role="status">
          {createSuccess}
        </Alert>
      )}

      {/* New album form (hidden until "+ New album" is clicked) */}
      {showCreate && (
        <Card className="mb-4">
          <Card.Body>
            <h2 className="h5 mb-3">{t('albumMgr.createHeading')}</h2>

            {createError && (
              <Alert variant="danger" role="alert">
                {createError}
              </Alert>
            )}

            {/* New album form (the club field only for reps of more than one club) */}
            <Form onSubmit={handleCreateAlbum}>
              <Row className="g-3">
                {hasManyClubs && (
                  <Col xs={12} md={4}>
                    <Form.Group controlId="album-club">
                      <Form.Label>{t('albumMgr.club')}</Form.Label>
                      <Form.Select
                        value={clubId}
                        onChange={(e) => {
                          setClubId(e.target.value);
                          setPostId('');
                        }}
                        required
                      >
                        {clubs.map((club) => (
                          <option key={club.id} value={club.id}>
                            {club.name}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                )}

                <Col xs={12} md={fieldWidth}>
                  <Form.Group controlId="album-title">
                    <Form.Label>{t('albumMgr.title')}</Form.Label>
                    <Form.Control
                      type="text"
                      minLength={3}
                      maxLength={160}
                      placeholder={t('albumMgr.titlePlaceholder')}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col xs={12} md={fieldWidth}>
                  <Form.Group controlId="album-post">
                    <Form.Label>{t('albumMgr.linkedEvent')}</Form.Label>
                    <Form.Select
                      value={postId}
                      onChange={(e) => setPostId(e.target.value)}
                    >
                      <option value="">{t('albumMgr.noEvent')}</option>
                      {clubEvents.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>

              <div className="mt-3">
                <Button type="submit" variant="primary" disabled={creating}>
                  {creating ? t('albumMgr.creating') : t('albumMgr.createBtn')}
                </Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      )}

      {/* The list of albums with their photos */}
      {actionError && (
        <Alert variant="danger" role="alert">
          {actionError}
        </Alert>
      )}

      {albums.length === 0 ? (
        <Alert variant="light" className="border" role="status">
          {t('albumMgr.empty')}
        </Alert>
      ) : (
        albums.map((album) => {
          const photos = album.photos || [];
          return (
            <Card as="article" key={album.id} className="mb-4 shadow-sm">
              <Card.Body>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                  <div className="flex-grow-1">
                    {editingKey === `album-${album.id}` ? (
                      <InlineEditForm
                        url={`/api/albums/${album.id}`}
                        field="title"
                        initialValue={album.title}
                        label={t('albumMgr.title')}
                        minLength={3}
                        maxLength={160}
                        onSaved={finishEdit}
                        onCancel={() => setEditingKey('')}
                      />
                    ) : (
                      <h3 className="h5 mb-1">{album.title}</h3>
                    )}
                    {/* Photo count; the club name only for reps of more than one club */}
                    <div className="small text-muted">
                      {hasManyClubs && <span>{album.club_name} &middot; </span>}
                      {t('common.photosCount', { count: album.photo_count })}
                    </div>
                  </div>

                  <div className="d-flex flex-wrap align-items-center gap-2">
                    {/* Opens or closes this album's upload form */}
                    <Button
                      type="button"
                      size="sm"
                      variant={uploadAlbumId === album.id ? 'secondary' : 'primary'}
                      onClick={() =>
                        setUploadAlbumId(uploadAlbumId === album.id ? null : album.id)
                      }
                    >
                      {t('albumMgr.addPhotos')}
                    </Button>
                    {/* Opens the public gallery page students see */}
                    <Link
                      to={`/albums/${album.slug}`}
                      className="btn btn-outline-primary btn-sm"
                      title={t('albumMgr.viewLiveHint')}
                    >
                      {t('albumMgr.viewPublic')}
                    </Link>
                    <Button
                      type="button"
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => setEditingKey(`album-${album.id}`)}
                    >
                      {t('albumMgr.rename')}
                    </Button>
                    <Button
                      type="button"
                      variant="outline-danger"
                      size="sm"
                      disabled={busyId === `album-${album.id}`}
                      onClick={() => handleDeleteAlbum(album)}
                    >
                      {t('albumMgr.deleteAlbum')}
                    </Button>
                  </div>
                </div>

                {uploadAlbumId === album.id && (
                  <AlbumUploadForm
                    albumId={album.id}
                    albumTitle={album.title}
                    onUploaded={onChanged}
                  />
                )}

                {/* Empty album: say what to do next */}
                {photos.length === 0 && uploadAlbumId !== album.id && (
                  <p className="small text-muted mt-2 mb-0">{t('albumMgr.emptyAlbumHint')}</p>
                )}

                {photos.length > 0 && (
                  <Row xs={2} sm={3} md={4} className="g-3 mt-2">
                    {photos.map((photo) => (
                      <Col key={photo.id}>
                        <div className="border rounded p-2 h-100 d-flex flex-column">
                          <div className="ratio ratio-4x3 bg-light rounded overflow-hidden mb-2">
                            <img
                              src={photo.path}
                              alt={photo.caption || album.title}
                              width={400}
                              height={300}
                              loading="lazy"
                              className="w-100 h-100 object-fit-cover"
                            />
                          </div>
                          {editingKey === `photo-${photo.id}` ? (
                            <InlineEditForm
                              url={`/api/photos/${photo.id}`}
                              field="caption"
                              initialValue={photo.caption}
                              label={t('albumMgr.caption')}
                              maxLength={200}
                              onSaved={finishEdit}
                              onCancel={() => setEditingKey('')}
                            />
                          ) : (
                            <>
                              <p className="small text-muted mb-2 flex-grow-1">
                                {photo.caption || (
                                  <em>{t('albumMgr.captionEmpty')}</em>
                                )}
                              </p>
                              <div className="d-flex flex-wrap gap-2 mt-auto">
                                <Button
                                  type="button"
                                  variant="outline-secondary"
                                  size="sm"
                                  className="flex-fill"
                                  onClick={() => setEditingKey(`photo-${photo.id}`)}
                                >
                                  {t('albumMgr.editCaption')}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline-danger"
                                  size="sm"
                                  className="flex-fill"
                                  disabled={busyId === `photo-${photo.id}`}
                                  onClick={() => handleDeletePhoto(photo.id)}
                                >
                                  {t('common.delete')}
                                  <span className="visually-hidden">
                                    {' '}
                                    — {album.title}
                                  </span>
                                </Button>
                              </div>
                            </>
                          )}
                        </div>
                      </Col>
                    ))}
                  </Row>
                )}
              </Card.Body>
            </Card>
          );
        })
      )}
    </div>
  );
}
