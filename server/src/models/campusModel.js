import { Campus } from '../db/models/index.js';

/** Return all campuses sorted alphabetically by name. */
export async function findAllCampuses() {
  return Campus.findAll({
    attributes: ['id', 'name', 'slug'],
    order: [['name', 'ASC']],
    raw: true,
  });
}

/** Look up a single campus by ID, or return null if not found. */
export async function findCampusById(id) {
  const campus = await Campus.findByPk(id, {
    attributes: ['id', 'name', 'slug'],
    raw: true,
  });
  return campus || null;
}

/** Insert a new campus and return the created row. */
export async function createCampus({ name, slug }) {
  const created = await Campus.create({ name, slug });
  return { id: created.id, name: created.name, slug: created.slug };
}

/** Update an existing campus's name and slug, returning null if missing. */
export async function updateCampus(id, { name, slug }) {
  const campus = await Campus.findByPk(id);
  if (!campus) {
    return null;
  }

  campus.name = name;
  campus.slug = slug;
  await campus.save();
  return { id: campus.id, name: campus.name, slug: campus.slug };
}

/** Delete a campus by ID, returning the deleted row or null if missing. */
export async function deleteCampus(id) {
  const campus = await Campus.findByPk(id, {
    attributes: ['id', 'name', 'slug'],
  });
  if (!campus) {
    return null;
  }

  const summary = { id: campus.id, name: campus.name, slug: campus.slug };
  await campus.destroy();
  return summary;
}
