import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, ListGroup, Spinner, Tab, Tabs } from 'react-bootstrap';
import { apiFetch } from '../utils/api.js';
import CreatePostForm from '../components/rep/CreatePostForm.jsx';
import RepPostsList from '../components/rep/RepPostsList.jsx';
import AlbumManager from '../components/rep/AlbumManager.jsx';

export default function RepPanelView() {
  const [clubs, setClubs] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [role, setRole] = useState('');
  const [editingPost, setEditingPost] = useState(null);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
    setRole(clubsData.role || '');
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await loadData();
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load managed clubs');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  async function handlePostSaved(post, wasEditing) {
    setEditingPost(null);
    setNotice({
      verb: wasEditing ? 'Updated' : 'Saved',
      post,
    });
    await loadData();
  }

  async function handlePostSubmitted(post) {
    setEditingPost(null);
    setNotice({
      verb: 'Submitted',
      post,
    });
    await loadData();
  }

  return (
    <div>
      <h1 className="mb-2">Club Panel</h1>
      <p className="text-muted mb-4">
        {role === 'admin'
          ? 'Viewing all clubs as an administrator.'
          : 'Clubs assigned to your account.'}
      </p>

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted">
          <Spinner animation="border" size="sm" role="status" aria-hidden="true" />
          <span>Loading clubs...</span>
        </div>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && clubs.length === 0 && (
        <Alert variant="info">
          No clubs are assigned to your account yet.
        </Alert>
      )}

      {!loading && !error && clubs.length > 0 && (
        <>
          <ListGroup>
            {clubs.map((club) => (
              <ListGroup.Item
                key={club.id}
                className="d-flex justify-content-between align-items-center"
              >
                <div>
                  <strong>{club.name}</strong>
                  <div className="text-muted small">/{club.slug}</div>
                </div>
                <Badge bg={club.is_active ? 'success' : 'secondary'}>
                  {club.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </ListGroup.Item>
            ))}
          </ListGroup>

          <Tabs defaultActiveKey="posts" id="rep-panel-tabs" className="mt-4">
            <Tab eventKey="posts" title={`Posts (${posts.length})`}>
              <div className="pt-3">
                {notice && (
                  <Alert variant="success" role="status" className="mb-3">
                    {notice.verb} <strong>{notice.post.title}</strong> as{' '}
                    <Badge
                      bg={notice.post.status === 'pending' ? 'warning' : 'secondary'}
                      text={notice.post.status === 'pending' ? 'dark' : undefined}
                    >
                      {notice.post.status}
                    </Badge>{' '}
                    with slug <code>/{notice.post.slug}</code>.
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

            <Tab eventKey="albums" title={`Photo Albums (${albums.length})`}>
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
