import { getPostsData } from "@/lib/posts";
import { getCommentCountsByPost } from "@/lib/comments-store";
import Home from "./homePage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { sortedPosts, groupedPosts } = getPostsData();
  const commentCounts = await getCommentCountsByPost(
    sortedPosts.map((post) => post.slug),
  );
  const postsWithCommentCounts = sortedPosts.map((post) => ({
    ...post,
    commentCount: commentCounts[post.slug] ?? 0,
  }));

  return <Home posts={postsWithCommentCounts} groupedPosts={groupedPosts} />;
}
