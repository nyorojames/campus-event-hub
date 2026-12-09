import { Campus } from '../models/index.js';

/** Return all predefined campuses sorted alphabetically by name. */
export async function findAllCampuses() {
  return Campus.findAll({
    attributes: ['id', 'name', 'slug'],
    order: [['name', 'ASC']],
    raw: true,
  });
}
