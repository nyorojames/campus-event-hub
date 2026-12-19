import { Campus } from '../models/index.js';

// All campuses, A to Z
export async function findAllCampuses() {
  return Campus.findAll({
    attributes: ['id', 'name', 'slug'],
    order: [['name', 'ASC']],
    raw: true,
  });
}
