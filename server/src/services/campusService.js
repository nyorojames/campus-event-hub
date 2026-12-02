import { Campus } from '../models/index.js';

/** Return all predefined campuses sorted alphabetically by name. */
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
