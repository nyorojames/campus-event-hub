import {
  findSavedEventsByUser,
  isPublishedActiveEvent,
  saveEventForUser,
  unsaveEventForUser,
} from '../services/savedEventService.js';

// GET /api/saved-events — my saved events (the user always comes from the session)
export async function listSavedEvents(req, res) {
  const events = await findSavedEventsByUser(req.user.id);
  return res.json({
    events,
    savedIds: events.map((event) => event.id),
  });
}

// POST /api/saved-events/:postId — save an event
export async function saveEventHandler(req, res) {
  const postId = req.params.postId;

  const valid = await isPublishedActiveEvent(postId);
  if (!valid) {
    return res.status(404).json({ error: 'Event not found' });
  }

  await saveEventForUser(req.user.id, postId);
  return res.status(201).json({ saved: true, postId });
}

// DELETE /api/saved-events/:postId — unsave an event
export async function unsaveEventHandler(req, res) {
  const postId = req.params.postId;

  await unsaveEventForUser(req.user.id, postId);
  return res.json({ saved: false, postId });
}
