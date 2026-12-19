import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Button, Card, Form, ListGroup } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';
import { getStatusBadgeProps } from '../../utils/format.js';

const STATUSES = ['draft', 'pending', 'rejected', 'published'];
// List order: posts that need the rep first (rejected, draft), then waiting, then live
const ACTION_ORDER = { rejected: 0, draft: 1, pending: 2, published: 3 };

// Rep Panel list of my posts: title, type, status and the buttons.
// The other details (campus, date, venue...) are in the edit form.
// showClub: the club name is only shown to reps of more than one club.
export default function RepPostsList({ posts, showClub, onEdit, onSubmitted }) {
  const { t } = useLanguage();
  const [busyPostId, setBusyPostId] = useState(null);
  const [error, setError] = useState('');
  // 'all' or one status, to find the posts that need something
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered =
    statusFilter === 'all' ? posts : posts.filter((p) => p.status === statusFilter);
  // A copy ([...]) is sorted, so the posts prop itself is not changed
  const shownPosts = [...filtered].sort(
    (a, b) => ACTION_ORDER[a.status] - ACTION_ORDER[b.status]
  );

  // Send a draft or rejected post to the admin
  async function handleSubmitForApproval(post) {
    setError('');
    setBusyPostId(post.id);

    try {
      const res = await apiFetch(`/api/posts/${post.id}/submit`, {
        method: 'POST',
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || t('app.serverError'));
        return;
      }

      await onSubmitted(data.post);
    } catch {
      setError(t('app.serverError'));
    } finally {
      setBusyPostId(null);
    }
  }

  return (
    <Card className="shadow-sm">
      <Card.Body>
        {/* How a post goes from draft to the public site */}
        <ol className="small text-muted ps-3 mb-3">
          <li>{t('rep.step1')}</li>
          <li>{t('rep.step2')}</li>
          <li>{t('rep.step3')}</li>
        </ol>

        {/* Filter by status, with how many posts each has */}
        {posts.length > 0 && (
          <Form.Select
            size="sm"
            className="mb-2"
            style={{ maxWidth: '240px' }}
            aria-label={t('rep.statusFilter')}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">
              {t('rep.allStatuses')} ({posts.length})
            </option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`status.${status}`)} (
                {posts.filter((p) => p.status === status).length})
              </option>
            ))}
          </Form.Select>
        )}

        {error && (
          <Alert variant="danger" role="alert">
            {error}
          </Alert>
        )}

        {posts.length === 0 ? (
          <p className="text-muted mb-0">{t('rep.noPosts')}</p>
        ) : shownPosts.length === 0 ? (
          <p className="text-muted mb-0">{t('rep.noPostsWithStatus')}</p>
        ) : (
          <ListGroup variant="flush">
            {shownPosts.map((post) => {
              const statusProps = getStatusBadgeProps(post.status, t);
              // Only drafts and rejected posts can be sent for approval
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
                          {post.type === 'event'
                            ? t('rep.typeEvent')
                            : t('rep.typeAnnouncement')}
                        </Badge>
                        <Badge bg={statusProps.bg} text={statusProps.text}>
                          {statusProps.label}
                        </Badge>
                      </div>

                      {showClub && (
                        <div className="text-muted small">{post.club_name}</div>
                      )}
                    </div>

                    <div className="d-flex flex-wrap gap-2">
                      {/* Published posts: open the public page students see */}
                      {post.status === 'published' && (
                        <Link
                          className="btn btn-sm btn-outline-primary"
                          title={t('rep.viewLiveHint')}
                          to={`/${post.type === 'event' ? 'events' : 'announcements'}/${post.slug}`}
                        >
                          {t('rep.viewOnSite')}
                          <span className="visually-hidden"> {post.title}</span>
                        </Link>
                      )}

                      <Button
                        type="button"
                        size="sm"
                        variant="outline-secondary"
                        disabled={isBusy}
                        onClick={() => onEdit(post)}
                      >
                        {t('common.edit')}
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
                          {isBusy
                            ? t('rep.submitting')
                            : t('rep.submitForApproval')}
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
                      <strong>{t('rep.rejectionReasonLabel')}</strong>{' '}
                      {post.rejection_reason}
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
