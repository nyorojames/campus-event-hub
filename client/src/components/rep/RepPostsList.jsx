import { useState } from 'react';
import { Alert, Badge, Button, Card, ListGroup } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';

function getStatusBadgeProps(status, t) {
  switch (status) {
    case 'published':
      return { bg: 'success', label: t('status.published') };
    case 'pending':
      return { bg: 'warning', text: 'dark', label: t('status.pending') };
    case 'rejected':
      return { bg: 'danger', label: t('status.rejected') };
    default:
      return { bg: 'secondary', label: t('status.draft') };
  }
}

export default function RepPostsList({
  posts,
  editingPostId,
  onEdit,
  onSubmitted,
}) {
  const { locale, t } = useLanguage();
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
        setError(data.error || t('app.serverError'));
        return;
      }

      await onSubmitted?.(data.post);
    } catch {
      setError(t('app.serverError'));
    } finally {
      setBusyPostId(null);
    }
  }

  return (
    <Card className="shadow-sm mt-4">
      <Card.Body>
        <h2 className="h5 mb-3">
          {t('rep.postsHeading', { count: posts.length })}
        </h2>

        {error && (
          <Alert variant="danger" role="alert">
            {error}
          </Alert>
        )}

        {posts.length === 0 ? (
          <p className="text-muted mb-0">{t('rep.noPosts')}</p>
        ) : (
          <ListGroup variant="flush">
            {posts.map((post) => {
              const statusProps = getStatusBadgeProps(post.status, t);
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

                      <div className="text-muted small">
                        <strong>{post.club_name}</strong> &middot;{' '}
                        <code>/{post.slug}</code>
                        {post.campus_name ? ` · ${post.campus_name}` : ''}
                        {post.category_name ? ` · ${post.category_name}` : ''}
                      </div>

                      {post.type === 'event' && (
                        <div className="text-muted small mt-1">
                          {post.starts_at
                            ? new Date(post.starts_at).toLocaleString(locale)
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
                        {editingPostId === post.id
                          ? t('common.editing')
                          : t('common.edit')}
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
