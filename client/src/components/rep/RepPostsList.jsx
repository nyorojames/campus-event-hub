import { useState } from 'react';
import { Alert, Badge, Button, Card, ListGroup } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';

function getStatusBadgeProps(status) {
  switch (status) {
    case 'published':
      return { bg: 'success', label: 'Published' };
    case 'pending':
      return { bg: 'warning', text: 'dark', label: 'Pending' };
    case 'rejected':
      return { bg: 'danger', label: 'Rejected' };
    default:
      return { bg: 'secondary', label: 'Draft' };
  }
}

export default function RepPostsList({
  posts,
  editingPostId,
  onEdit,
  onSubmitted,
}) {
  const [busyPostId, setBusyPostId] = useState(null);
  const [error, setError] = useState('');

  async function handleSubmitForApproval(post) {
    setError('');
    setBusyPostId(post.id);

    try {
      const res = await apiFetch(`/api/posts/${post.id}/submit`, {
        method: 'POST',
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not submit post for approval');
        return;
      }

      await onSubmitted?.(data.post);
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusyPostId(null);
    }
  }

  return (
    <Card className="shadow-sm mt-4">
      <Card.Body>
        <h2 className="h5 mb-3">Club Posts ({posts.length})</h2>

        {error && (
          <Alert variant="danger" role="alert">
            {error}
          </Alert>
        )}

        {posts.length === 0 ? (
          <p className="text-muted mb-0">
            No posts created yet. Use the form above to create an event or
            announcement.
          </p>
        ) : (
          <ListGroup variant="flush">
            {posts.map((post) => {
              const statusProps = getStatusBadgeProps(post.status);
              const canSubmit =
                post.status === 'draft' || post.status === 'rejected';
              const isBusy = busyPostId === post.id;

              return (
                <ListGroup.Item
                  key={post.id}
                  as="article"
                  className="px-0 py-3"
                >
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <h3 className="h6 mb-0">{post.title}</h3>
                        <Badge bg="info" text="dark">
                          {post.type === 'event' ? 'Event' : 'Announcement'}
                        </Badge>
                        <Badge bg={statusProps.bg} text={statusProps.text}>
                          {statusProps.label}
                        </Badge>
                      </div>

                      <div className="text-muted small">
                        <strong>{post.club_name}</strong> ·{' '}
                        <code>/{post.slug}</code>
                        {post.campus_name ? ` · ${post.campus_name}` : ''}
                        {post.category_name ? ` · ${post.category_name}` : ''}
                      </div>

                      {post.type === 'event' && (
                        <div className="text-muted small mt-1">
                          {post.starts_at
                            ? new Date(post.starts_at).toLocaleString()
                            : ''}
                          {post.venue ? ` · ${post.venue}` : ''}
                        </div>
                      )}
                    </div>

                    <div className="d-flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline-secondary"
                        disabled={isBusy || editingPostId === post.id}
                        onClick={() => onEdit(post)}
                      >
                        {editingPostId === post.id ? 'Editing' : 'Edit'}
                        <span className="visually-hidden"> {post.title}</span>
                      </Button>

                      {canSubmit && (
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          disabled={isBusy}
                          onClick={() => handleSubmitForApproval(post)}
                        >
                          {isBusy ? 'Submitting...' : 'Submit for approval'}
                          <span className="visually-hidden">
                            {' '}
                            {post.title}
                          </span>
                        </Button>
                      )}
                    </div>
                  </div>

                  {post.status === 'rejected' && post.rejection_reason && (
                    <Alert
                      variant="danger"
                      className="py-2 px-3 small mt-2 mb-0"
                    >
                      <strong>Rejection reason:</strong> {post.rejection_reason}
                    </Alert>
                  )}
                </ListGroup.Item>
              );
            })}
          </ListGroup>
        )}
      </Card.Body>
    </Card>
  );
}
