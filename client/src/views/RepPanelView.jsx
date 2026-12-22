import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Modal, Spinner, Tab, Tabs } from "react-bootstrap";
import { apiFetch } from "../utils/api.js";
import CreatePostForm from "../components/rep/CreatePostForm.jsx";
import RepPostsList from "../components/rep/RepPostsList.jsx";
import AlbumManager from "../components/rep/AlbumManager.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

// Rep Panel (/rep, club reps only): create and edit posts, manage photo albums
export default function RepPanelView() {
  const { t } = useLanguage();
  // Everything the panel shows
  const [clubs, setClubs] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [albums, setAlbums] = useState([]);
  // The post form window: open or closed, and the post being edited (null = new post)
  const [showPostForm, setShowPostForm] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  // Green message after saving, e.g. "Post saved"
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load the panel's data with 5 requests at the same time.
  // Called when the page opens and again after every change.
  const loadData = useCallback(async () => {
    const [clubsRes, campusesRes, categoriesRes, postsRes, albumsRes] =
      // the requests run in parallel, so the page waits for the slowest one, not for all 5 one after another
      await Promise.all([
        apiFetch("/api/rep/clubs"),
        apiFetch("/api/campuses"),
        apiFetch("/api/categories"),
        apiFetch("/api/rep/posts"),
        apiFetch("/api/rep/albums"),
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
        if (!cancelled) setError(err.message || t("rep.loadError"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [loadData, t]);

  // Open the post form window, empty (post = null) or filled with a post
  function openPostForm(post) {
    setNotice(null);
    setEditingPost(post);
    setShowPostForm(true);
  }

  function closePostForm() {
    setShowPostForm(false);
    setEditingPost(null);
  }

  // After the form saved a post: close the window, show a message and reload
  async function handlePostSaved(post, wasEditing) {
    closePostForm();
    setNotice({
      key: wasEditing ? "rep.postUpdated" : "rep.postSaved",
      post,
    });
    await loadData();
  }

  // After a post was sent for approval: show a message and reload
  async function handlePostSubmitted(post) {
    setNotice({
      key: "rep.postSubmitted",
      post,
    });
    await loadData();
  }

  return (
    <div>
      <h1 className="mb-2">{t("rep.title")}</h1>
      {/* The clubs this rep manages, in one line */}
      {clubs.length > 0 && (
        <p className="text-muted mb-4">
          {t("rep.yourClubs")}{" "}
          {clubs
            .map((c) =>
              c.is_active ? c.name : `${c.name} (${t("status.inactive")})`,
            )
            .join(", ")}
        </p>
      )}

      {/* Loading → error → no clubs yet → the panel */}
      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted">
          <Spinner
            animation="border"
            size="sm"
            role="status"
            aria-hidden="true"
          />
          <span>{t("rep.loading")}</span>
        </div>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}

      {!loading && !error && clubs.length === 0 && (
        <Alert variant="info">{t("rep.noClubs")}</Alert>
      )}

      {!loading && !error && clubs.length > 0 && (
        <>
          {/* Two tabs: Posts and Albums */}
          <Tabs defaultActiveKey="posts" id="rep-panel-tabs">
            <Tab
              eventKey="posts"
              title={t("rep.postsTab", { count: posts.length })}
            >
              <div className="pt-3">
                <Button
                  type="button"
                  className="mb-3"
                  onClick={() => openPostForm(null)}
                >
                  {t("rep.newPostBtn")}
                </Button>

                {notice && (
                  <Alert variant="success" role="status" className="mb-3">
                    {t(notice.key, {
                      title: notice.post.title,
                      status: t(`status.${notice.post.status}`),
                    })}
                  </Alert>
                )}

                <RepPostsList
                  posts={posts}
                  showClub={clubs.length > 1}
                  onEdit={openPostForm}
                  onSubmitted={handlePostSubmitted}
                />
              </div>
            </Tab>

            <Tab
              eventKey="albums"
              title={t("rep.albumsTab", { count: albums.length })}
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

          {/* The create / edit post window */}
          <Modal show={showPostForm} onHide={closePostForm} size="lg">
            <Modal.Header closeButton>
              <Modal.Title as="h2" className="h5" id="post-modal-title">
                {editingPost
                  ? t("rep.formEditTitle")
                  : t("rep.formCreateTitle")}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <CreatePostForm
                clubs={clubs}
                campuses={campuses}
                categories={categories}
                editingPost={editingPost}
                onSaved={handlePostSaved}
                onCancel={closePostForm}
              />
            </Modal.Body>
          </Modal>
        </>
      )}
    </div>
  );
}
