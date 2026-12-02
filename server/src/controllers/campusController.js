import {
  findAllCampuses,
  campusSlugExists,
  createCampus,
  updateCampus,
  deleteCampus,
} from '../services/campusService.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import {
  isUniqueViolation,
  isRestrictViolation,
  isValidationError,
  getValidationErrorMessage,
} from '../utils/dbErrors.js';

export async function listCampuses(req, res) {
  try {
    const campuses = await findAllCampuses();
    return res.json({ campuses });
  } catch (err) {
    console.error('List campuses failed:', err.message);
    return res.status(500).json({ error: 'Failed to load campuses' });
  }
}

export async function addCampus(req, res) {
  const { name } = req.body;

  try {
    const slug =
      req.body.slug ||
      (await generateUniqueSlug(name, campusSlugExists, {
        fallback: 'campus',
      }));
    const campus = await createCampus({ name, slug });
    return res.status(201).json({ campus });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    if (isUniqueViolation(err)) {
      return res
        .status(409)
        .json({ error: 'A campus with this name or slug already exists' });
    }
    console.error('Create campus failed:', err.message);
    return res.status(500).json({ error: 'Failed to create campus' });
  }
}

export async function editCampus(req, res) {
  const { name } = req.body;
  const slug = req.body.slug || undefined;

  try {
    const campus = await updateCampus(req.params.id, { name, slug });
    if (!campus) {
      return res.status(404).json({ error: 'Campus not found' });
    }
    return res.json({ campus });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    if (isUniqueViolation(err)) {
      return res
        .status(409)
        .json({ error: 'A campus with this name or slug already exists' });
    }
    console.error('Update campus failed:', err.message);
    return res.status(500).json({ error: 'Failed to update campus' });
  }
}

export async function removeCampus(req, res) {
  try {
    const campus = await deleteCampus(req.params.id);
    if (!campus) {
      return res.status(404).json({ error: 'Campus not found' });
    }
    return res.json({ ok: true, deleted: campus });
  } catch (err) {
    // PostgreSQL 23001 = restrict_violation (ON DELETE RESTRICT), 23503 = foreign_key_violation
    if (isRestrictViolation(err)) {
      return res.status(409).json({
        error: 'Cannot delete a campus while clubs or posts belong to it',
      });
    }
    console.error('Delete campus failed:', err.message);
    return res.status(500).json({ error: 'Failed to delete campus' });
  }
}
