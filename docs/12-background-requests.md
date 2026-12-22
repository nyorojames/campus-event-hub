# 12 — Background Requests (How the Page Talks to the Server)

## 1. Overview (What & Why)
The address bar shows the **page** you are on (React Router decides which component to show). It does **not** show the requests the page sends.

Every page talks to the server with **background requests**: `apiFetch()` sends them with `fetch`, the server answers with JSON, and React puts the answer in state and redraws part of the page. The address bar stays the same.

| | Clicking a link | Clicking a button like "Onayla" |
| --- | --- | --- |
| What happens | React Router shows another page | `apiFetch` sends a request in the background |
| Address bar | Changes | Stays the same |
| What changes | The whole page | Only part of it (a message, a list, a window) |
| Where you see it | The address bar | DevTools → Network → Fetch/XHR |

**Rule of thumb:** something you would bookmark, share or return to with Back is a *page* and gets its own address (`/events/ballica-bahar-hackathonu-2026`, `/admin/users`). An *action* (approve, save, delete) is a background request, because repeating it with Back or a refresh would be wrong.

---

## 2. Every Request Has 5 Parts

| Part | Question it answers | Example (Reject) |
| --- | --- | --- |
| **Method** | What kind of action? | `POST` |
| **URL** | What is it about? | `/api/admin/posts/55/reject` |
| **Body** | What data is sent with it? | `{ "reason": "Tarih eksik" }` |
| **Status** | Did it work? | `200` |
| **Response** | What came back? | `{ "post": { ... } }` |

### Methods (the verb)
| Method | Meaning | Examples in this project |
| --- | --- | --- |
| `GET` | Read; changes nothing | Load events, clubs, the approval queue |
| `POST` | Create, or do an action | Log in, new post, approve, reject, save an event |
| `PUT` | Edit a whole item | Edit a post, a club, a category |
| `PATCH` | Change one field | A user's role, an album title, a photo caption |
| `DELETE` | Remove | Delete a club, a photo; unsave an event |

### Status codes (the result)
| Code | Meaning | Where it comes from |
| --- | --- | --- |
| `200` / `201` | Worked (`201` = something was created: register, new album, uploaded photos) | The controller |
| `400` | The data was wrong | `handleValidationErrors` (express-validator) |
| `401` | Not logged in | `requireLogin` |
| `403` | Not allowed (wrong role, not your club, or a missing/wrong CSRF token) | `requireRole`, `requireClubOwnership`, `csrfErrorHandler` |
| `404` | Does not exist | The controller |
| `409` | Conflict (name already taken, post no longer pending) | The controller |
| `500` | Server error | The error handler at the end of `server/src/index.js` (Express 5 sends it any error thrown in an `async` controller) |

---

## 3. What a Request Looks Like in the Code

### In the browser (every `apiFetch` call has the same 4 steps)
```js
const res = await apiFetch('/api/...', { method: 'POST', body: ... }); // 1. send
const data = await res.json();                                          // 2. read the JSON answer
if (!res.ok) { setError(data.error); return; }                          // 3. failed → show the error
setSomething(data.something);                                           // 4. worked → state → React redraws
```

Steps 1–3 are so common that `api.js` has a short form, **`apiJson`**: it sends, reads the JSON, and **throws** the server's `error` message if the request failed. The page catches it and shows it:
```js
try {
  const data = await apiJson('/api/events');   // 1–3 in one line
  setEvents(data.events);                      // 4.
} catch (err) {
  setError(err.message);                       // the server's message, e.g. "Album not found"
}
```
Pages that must react to one status code use `apiFetch` itself, e.g. the detail pages check `res.status === 404` to show "not found".

**When it runs:**
- **When a page opens:** inside `useEffect`, to load the page's data (GET).
- **When the user clicks:** inside a handler such as `handleApprove` or `handleSubmit`, to change data (POST/PUT/PATCH/DELETE).

**What `apiFetch` (`client/src/utils/api.js`) adds by itself:**
- `credentials: 'include'`, so the browser sends the login cookie (`connect.sid`).
- For `POST`/`PUT`/`PATCH`/`DELETE` only: the `X-CSRF-Token` header. The first time, it gets the token from `GET /api/csrf-token` and keeps it. If the server answers with a bad-token error, it gets a new token and tries once more.

### On the server (the same path for every request)
```text
Vite proxy (5173 → 3000)
  → index.js middleware: helmet → express.json → cookieParser → sessionMiddleware
  → doubleCsrfProtection (only checks POST/PUT/PATCH/DELETE)
  → routes/*.js: requireLogin → requireRole / requireClubOwnership → validator → handleValidationErrors
  → controllers/*.js (HTTP: status codes, res.json)
  → services/*.js (Sequelize → PostgreSQL)
  → res.json(...) back the same way
  (any unexpected error on the way → the error handler at the end of index.js → 500 JSON)
```

**Why most controllers have no `try/catch`:** in Express 5, an error thrown inside an `async` controller (for example the database is down) goes to the error handler at the end of `index.js` by itself, which logs it and answers `500 { error: 'Internal server error' }`. Controllers only keep a `try/catch` when they answer a known error differently: a duplicate name → `409`, a missing club/campus/category → `400`, or a failed photo upload that must delete the files it already saved.

**How to find one:** search for the URL in `client/src` to find who sends it. The first part of the URL tells you the route file: `/api/admin/...` → `server/src/routes/adminRoutes.js`, `/api/posts/...` → `postRoutes.js`, `/api/albums/...` → `albumRoutes.js`, and so on (all listed in `server/src/index.js`).

---

## 4. Every Background Request in the Site

### On every page
| Request | What it does | Sent from |
| --- | --- | --- |
| `GET /api/me` | Who is logged in? (`ProtectedRoute` waits for this) | `App.jsx` |
| `GET /api/visits/ping` | Counts the visit (IP counter) and returns the footer numbers; repeats every 30 seconds | `utils/useSiteStats.js` |
| `GET /api/saved-events` | IDs of saved events, for the Kaydet buttons (students only) | `App.jsx` |
| `GET /api/admin/pending-count` | The yellow number on the admin bar (admins only) | `App.jsx` |
| `POST /api/auth/logout` | Çıkış Yap | `App.jsx` |
| `GET /api/csrf-token` | Gets the CSRF token before the first change | `utils/api.js` |

### Public pages
| Page | Request | Sent from |
| --- | --- | --- |
| Home | `GET /api/events?...` (with filters), `GET /api/announcements?limit=3` | `HomeView.jsx` |
| Filter bar | `GET /api/campuses`, `GET /api/categories` | `FilterBar.jsx` |
| Duyurular | `GET /api/announcements?...` | `AnnouncementsView.jsx` |
| Kulüpler | `GET /api/clubs?campus=...` | `ClubsView.jsx` |
| Event detail | `GET /api/events/:slug` | `EventDetailView.jsx` |
| Announcement detail | `GET /api/announcements/:slug` | `AnnouncementDetailView.jsx` |
| Club detail | `GET /api/clubs/:slug` | `ClubDetailView.jsx` |
| Album | `GET /api/albums/:slug` | `AlbumDetailView.jsx` |
| Site haritası | `GET /api/sitemap` | `SitemapView.jsx` |

### Login and register
| Action | Request | Body | Sent from |
| --- | --- | --- | --- |
| Giriş Yap | `POST /api/auth/login` | `{ email, password }` | `LoginView.jsx` |
| Kayıt Ol | `POST /api/auth/register` | The form fields | `RegisterView.jsx` |

### Student
| Action | Request | Sent from |
| --- | --- | --- |
| Kaydet | `POST /api/saved-events/:postId` | `App.jsx` |
| Kaydedildi (remove) | `DELETE /api/saved-events/:postId` | `App.jsx` |
| Kaydettiklerim page | `GET /api/saved-events` | `SavedEventsView.jsx` |

### Club panel (rep)
| Action | Request | Sent from |
| --- | --- | --- |
| Open the panel (5 lists at once) | `GET /api/rep/clubs`, `/api/campuses`, `/api/categories`, `/api/rep/posts`, `/api/rep/albums` | `RepPanelView.jsx` |
| New post | `POST /api/posts` | `rep/CreatePostForm.jsx` |
| Edit a post | `PUT /api/posts/:id` | `rep/CreatePostForm.jsx` |
| Send for approval | `POST /api/posts/:id/submit` | `rep/RepPostsList.jsx` |
| New album | `POST /api/albums` | `rep/AlbumManager.jsx` |
| Rename an album | `PATCH /api/albums/:id` | `rep/AlbumManager.jsx` |
| Delete an album | `DELETE /api/albums/:id` | `rep/AlbumManager.jsx` |
| Upload photos | `POST /api/albums/:id/photos` (body is `FormData`, not JSON) | `rep/AlbumManager.jsx` |
| Change a caption | `PATCH /api/photos/:id` | `rep/AlbumManager.jsx` |
| Delete a photo | `DELETE /api/photos/:id` | `rep/AlbumManager.jsx` |

### Admin
| Page | Action | Request | Sent from |
| --- | --- | --- | --- |
| Onay Kuyruğu | Load pending posts | `GET /api/admin/posts` | `admin/ApprovalQueue.jsx` |
| | Onayla ve yayınla | `POST /api/admin/posts/:postId/approve` | `admin/ApprovalQueue.jsx` |
| | Reddet ve geri gönder | `POST /api/admin/posts/:postId/reject` with `{ reason }` | `admin/ApprovalQueue.jsx` |
| Kulüpler | Load lists | `GET /api/campuses`, `/api/admin/clubs`, `/api/admin/users` | `AdminView.jsx` |
| | New / edit / delete a club | `POST /api/admin/clubs`, `PUT` or `DELETE /api/admin/clubs/:id` | `admin/ClubsManager.jsx` |
| | Assign / remove a rep | `POST /api/admin/clubs/:id/reps`, `DELETE /api/admin/clubs/:id/reps/:userId` | `admin/ClubsManager.jsx` |
| Kullanıcılar | Load users | `GET /api/admin/users` | `AdminView.jsx` |
| | Change a role | `PATCH /api/admin/users/:id/role` | `admin/UsersManager.jsx` |
| Kategoriler | Load categories | `GET /api/categories` | `AdminView.jsx` |
| | Add / rename / delete | `POST /api/admin/categories`, `PUT` or `DELETE /api/admin/categories/:id` | `admin/CategoryManager.jsx` |

---

## 5. Watching Requests in the Browser
1. Press **F12** → **Network** tab → filter **Fetch/XHR**.
2. Use the page. Every background request appears as a row.
3. Click a row:
   - **Headers:** method, URL, status code, and the `X-CSRF-Token` header on changes.
   - **Payload:** the body (for example the reject reason).
   - **Response:** the JSON the server sent back.

In development every load request appears **twice**: React `StrictMode` runs effects twice to find bugs. It does not happen in the built site.

---

## 6. Oral Exam Q&A

**Q: The URL does not change when I click Approve. How do you know what request it sends?**
A: The address bar only shows the page. Approve sends a background `POST` to `/api/admin/posts/:postId/approve` with `apiFetch`. I can show it in `ApprovalQueue.jsx` and in DevTools → Network.

**Q: Why `POST` and not `GET` for approve?**
A: `GET` must only read. Approve changes data, so it is a `POST`, which also means it must carry the CSRF token.

**Q: How does the server know who sent the request?**
A: `apiFetch` uses `credentials: 'include'`, so the browser sends the session cookie. `sessionMiddleware` loads the session from PostgreSQL, and `requireLogin` loads the user from `req.session.userId`.

**Q: What happens if a student sends the approve request with Postman?**
A: The server checks it, not the page: `requireRole('admin')` in `adminRoutes.js` answers `403`. Without the CSRF token it is already stopped with `403` by `doubleCsrfProtection`.

**Q: Does the "İncele" button send a request?**
A: No. The post is already in the `posts` state from `GET /api/admin/posts`. `openPost` only sets `selectedId`, and the react-bootstrap `<Modal show={selectedPost !== null}>` in `ApprovalQueue.jsx` appears. Only the final Approve/Reject buttons send requests.

**Q: How does the page update without reloading?**
A: The JSON answer goes into React state (`setPosts`, `setNotice`), and React redraws only the parts that use that state.

**Q: Most controllers have no `try/catch`. What happens if the database fails?**
A: The `await` throws, and Express 5 passes the error to the error handler at the end of `index.js`. It logs the error and answers `500 { error: 'Internal server error' }`, so the page shows an error instead of waiting forever. A controller only has a `try/catch` when it answers a known error differently, like a duplicate name → `409`.

---

## 7. Practice
For each role (student, rep, admin), open the Network tab and use the site. For every row:
1. Say the 5 parts out loud: *"POST, approve post 55, no body, 200, the post came back."*
2. Find the URL in `client/src` (who sends it).
3. Find the same path in `server/src/routes/` (who answers it) and follow it to the controller and service.

Start with these four: logging in, saving an event, creating a post and approving it.
