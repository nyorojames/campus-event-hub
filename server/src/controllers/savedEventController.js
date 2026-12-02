import {
  findSavedEventsByUser,
  isPublishedActiveEvent,
  saveEventForUser,
  unsaveEventForUser,
} from '../services/savedEventService.js';

/** List events saved by the currently logged-in user (derived strictly from req.user.id). */
export async function listSavedEvents(req, res) {
  try {
    const events = await findSavedEventsByUser(req.user.id);
    return res.json({
      events,
      savedIds: events.map((event) => event.id),
    });
  } catch (err) {
    console.error('List saved events failed:', err.message);
    return res.status(500).json({ error: 'Failed to load saved events' });
  }
}

/** Save a published event to the logged-in user's bookmarks. */
export async function saveEventHandler(req, res) {
  const postId = req.params.postId;

  try {
    const valid = await isPublishedActiveEvent(postId);
    if (!valid) {
      return res.status(404).json({ error: 'Event not found' });
    }

    await saveEventForUser(req.user.id, postId);
    return res.status(201).json({ saved: true, postId });
  } catch (err) {
    console.error('Save event failed:', err.message);
    return res.status(500).json({ error: 'Failed to save event' });
  }
}

/** Remove an event from the logged-in user's bookmarks. */
export async function unsaveEventHandler(req, res) {
  const postId = req.params.postId;

  try {
    await unsaveEventForUser(req.user.id, postId);
    return res.json({ saved: false, postId });
  } catch (err) {
    console.error('Remove saved event failed:', err.message);
    return res.status(500).json({ error: 'Failed to remove saved event' });
  }
}
