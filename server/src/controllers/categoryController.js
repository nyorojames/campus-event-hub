import {
  findAllCategories,
  categorySlugExists,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../services/categoryService.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import {
  isUniqueViolation,
  isValidationError,
  getValidationErrorMessage,
} from '../utils/dbErrors.js';

// GET /api/categories — all categories
export async function listCategories(req, res) {
  try {
    const categories = await findAllCategories();
    return res.json({ categories });
  } catch (err) {
    console.error('List categories failed:', err.message);
    return res.status(500).json({ error: 'Failed to load categories' });
  }
}

// POST /api/admin/categories — add a category
export async function addCategory(req, res) {
  const { name } = req.body;

  try {
    // "Kültür & Sanat" → "kultur-sanat"; set once here and never changed, so links keep working
    const slug = await generateUniqueSlug(name, categorySlugExists, {
      fallback: 'category',
    });
    const category = await createCategory({ name, slug });
    return res.status(201).json({ category });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    if (isUniqueViolation(err)) {
      return res
        .status(409)
        .json({ error: 'A category with this name already exists' });
    }
    console.error('Create category failed:', err.message);
    return res.status(500).json({ error: 'Failed to create category' });
  }
}

// PUT /api/admin/categories/:id — rename a category
export async function editCategory(req, res) {
  const { name } = req.body;

  try {
    // Only the name changes; the slug stays the same so existing links keep working
    const category = await updateCategory(req.params.id, { name });
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    return res.json({ category });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    if (isUniqueViolation(err)) {
      return res
        .status(409)
        .json({ error: 'A category with this name already exists' });
    }
    console.error('Update category failed:', err.message);
    return res.status(500).json({ error: 'Failed to update category' });
  }
}

// DELETE /api/admin/categories/:id — delete a category
export async function removeCategory(req, res) {
  try {
    const category = await deleteCategory(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    return res.json({ ok: true, deleted: category });
  } catch (err) {
    console.error('Delete category failed:', err.message);
    return res.status(500).json({ error: 'Failed to delete category' });
  }
}
