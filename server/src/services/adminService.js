import { Campus, Category, Club, User, Post } from '../models/index.js';

// Summary counts for the Admin Console's "Genel Bakış" (overview) cards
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
