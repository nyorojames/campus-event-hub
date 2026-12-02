import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Spinner } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';

const STATUS_FILTERS = [
  { value: 'pending', label: 'Pending' },
  { value: 'published', label: 'Published' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'draft', label: 'Draft' },
  { value: 'all', label: 'All' },
];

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

export default function ApprovalQueue({ onChanged }) {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyPostId, setBusyPostId] = useState(null);
  const [rejectReasonByPost, setRejectReasonByPost] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchPosts = useCallback(async (statusValue) => {
    const res = await apiFetch(
      `/api/admin/posts?status=${encodeURIComponent(statusValue)}`
    );
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data.posts || [];
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchPosts(statusFilter)
      .then((loaded) => {
        if (!cancelled) {
          setPosts(loaded);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Could not load posts');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [statusFilter, fetchPosts]);

  async function refreshAll() {
    const [loaded] = await Promise.all([
      fetchPosts(statusFilter),
      onChanged?.(),
    ]);
    setPosts(loaded);
  }

  async function handleApprove(post) {
    setError('');
    setNotice('');
    setBusyPostId(post.id);

    try {
      const res = await apiFetch(`/api/admin/posts/${post.id}/approve`, {
        method: 'POST',
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not approve post');
        return;
      }

      setNotice(`Approved "${post.title}" (now published).`);
      await refreshAll();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusyPostId(null);
    }
  }

  async function handleReject(e, post) {
    e.preventDefault();
    setError('');
    setNotice('');
    const reason = (rejectReasonByPost[post.id] || '').trim();
    setBusyPostId(post.id);

    try {
      const res = await apiFetch(`/api/admin/posts/${post.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Could not reject post');
        return;
      }

      setRejectReasonByPost((prev) => ({ ...prev, [post.id]: '' }));
      setNotice(`Rejected "${post.title}".`);
      await refreshAll();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusyPostId(null);
    }
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 className="h5 mb-0">Post Approval Queue</h2>

        <div
          className="d-flex flex-wrap gap-2"
          role="group"
          aria-label="Filter posts by status"
        >
          {STATUS_FILTERS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={active ? 'primary' : 'outline-primary'}
                aria-pressed={active}
                onClick={() => {
                  setNotice('');
                  setStatusFilter(opt.value);
                }}
              >
                {opt.label}
              </Button>
            );
          })}
        </div>
      </div>

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {notice && (
        <Alert variant="success" role="status">
          {notice}
        </Alert>
      )}

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted my-3">
          <Spinner animation="border" size="sm" role="status" aria-hidden="true" />
          <span>Loading posts...</span>
        </div>
      )}

      {!loading && !error && posts.length === 0 && (
        <Alert variant="info">No posts in this status.</Alert>
      )}

      {!loading && !error && posts.length > 0 && (
        <div className="d-flex flex-column gap-3">
          {posts.map((post) => {
            const statusProps = getStatusBadgeProps(post.status);
            const isBusy = busyPostId === post.id;
            const reasonInputId = `reject-reason-${post.id}`;

            return (
              <Card key={post.id} as="article" className="shadow-sm">
                <Card.Body>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <h3 className="h5 mb-0">{post.title}</h3>
                    <Badge bg="info" text="dark">
                      {post.type === 'event' ? 'Event' : 'Announcement'}
                    </Badge>
                    <Badge bg={statusProps.bg} text={statusProps.text}>
                      {statusProps.label}
                    </Badge>
                  </div>

                  <div className="text-muted small mb-2">
                    <strong>{post.club_name}</strong> · by {post.author_name} ·{' '}
                    <code>/{post.slug}</code>
                    {post.campus_name ? ` · ${post.campus_name}` : ''}
                    {post.category_name ? ` · ${post.category_name}` : ''}
                  </div>

                  {post.type === 'event' && (
                    <div className="d-flex flex-wrap align-items-center gap-2 small mb-2">
                      <span>
                        {post.starts_at
                          ? new Date(post.starts_at).toLocaleString()
                          : ''}
                        {post.venue ? ` · ${post.venue}` : ''}
                      </span>
                      <Badge
                        bg={
                          post.open_to_non_members ? 'light' : 'secondary'
                        }
                        text={post.open_to_non_members ? 'dark' : undefined}
                        className={
                          post.open_to_non_members ? 'border' : undefined
                        }
                      >
                        {post.open_to_non_members
                          ? 'Open to non-members'
                          : 'Members only'}
                      </Badge>
                    </div>
                  )}

                  <p className="mb-3" style={{ whiteSpace: 'pre-line' }}>
                    {post.body}
                  </p>

                  {post.reviewer_name && (
                    <div className="text-muted small mb-2">
                      Reviewed by {post.reviewer_name}
                    </div>
                  )}

                  {post.status === 'rejected' && post.rejection_reason && (
                    <Alert
                      variant="danger"
                      className="py-2 px-3 small mb-2"
                    >
                      <strong>Rejection reason:</strong> {post.rejection_reason}
                    </Alert>
                  )}

                  {post.status === 'pending' && (
                    <div className="border-top pt-3 d-flex flex-wrap align-items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="success"
                        disabled={isBusy}
                        onClick={() => handleApprove(post)}
                      >
                        {isBusy ? 'Working...' : 'Approve'}
                        <span className="visually-hidden"> {post.title}</span>
                      </Button>

                      <Form
                        onSubmit={(e) => handleReject(e, post)}
                        className="d-flex flex-wrap gap-2 flex-grow-1"
                      >
                        <label
                          htmlFor={reasonInputId}
                          className="visually-hidden"
                        >
                          Rejection reason for {post.title}
                        </label>
                        <Form.Control
                          id={reasonInputId}
                          size="sm"
                          type="text"
                          name="reason"
                          required
                          minLength={5}
                          maxLength={500}
                          placeholder="Rejection reason (min 5 characters)..."
                          style={{ maxWidth: '380px' }}
                          value={rejectReasonByPost[post.id] || ''}
                          onChange={(e) =>
                            setRejectReasonByPost((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant="outline-danger"
                          disabled={isBusy}
                        >
                          Reject
                          <span className="visually-hidden">
                            {' '}
                            {post.title}
                          </span>
                        </Button>
                      </Form>
                    </div>
                  )}
                </Card.Body>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
