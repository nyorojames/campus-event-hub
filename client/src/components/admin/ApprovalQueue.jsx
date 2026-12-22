import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Form, Modal, Spinner, Table } from 'react-bootstrap';
import { apiFetch } from '../../utils/api.js';
import { useLanguage } from '../../i18n/LanguageContext.jsx';
import { formatDateTime } from '../../utils/format.js';

// "Onay Kuyruğu": the posts reps sent for approval.
// The flow: the list → "İncele" opens one post → "Onayla ve yayınla" makes it public,
// or "Reddet" asks for a reason and sends it back to the rep.
// onChanged: tells App to refresh the number on the admin bar.
export default function ApprovalQueue({ onChanged }) {
  const { locale, t } = useLanguage();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');

  // The post open in the window (null = closed)
  const [selectedId, setSelectedId] = useState(null);
  // false = the two choices; true = the reject reason form
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const selectedPost = posts.find((p) => p.id === selectedId) || null;

  // Get the pending posts (oldest first)
  const fetchPosts = useCallback(async () => {
    const res = await apiFetch('/api/admin/posts');
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data.posts || [];
  }, []);

  // Load the list once, when the page opens
  useEffect(() => {
    let cancelled = false;

    fetchPosts()
      .then((loaded) => {
        if (!cancelled) setPosts(loaded);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || t('app.serverError'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchPosts, t]);

  function openPost(post) {
    setNotice('');
    setActionError('');
    setRejecting(false);
    setReason('');
    setSelectedId(post.id);
  }

  // Send approve or reject. On success: close the window, show a message,
  // reload the list and the number on the admin bar.
  // The address bar does not change: apiFetch sends a POST in the background
  // (see it in DevTools → Network), only the data on the page changes.
  async function sendDecision(url, options, successText) {
    setActionError('');
    setBusy(true);

    try {
      const res = await apiFetch(url, { method: 'POST', ...options });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || t('app.serverError'));
        return;
      }

      setSelectedId(null);
      setNotice(successText);
      setPosts(await fetchPosts());
      onChanged();
    } catch {
      setActionError(t('app.serverError'));
    } finally {
      setBusy(false);
    }
  }

  // Approve → the post becomes public.
  // Asks "are you sure?" first; Cancel stops here and nothing is sent.
  function handleApprove() {
    const question = t('admin.approval.confirmApprove', {
      title: selectedPost.title,
      type: typeLabel(selectedPost),
    });
    if (!window.confirm(question)) return;

    // POST /api/admin/posts/:postId/approve
    sendDecision(
      `/api/admin/posts/${selectedPost.id}/approve`,
      {},
      t('admin.approval.approvedMsg', { title: selectedPost.title })
    );
  }

  // Reject with the reason; the rep sees it in the club panel.
  // Asks "are you sure?" first; Cancel keeps the form and the reason.
  function handleReject(e) {
    e.preventDefault();
    const question = t('admin.approval.confirmReject', {
      title: selectedPost.title,
      type: typeLabel(selectedPost),
    });
    if (!window.confirm(question)) return;

    // POST /api/admin/posts/:postId/reject, with { reason } in the body
    sendDecision(
      `/api/admin/posts/${selectedPost.id}/reject`,
      {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim() }),
      },
      t('admin.approval.rejectedMsg', { title: selectedPost.title })
    );
  }

  function typeLabel(post) {
    return post.type === 'event' ? t('rep.typeEvent') : t('rep.typeAnnouncement');
  }

  return (
    <div>
      {/* How the queue works, in three steps */}
      <ol className="small text-muted ps-3 mb-4">
        <li>{t('admin.approval.step1')}</li>
        <li>{t('admin.approval.step2')}</li>
        <li>{t('admin.approval.step3')}</li>
      </ol>

      {notice && (
        <Alert variant="success" role="status">
          {notice}
        </Alert>
      )}

      {/* Loading → error → empty → the list */}
      {loading ? (
        <div className="d-flex align-items-center gap-2 text-muted my-3">
          <Spinner animation="border" size="sm" role="status" aria-hidden="true" />
          <span>{t('admin.approval.loading')}</span>
        </div>
      ) : loadError ? (
        <Alert variant="danger" role="alert">
          {loadError}
        </Alert>
      ) : posts.length === 0 ? (
        <Alert variant="info">{t('admin.approval.empty')}</Alert>
      ) : (
        <Table hover className="align-middle bg-white border">
          <thead>
            <tr>
              <th scope="col">{t('admin.approval.colPost')}</th>
              <th scope="col" className="d-none d-md-table-cell">
                {t('admin.approval.club')}
              </th>
              <th scope="col">
                <span className="visually-hidden">{t('common.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <th scope="row">
                  <div className="fw-semibold">{post.title}</div>
                  <Badge bg="info" text="dark">
                    {typeLabel(post)}
                  </Badge>
                </th>
                <td className="d-none d-md-table-cell">{post.club_name}</td>
                <td className="text-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => openPost(post)}
                  >
                    {t('admin.approval.review')}
                    <span className="visually-hidden"> {post.title}</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {/* The "İncele" window: the whole post, then the decision */}
      <Modal show={selectedPost !== null} onHide={() => setSelectedId(null)} size="lg">
        {selectedPost && (
          <>
            <Modal.Header closeButton>
              <Modal.Title as="h2" className="h5">
                {selectedPost.title}{' '}
                <Badge bg="info" text="dark" className="align-middle">
                  {typeLabel(selectedPost)}
                </Badge>
              </Modal.Title>
            </Modal.Header>

            <Modal.Body>
              {/* Who sent it, and where/when (date and venue for events only) */}
              <dl className="row small mb-3">
                <dt className="col-sm-3">{t('admin.approval.club')}</dt>
                <dd className="col-sm-9">{selectedPost.club_name}</dd>
                <dt className="col-sm-3">{t('admin.approval.author')}</dt>
                <dd className="col-sm-9">{selectedPost.author_name}</dd>
                <dt className="col-sm-3">{t('admin.approval.campus')}</dt>
                <dd className="col-sm-9">{selectedPost.campus_name || '—'}</dd>
                <dt className="col-sm-3">{t('admin.approval.category')}</dt>
                <dd className="col-sm-9">{selectedPost.category_name || '—'}</dd>
                {selectedPost.type === 'event' && (
                  <>
                    <dt className="col-sm-3">{t('admin.approval.when')}</dt>
                    <dd className="col-sm-9">
                      {formatDateTime(selectedPost.starts_at, locale)}
                      {selectedPost.venue ? ` · ${selectedPost.venue}` : ''}
                    </dd>
                  </>
                )}
              </dl>

              <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>
                {selectedPost.body}
              </p>
            </Modal.Body>

            <Modal.Footer className="d-block">
              {actionError && (
                <Alert variant="danger" role="alert">
                  {actionError}
                </Alert>
              )}

              {!rejecting ? (
                // Step 1: the two choices
                <div className="d-flex flex-wrap justify-content-end gap-2">
                  <Button
                    type="button"
                    variant="outline-danger"
                    disabled={busy}
                    onClick={() => setRejecting(true)}
                  >
                    {t('admin.approval.reject')}
                  </Button>
                  <Button
                    type="button"
                    variant="success"
                    disabled={busy}
                    onClick={handleApprove}
                  >
                    {busy ? t('admin.approval.working') : t('admin.approval.approve')}
                  </Button>
                </div>
              ) : (
                // Step 2 (only after "Reddet"): the reason the rep will see
                <Form onSubmit={handleReject}>
                  <Form.Group controlId="reject-reason" className="mb-2">
                    <Form.Label className="fw-semibold">
                      {t('admin.approval.reasonLabel')}
                    </Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      required
                      minLength={5}
                      maxLength={500}
                      autoFocus
                      placeholder={t('admin.approval.reasonPlaceholder')}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                    <Form.Text>{t('admin.approval.reasonHint')}</Form.Text>
                  </Form.Group>
                  <div className="d-flex flex-wrap justify-content-end gap-2">
                    <Button
                      type="button"
                      variant="outline-secondary"
                      disabled={busy}
                      onClick={() => setRejecting(false)}
                    >
                      {t('admin.approval.back')}
                    </Button>
                    <Button type="submit" variant="danger" disabled={busy}>
                      {busy ? t('admin.approval.working') : t('admin.approval.rejectSend')}
                    </Button>
                  </div>
                </Form>
              )}
            </Modal.Footer>
          </>
        )}
      </Modal>
    </div>
  );
}
