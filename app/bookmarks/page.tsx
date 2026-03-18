import { getPostsData } from "@/lib/posts";
import SideBar from "@/app/components/SideBar";
import BookmarksList from "@/app/components/BookmarksList";

export default function BookmarksPage() {
  const { sortedPosts, groupedPosts } = getPostsData();

  return (
    <div className="flex h-screen">
      <SideBar groupedPosts={groupedPosts} />
      <BookmarksList posts={sortedPosts} />
    </div>
  );
}
