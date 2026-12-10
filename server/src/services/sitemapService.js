import { Campus, Category, Club, Post, Album } from '../models/index.js';

/** Query all public campuses, categories, active clubs, published posts, and active albums for both sitemaps. */
export async function getSitemapData() {
  const [campuses, categories, clubs, posts, albums] = await Promise.all([
    Campus.findAll({
      attributes: ['slug', 'name'],
      order: [['name', 'ASC']],
      raw: true,
    }),
    Category.findAll({
      attributes: ['slug', 'name'],
      order: [['name', 'ASC']],
      raw: true,
    }),
    Club.findAll({
      where: { is_active: true },
      attributes: ['slug', 'name'],
      order: [['name', 'ASC']],
      raw: true,
    }),
    Post.findAll({
      where: { status: 'published' },
      attributes: ['type', 'slug', 'title', 'starts_at', 'created_at'],
      include: [
        {
          model: Club,
          as: 'club',
          attributes: [],
          where: { is_active: true },
          required: true,
        },
      ],
      order: [['created_at', 'DESC']],
      raw: true,
    }),
    Album.findAll({
      attributes: ['slug', 'title', 'created_at'],
      include: [
        {
          model: Club,
          as: 'club',
          attributes: [],
          where: { is_active: true },
          required: true,
        },
      ],
      order: [['created_at', 'DESC']],
      raw: true,
    }),
  ]);

  return {
    campuses,
    categories,
    clubs,
    posts,
    albums,
  };
}
