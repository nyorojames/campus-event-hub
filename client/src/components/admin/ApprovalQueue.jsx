import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Spinner } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';
import { getStatusBadgeProps } from '../../utils/format.js';

// The status filter buttons
const STATUS_VALUES = ['pending', 'published', 'rejected', 'draft', 'all'];

// Admin "Onay Kuyruğu": approve or reject posts sent by reps
export default function ApprovalQueue({ onChanged }) {
  const { locale, t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState('pending');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  // The post whose button was just clicked (its buttons are disabled meanwhile)
  const [busyPostId, setBusyPostId] = useState(null);
  // What the admin typed as the reject reason, per post: { postId: "reason" }
  const [rejectReasonByPost, setRejectReasonByPost] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Get the posts with one status (pending, published, ...)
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

  // Load the list again when the status filter changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchPosts(statusFilter)
      .then((loaded) => {
        if (!cancelled) setPosts(loaded);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || t('app.serverError'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [statusFilter, fetchPosts, t]);

  // Reload the list and the admin counts after an approve/reject
  async function refreshAll() {
    const [loaded] = await Promise.all([
      fetchPosts(statusFilter),
      onChanged(), // AdminView reloads its counts (the queue badge)
    ]);
    setPosts(loaded);
  }

  // Approve → the post becomes public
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
        setError(data.error || t('app.serverError'));
        return;
      }

      setNotice(t('admin.approval.approvedMsg', { title: post.title }));
      await refreshAll();
    } catch {
      setError(t('app.serverError'));
    } finally {
      setBusyPostId(null);
    }
  }

  // Reject with the typed reason; the rep sees it in the Rep Panel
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
        setError(data.error || t('app.serverError'));
        return;
      }

      setRejectReasonByPost((prev) => ({ ...prev, [post.id]: '' }));
      setNotice(t('admin.approval.rejectedMsg', { title: post.title }));
      await refreshAll();
    } catch {
      setError(t('app.serverError'));
    } finally {
      setBusyPostId(null);
    }
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 className="h5 mb-0">{t('admin.approval.heading')}</h2>

        <div
          className="d-flex flex-wrap gap-2"
          role="group"
          aria-label={t('admin.approval.filterAria')}
        >
          {STATUS_VALUES.map((val) => {
            const active = statusFilter === val;
            const label =
              val === 'all' ? t('admin.approval.all') : t(`status.${val}`);
            return (
              <Button
                key={val}
                type="button"
                size="sm"
                variant={active ? 'primary' : 'outline-primary'}
                aria-pressed={active}
                onClick={() => {
                  setNotice('');
                  setStatusFilter(val);
                }}
              >
                {label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Messages, then loading → empty → the list of posts */}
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
          <span>{t('admin.approval.loading')}</span>
        </div>
      )}

      {!loading && !error && posts.length === 0 && (
        <Alert variant="info">{t('admin.approval.empty')}</Alert>
      )}

      {!loading && !error && posts.length > 0 && (
        <div className="d-flex flex-column gap-3">
          {posts.map((post) => {
            const statusProps = getStatusBadgeProps(post.status, t);
            const isBusy = busyPostId === post.id;
            const reasonInputId = `reject-reason-${post.id}`;

            return (
              <Card key={post.id} as="article" className="shadow-sm">
                <Card.Body>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <h3 className="h5 mb-0">{post.title}</h3>
                    <Badge bg="info" text="dark">
                      {post.type === 'event'
                        ? t('rep.typeEvent')
                        : t('rep.typeAnnouncement')}
                    </Badge>
                    <Badge bg={statusProps.bg} text={statusProps.text}>
                      {statusProps.label}
                    </Badge>
                  </div>

                  <div className="text-muted small mb-2">
                    <strong>{post.club_name}</strong> &middot;{' '}
                    {t('admin.approval.by')} {post.author_name} &middot;{' '}
                    <code>/{post.slug}</code>
                    {post.campus_name ? ` · ${post.campus_name}` : ''}
                    {post.category_name ? ` · ${post.category_name}` : ''}
                  </div>

                  {post.type === 'event' && (
                    <div className="d-flex flex-wrap align-items-center gap-2 small mb-2">
                      <span>
                        {post.starts_at
                          ? new Date(post.starts_at).toLocaleString(locale)
                          : ''}
                        {post.venue ? ` · ${post.venue}` : ''}
                      </span>
                      <Badge
                        bg={post.open_to_non_members ? 'light' : 'secondary'}
                        text={post.open_to_non_members ? 'dark' : undefined}
                        className={
                          post.open_to_non_members ? 'border' : undefined
                        }
                      >
                        {post.open_to_non_members
                          ? t('common.openToAll')
                          : t('common.membersOnly')}
                      </Badge>
                    </div>
                  )}

                  <p className="mb-3" style={{ whiteSpace: 'pre-line' }}>
                    {post.body}
                  </p>

                  {post.reviewer_name && (
                    <div className="text-muted small mb-2">
                      {t('admin.approval.reviewedBy')} {post.reviewer_name}
                    </div>
                  )}

                  {post.status === 'rejected' && post.rejection_reason && (
                    <Alert
                      variant="danger"
                      className="py-2 px-3 small mb-2"
                    >
                      <strong>{t('rep.rejectionReasonLabel')}</strong>{' '}
                      {post.rejection_reason}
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
                        {isBusy
                          ? t('admin.approval.working')
                          : t('admin.approval.approve')}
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
                          {t('admin.approval.reasonAria', { title: post.title })}
                        </label>
                        <Form.Control
                          id={reasonInputId}
                          size="sm"
                          type="text"
                          name="reason"
                          required
                          minLength={5}
                          maxLength={500}
                          placeholder={t('admin.approval.reasonPlaceholder')}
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
                          {t('admin.approval.reject')}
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
