import { Category } from '../models/index.js';

// All categories, A to Z
export async function findAllCategories() {
  return Category.findAll({
    attributes: ['id', 'name', 'slug'],
    order: [['name', 'ASC']],
    raw: true,
  });
}

// true if a category already uses this slug
export async function categorySlugExists(slug) {
  const row = await Category.findOne({
    where: { slug },
    attributes: ['id'],
    raw: true,
  });
  return Boolean(row);
}

// Add a category
export async function createCategory({ name, slug }) {
  const created = await Category.create({ name, slug });
  return { id: created.id, name: created.name, slug: created.slug };
}

// Rename a category (slug stays). null = not found
export async function updateCategory(id, { name }) {
  const category = await Category.findByPk(id);
  if (!category) {
    return null;
  }

  category.name = name;
  await category.save();
  return { id: category.id, name: category.name, slug: category.slug };
}

// Delete a category. null = not found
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
