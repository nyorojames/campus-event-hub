import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, ListGroup, Spinner, Tab, Tabs } from 'react-bootstrap';
import { apiFetch } from '../utils/api.js';
import CreatePostForm from '../components/rep/CreatePostForm.jsx';
import RepPostsList from '../components/rep/RepPostsList.jsx';
import AlbumManager from '../components/rep/AlbumManager.jsx';
import { useLanguage } from '../i18n/LanguageContext.jsx';

// role ('club_rep' or 'admin') comes from App, which already knows who is logged in
// Rep Panel (/rep): create and edit posts, manage photo albums
export default function RepPanelView({ role }) {
  const { t } = useLanguage();
  // Everything the panel shows
  const [clubs, setClubs] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [albums, setAlbums] = useState([]);
  // The post being edited (null = the form creates a new post)
  const [editingPost, setEditingPost] = useState(null);
  // Green message after saving, e.g. "Post saved"
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load the panel's data with 5 requests at the same time.
  // Called when the page opens and again after every change.
  const loadData = useCallback(async () => {
    const [clubsRes, campusesRes, categoriesRes, postsRes, albumsRes] =
      await Promise.all([
        apiFetch('/api/rep/clubs'),
        apiFetch('/api/campuses'),
        apiFetch('/api/categories'),
        apiFetch('/api/rep/posts'),
        apiFetch('/api/rep/albums'),
      ]);
    const [clubsData, campusesData, categoriesData, postsData, albumsData] =
      await Promise.all([
        clubsRes.json(),
        campusesRes.json(),
        categoriesRes.json(),
        postsRes.json(),
        albumsRes.json(),
      ]);

    if (!clubsRes.ok) {
      throw new Error(clubsData.error || `HTTP ${clubsRes.status}`);
    }
    if (!postsRes.ok) {
      throw new Error(postsData.error || `HTTP ${postsRes.status}`);
    }
    if (!albumsRes.ok) {
      throw new Error(albumsData.error || `HTTP ${albumsRes.status}`);
    }

    setClubs(clubsData.clubs || []);
    setCampuses(campusesData.campuses || []);
    setCategories(categoriesData.categories || []);
    setPosts(postsData.posts || []);
    setAlbums(albumsData.albums || []);
  }, []);

  // Load the data once, when the page opens
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await loadData();
      } catch (err) {
        if (!cancelled) setError(err.message || t('rep.loadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [loadData, t]);

  // After the form saved a post: show a message and reload
  async function handlePostSaved(post, wasEditing) {
    setEditingPost(null);
    setNotice({
      key: wasEditing ? 'rep.postUpdated' : 'rep.postSaved',
      post,
    });
    await loadData();
  }

  // After a post was sent for approval: show a message and reload
  async function handlePostSubmitted(post) {
    setEditingPost(null);
    setNotice({
      key: 'rep.postSubmitted',
      post,
    });
    await loadData();
  }

  return (
    <div>
      {/* Admins reach this page from the admin bar, so it uses the same name there */}
      <h1 className="mb-2">
        {role === 'admin' ? t('admin.nav.posts') : t('rep.title')}
      </h1>
      <p className="text-muted mb-4">
        {role === 'admin' ? t('rep.adminSubtitle') : t('rep.repSubtitle')}
      </p>

      {/* Loading → error → no clubs yet → the panel */}
      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted">
          <Spinner animation="border" size="sm" role="status" aria-hidden="true" />
          <span>{t('rep.loading')}</span>
        </div>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && clubs.length === 0 && (
        <Alert variant="info">{t('rep.noClubs')}</Alert>
      )}

      {!loading && !error && clubs.length > 0 && (
        <>
          {/* A rep sees the clubs they manage (admins see all clubs on their clubs page) */}
          {role !== 'admin' && (
            <ListGroup className="mb-4">
              {clubs.map((club) => (
                <ListGroup.Item
                  key={club.id}
                  className="d-flex justify-content-between align-items-center"
                >
                  <strong>{club.name}</strong>
                  <Badge bg={club.is_active ? 'success' : 'secondary'}>
                    {club.is_active ? t('status.active') : t('status.inactive')}
                  </Badge>
                </ListGroup.Item>
              ))}
            </ListGroup>
          )}

          {/* Two tabs: Posts and Albums */}
          <Tabs defaultActiveKey="posts" id="rep-panel-tabs">
            <Tab eventKey="posts" title={t('rep.postsTab', { count: posts.length })}>
              <div className="pt-3">
                {notice && (
                  <Alert variant="success" role="status" className="mb-3">
                    {t(notice.key, {
                      title: notice.post.title,
                      status: t(`status.${notice.post.status}`),
                      slug: notice.post.slug,
                    })}
                  </Alert>
                )}

                <CreatePostForm
                  clubs={clubs}
                  campuses={campuses}
                  categories={categories}
                  editingPost={editingPost}
                  onSaved={handlePostSaved}
                  onCancelEdit={() => setEditingPost(null)}
                />

                <RepPostsList
                  posts={posts}
                  editingPostId={editingPost?.id}
                  onEdit={(post) => {
                    setNotice(null);
                    setEditingPost(post);
                  }}
                  onSubmitted={handlePostSubmitted}
                />
              </div>
            </Tab>

            <Tab
              eventKey="albums"
              title={t('rep.albumsTab', { count: albums.length })}
            >
              <div className="pt-3">
                <AlbumManager
                  clubs={clubs}
                  posts={posts}
                  albums={albums}
                  onChanged={loadData}
                />
              </div>
            </Tab>
          </Tabs>
        </>
      )}
    </div>
  );
}
