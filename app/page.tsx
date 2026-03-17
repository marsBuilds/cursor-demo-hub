import { getPostsData } from '@/lib/posts';
import { titleToPostSlug } from '@/lib/post-slug';
import { isCommentsDatabaseConfigured } from '@/lib/comments/db';
import { getCommentCountsByPostIds } from '@/lib/comments/queries';
import Home from './homePage';

export default async function HomePage() {
  const { sortedPosts, groupedPosts } = getPostsData();
  const slugs = sortedPosts.map(p => titleToPostSlug(p.title));
  let commentCounts: Record<string, number> = {};
  if (isCommentsDatabaseConfigured()) {
    try {
      commentCounts = await getCommentCountsByPostIds(slugs);
    } catch {
      commentCounts = {};
    }
  }

  return <Home posts={sortedPosts} groupedPosts={groupedPosts} commentCounts={commentCounts} />;
}
