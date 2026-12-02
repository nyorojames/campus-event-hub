import { Category } from '../models/index.js';

/** Return all categories sorted alphabetically by name. */
export async function findAllCategories() {
  return Category.findAll({
    attributes: ['id', 'name', 'slug'],
    order: [['name', 'ASC']],
    raw: true,
  });
}

/** Look up a single category by ID, or return null if not found. */
export async function findCategoryById(id) {
  const category = await Category.findByPk(id, {
    attributes: ['id', 'name', 'slug'],
    raw: true,
  });
  return category || null;
}

/** Check whether a category slug already exists in PostgreSQL. */
export async function categorySlugExists(slug) {
  const row = await Category.findOne({
    where: { slug },
    attributes: ['id'],
    raw: true,
  });
  return Boolean(row);
}

/** Insert a new category and return the created row. */
export async function createCategory({ name, slug }) {
  const created = await Category.create({ name, slug });
  return { id: created.id, name: created.name, slug: created.slug };
}

/** Update an existing category's name (and optional slug), returning null if missing. */
export async function updateCategory(id, { name, slug }) {
  const category = await Category.findByPk(id);
  if (!category) {
    return null;
  }

  category.name = name;
  if (slug) {
    category.slug = slug;
  }
  await category.save();
  return { id: category.id, name: category.name, slug: category.slug };
}

/** Delete a category by ID, returning the deleted row or null if missing. */
export async function deleteCategory(id) {
  const category = await Category.findByPk(id, {
    attributes: ['id', 'name', 'slug'],
  });
  if (!category) {
    return null;
  }

  const summary = {
    id: category.id,
    name: category.name,
    slug: category.slug,
  };
  await category.destroy();
  return summary;
}
