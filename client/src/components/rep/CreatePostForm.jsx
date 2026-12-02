import { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';

// Format an ISO timestamp in the browser's local timezone for <input type="datetime-local">
// (Avoids .toISOString().slice(0, 16), which shifts local times to UTC.)
function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function CreatePostForm({
  clubs,
  campuses,
  categories,
  editingPost = null,
  onSaved,
  onCancelEdit,
}) {
  const titleInputRef = useRef(null);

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
  const [createdPost, setCreatedPost] = useState(null);

  useEffect(() => {
    setError('');
    setCreatedPost(null);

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

  function handleClubChange(nextClubId) {
    setClubId(nextClubId);
    const club = clubs.find((c) => String(c.id) === nextClubId);
    if (club && type === 'event' && club.campus_id) {
      setCampusId(String(club.campus_id));
    }
  }

  function handleTypeChange(nextType) {
    setType(nextType);
    if (nextType === 'event' && !campusId && clubId) {
      const club = clubs.find((c) => String(c.id) === clubId);
      if (club?.campus_id) {
        setCampusId(String(club.campus_id));
      }
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setCreatedPost(null);
    setSubmitting(true);

    const submitStatus =
      e.nativeEvent?.submitter?.value === 'draft' ? 'draft' : 'pending';
    const isEditing = Boolean(editingPost);
    const url = isEditing ? `/api/posts/${editingPost.id}` : '/api/posts';
    const method = isEditing ? 'PUT' : 'POST';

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
        setError(data.error || 'Could not save post');
        return;
      }

      if (!isEditing) {
        setTitle('');
        setBody('');
        setStartsAt('');
        setVenue('');
      }

      if (onSaved) {
        await onSaved(data.post, isEditing);
      } else {
        setCreatedPost(data.post);
      }
    } catch {
      setError('Could not reach the server. Please try again.');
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
          {isEditing ? 'Edit Post' : 'Create Event or Announcement'}
        </h2>

        {error && (
          <Alert variant="danger" role="alert">
            {error}
          </Alert>
        )}

        {isEditingPublished && (
          <Alert variant="warning">
            This post is currently published. Saving edits will send it back to{' '}
            <strong>pending</strong> for admin re-approval.
          </Alert>
        )}

        {editingPost?.status === 'rejected' && editingPost?.rejection_reason && (
          <Alert variant="danger">
            <strong>Rejection reason:</strong> {editingPost.rejection_reason}
          </Alert>
        )}

        {createdPost && (
          <Alert variant="success" role="status">
            Saved <strong>{createdPost.title}</strong> as{' '}
            <Badge
              bg={createdPost.status === 'pending' ? 'warning' : 'secondary'}
              text={createdPost.status === 'pending' ? 'dark' : undefined}
            >
              {createdPost.status}
            </Badge>{' '}
            with slug <code>/{createdPost.slug}</code>.
          </Alert>
        )}

        <Form
          method="post"
          aria-labelledby="create-post-heading"
          onSubmit={handleSubmit}
        >
          <fieldset className="mb-3">
            <legend className="col-form-label pt-0 fw-semibold">
              Post type
            </legend>
            <Form.Check
              inline
              type="radio"
              id="post-type-event"
              name="type"
              value="event"
              label="Event"
              checked={type === 'event'}
              onChange={(e) => handleTypeChange(e.target.value)}
            />
            <Form.Check
              inline
              type="radio"
              id="post-type-announcement"
              name="type"
              value="announcement"
              label="Announcement"
              checked={type === 'announcement'}
              onChange={(e) => handleTypeChange(e.target.value)}
            />
          </fieldset>

          <Row className="g-3">
            <Col md={6}>
              <Form.Group controlId="post-club">
                <Form.Label>Club</Form.Label>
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

            <Col md={3}>
              <Form.Group controlId="post-campus">
                <Form.Label>
                  Campus{type === 'announcement' ? ' (optional)' : ''}
                </Form.Label>
                <Form.Select
                  name="campusId"
                  required={type === 'event'}
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value)}
                >
                  {type === 'announcement' && (
                    <option value="">No specific campus</option>
                  )}
                  {campuses.map((campus) => (
                    <option key={campus.id} value={campus.id}>
                      {campus.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group controlId="post-category">
                <Form.Label>Category (optional)</Form.Label>
                <Form.Select
                  name="categoryId"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">No category (optional)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group controlId="post-title">
                <Form.Label>Title</Form.Label>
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
                <Form.Label>Content</Form.Label>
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
                    <Form.Label>Start date &amp; time</Form.Label>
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
                    <Form.Label>Venue</Form.Label>
                    <Form.Control
                      type="text"
                      name="venue"
                      required
                      minLength={2}
                      maxLength={200}
                      placeholder="e.g., Ballıca Konferans Salonu"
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
                    label="Open to non-members"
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
                  ? 'Saving...'
                  : isEditingPublished
                    ? 'Save & re-submit for approval'
                    : isEditing
                      ? 'Save & submit for approval'
                      : 'Submit for approval'}
              </Button>

              {!isEditingPublished && (
                <Button
                  type="submit"
                  name="status"
                  value="draft"
                  variant="outline-secondary"
                  disabled={submitting}
                >
                  Save as draft
                </Button>
              )}

              {isEditing && (
                <Button
                  type="button"
                  variant="outline-dark"
                  disabled={submitting}
                  onClick={onCancelEdit}
                >
                  Cancel
                </Button>
              )}
            </Col>
          </Row>
        </Form>
      </Card.Body>
    </Card>
  );
}
