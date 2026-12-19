import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

// "2026-12-26T10:00:00Z" → "2026-12-26T13:00" (local time, for <input type="datetime-local">)
function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Rep Panel form: create a new post, or edit editingPost
export default function CreatePostForm({
  clubs,
  campuses,
  categories,
  editingPost = null,
  onSaved,
  onCancelEdit,
}) {
  const { t } = useLanguage();
  const titleInputRef = useRef(null);

  // One state per form field
  const [type, setType] = useState('event');
  const [clubId, setClubId] = useState('');
  const [campusId, setCampusId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [venue, setVenue] = useState('');
  const [openToNonMembers, setOpenToNonMembers] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Editing → fill the form with the post. Not editing → empty form.
  useEffect(() => {
    setError('');

    if (editingPost) {
      setType(editingPost.type || 'event');
      setClubId(String(editingPost.club_id));
      setCampusId(editingPost.campus_id ? String(editingPost.campus_id) : '');
      setCategoryId(
        editingPost.category_id ? String(editingPost.category_id) : ''
      );
      setTitle(editingPost.title || '');
      setBody(editingPost.body || '');
      setStartsAt(toDateTimeLocalValue(editingPost.starts_at));
      setVenue(editingPost.venue || '');
      setOpenToNonMembers(Boolean(editingPost.open_to_non_members));
      titleInputRef.current?.focus();
      return;
    }

    const firstClub = clubs[0];
    setType('event');
    setClubId(firstClub ? String(firstClub.id) : '');
    setCampusId(firstClub?.campus_id ? String(firstClub.campus_id) : '');
    setCategoryId('');
    setTitle('');
    setBody('');
    setStartsAt('');
    setVenue('');
    setOpenToNonMembers(true);
  }, [editingPost, clubs]);

  // Changing the club also picks that club's campus for an event
  function handleClubChange(nextClubId) {
    setClubId(nextClubId);
    const club = clubs.find((c) => String(c.id) === nextClubId);
    if (club && type === 'event' && club.campus_id) {
      setCampusId(String(club.campus_id));
    }
  }

  // Switching to "event" needs a campus, so pick one if none is set
  function handleTypeChange(nextType) {
    setType(nextType);
    if (nextType === 'event' && !campusId) {
      const club = clubs.find((c) => String(c.id) === clubId);
      const fallbackCampusId = club?.campus_id || campuses[0]?.id;
      if (fallbackCampusId) {
        setCampusId(String(fallbackCampusId));
      }
    }
  }

  // Save the post. Two buttons: "draft" or "send for approval" (pending)
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    // Which button was clicked?
    const submitStatus =
      e.nativeEvent?.submitter?.value === 'draft' ? 'draft' : 'pending';
    const isEditing = Boolean(editingPost);
    const url = isEditing ? `/api/posts/${editingPost.id}` : '/api/posts';
    const method = isEditing ? 'PUT' : 'POST';

    // The data sent to the server (the club cannot change on edit)
    const payload = {
      type,
      ...(isEditing ? {} : { clubId: Number(clubId) }),
      campusId: campusId ? Number(campusId) : null,
      categoryId: categoryId ? Number(categoryId) : null,
      title,
      body,
      startsAt:
        type === 'event' && startsAt ? new Date(startsAt).toISOString() : null,
      venue: type === 'event' ? venue : null,
      openToNonMembers: type === 'event' ? openToNonMembers : true,
      status: editingPost?.status === 'published' ? 'pending' : submitStatus,
    };

    try {
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || t('app.serverError'));
        return;
      }

      // New post saved: empty the text fields for the next one
      if (!isEditing) {
        setTitle('');
        setBody('');
        setStartsAt('');
        setVenue('');
      }

      // RepPanelView shows the "saved" message and reloads the list
      await onSaved(data.post, isEditing);
    } catch {
      setError(t('app.serverError'));
    } finally {
      setSubmitting(false);
    }
  }

  const isEditing = Boolean(editingPost);
  const isEditingPublished = editingPost?.status === 'published';

  return (
    <Card className="shadow-sm mt-4">
      <Card.Body>
        <h2 id="create-post-heading" className="h5 mb-3">
          {isEditing ? t('rep.formEditTitle') : t('rep.formCreateTitle')}
        </h2>

        {error && (
          <Alert variant="danger" role="alert">
            {error}
          </Alert>
        )}

        {/* Warning: editing a published post sends it back for approval */}
        {isEditingPublished && (
          <Alert variant="warning">{t('rep.publishedEditWarning')}</Alert>
        )}

        {editingPost?.status === 'rejected' && editingPost?.rejection_reason && (
          <Alert variant="danger">
            <strong>{t('rep.rejectionReasonLabel')}</strong>{' '}
            {editingPost.rejection_reason}
          </Alert>
        )}

        <Form
          method="post"
          aria-labelledby="create-post-heading"
          onSubmit={handleSubmit}
        >
          <fieldset className="mb-3">
            <legend className="col-form-label pt-0 fw-semibold">
              {t('rep.postType')}
            </legend>
            <Form.Check
              inline
              type="radio"
              id="post-type-event"
              name="type"
              value="event"
              label={t('rep.typeEvent')}
              checked={type === 'event'}
              onChange={(e) => handleTypeChange(e.target.value)}
            />
            <Form.Check
              inline
              type="radio"
              id="post-type-announcement"
              name="type"
              value="announcement"
              label={t('rep.typeAnnouncement')}
              checked={type === 'announcement'}
              onChange={(e) => handleTypeChange(e.target.value)}
            />
          </fieldset>

          <Row className="g-3">
            <Col md={6}>
              <Form.Group controlId="post-club">
                <Form.Label>{t('rep.club')}</Form.Label>
                <Form.Select
                  name="clubId"
                  required
                  disabled={isEditing}
                  value={clubId}
                  onChange={(e) => handleClubChange(e.target.value)}
                >
                  {clubs.map((club) => (
                    <option key={club.id} value={club.id}>
                      {club.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group controlId="post-category">
                <Form.Label>{t('rep.categoryOptional')}</Form.Label>
                <Form.Select
                  name="categoryId"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">{t('rep.noCategory')}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col xs={12}>
              <fieldset>
                <legend className="form-label mb-2 fs-6">
                  {type === 'announcement'
                    ? t('rep.campusOptional')
                    : t('common.campus')}
                </legend>
                <div className="d-flex flex-wrap gap-2">
                  {type === 'announcement' && (
                    <Button
                      type="button"
                      size="sm"
                      variant={campusId === '' ? 'primary' : 'outline-secondary'}
                      aria-pressed={campusId === ''}
                      onClick={() => setCampusId('')}
                    >
                      {t('rep.noCampus')}
                    </Button>
                  )}
                  {campuses.map((campus) => {
                    const selected = String(campusId) === String(campus.id);
                    return (
                      <Button
                        key={campus.id}
                        type="button"
                        size="sm"
                        variant={selected ? 'primary' : 'outline-secondary'}
                        aria-pressed={selected}
                        onClick={() => setCampusId(String(campus.id))}
                      >
                        {campus.name}
                      </Button>
                    );
                  })}
                </div>
              </fieldset>
            </Col>

            <Col xs={12}>
              <Form.Group controlId="post-title">
                <Form.Label>{t('rep.postTitle')}</Form.Label>
                <Form.Control
                  ref={titleInputRef}
                  type="text"
                  name="title"
                  required
                  minLength={3}
                  maxLength={160}
                  enterKeyHint="next"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group controlId="post-body">
                <Form.Label>{t('rep.postBody')}</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  name="body"
                  required
                  minLength={10}
                  maxLength={5000}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </Form.Group>
            </Col>

            {type === 'event' && (
              <>
                <Col md={6}>
                  <Form.Group controlId="post-starts-at">
                    <Form.Label>{t('rep.startsAt')}</Form.Label>
                    <Form.Control
                      type="datetime-local"
                      name="startsAt"
                      required
                      value={startsAt}
                      onChange={(e) => setStartsAt(e.target.value)}
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group controlId="post-venue">
                    <Form.Label>{t('rep.venue')}</Form.Label>
                    <Form.Control
                      type="text"
                      name="venue"
                      required
                      minLength={2}
                      maxLength={200}
                      placeholder={t('rep.venuePlaceholder')}
                      enterKeyHint="done"
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                    />
                  </Form.Group>
                </Col>

                <Col xs={12}>
                  <Form.Check
                    type="checkbox"
                    id="post-open-non-members"
                    name="openToNonMembers"
                    label={t('rep.openToNonMembers')}
                    checked={openToNonMembers}
                    onChange={(e) => setOpenToNonMembers(e.target.checked)}
                  />
                </Col>
              </>
            )}

            <Col xs={12} className="d-flex flex-wrap gap-2">
              <Button
                type="submit"
                name="status"
                value="pending"
                variant="primary"
                disabled={submitting}
              >
                {submitting
                  ? t('common.saving')
                  : isEditingPublished
                    ? t('rep.resubmitBtn')
                    : isEditing
                      ? t('rep.saveAndSubmitBtn')
                      : t('rep.submitBtn')}
              </Button>

              {!isEditingPublished && (
                <Button
                  type="submit"
                  name="status"
                  value="draft"
                  variant="outline-secondary"
                  disabled={submitting}
                >
                  {t('rep.saveDraftBtn')}
                </Button>
              )}

              {isEditing && (
                <Button
                  type="button"
                  variant="outline-dark"
                  disabled={submitting}
                  onClick={onCancelEdit}
                >
                  {t('common.cancel')}
                </Button>
              )}
            </Col>
          </Row>
        </Form>
      </Card.Body>
    </Card>
  );
}
