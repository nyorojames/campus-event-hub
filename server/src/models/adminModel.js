import { Campus, Category, Club, User, Post } from '../db/models/index.js';

// Summary counts for the admin dashboard (reused on Day 13)
export async function getOverviewCounts() {
  const [campuses, categories, clubs, users, pending_posts] = await Promise.all([
    Campus.count(),
    Category.count(),
    Club.count(),
    User.count(),
    Post.count({ where: { status: 'pending' } }),
  ]);

  return {
    campuses,
    categories,
    clubs,
    users,
    pending_posts,
  };
}
