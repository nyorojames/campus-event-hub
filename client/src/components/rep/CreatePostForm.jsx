import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';

export default function CreatePostForm({ clubs, campuses, categories }) {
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
    if (clubs.length === 0) return;
    if (!clubId) {
      const firstClub = clubs[0];
      setClubId(String(firstClub.id));
      if (!campusId && firstClub.campus_id) {
        setCampusId(String(firstClub.campus_id));
      }
    }
  }, [clubs, clubId, campusId]);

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

    const payload = {
      type,
      clubId: Number(clubId),
      campusId: campusId ? Number(campusId) : null,
      categoryId: categoryId ? Number(categoryId) : null,
      title,
      body,
      startsAt:
        type === 'event' && startsAt ? new Date(startsAt).toISOString() : null,
      venue: type === 'event' ? venue : null,
      openToNonMembers: type === 'event' ? openToNonMembers : true,
      status: submitStatus,
    };

    try {
      const res = await apiFetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not save post');
        return;
      }

      setCreatedPost(data.post);
      setTitle('');
      setBody('');
      setStartsAt('');
      setVenue('');
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="shadow-sm mt-4">
      <Card.Body>
        <h2 id="create-post-heading" className="h5 mb-3">
          Create Event or Announcement
        </h2>

        {error && (
          <Alert variant="danger" role="alert">
            {error}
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
                {submitting ? 'Saving...' : 'Submit for approval'}
              </Button>
              <Button
                type="submit"
                name="status"
                value="draft"
                variant="outline-secondary"
                disabled={submitting}
              >
                Save as draft
              </Button>
            </Col>
          </Row>
        </Form>
      </Card.Body>
    </Card>
  );
}
