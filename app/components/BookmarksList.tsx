"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useBookmarks } from "@/app/context/BookmarksContext";
import BookmarkCard from "./BookmarkCard";
import { PostData } from "@/lib/posts";

interface BookmarksListProps {
  posts: PostData[];
}

export default function BookmarksList({ posts }: BookmarksListProps) {
  const { bookmarkedIds, isHydrated } = useBookmarks();

  const bookmarkedPosts = useMemo(() => {
    if (!isHydrated) {
      return [];
    }
    return posts
      .filter((post) => bookmarkedIds.has(post.id))
      .sort((a, b) => {
        // Sort by most recently bookmarked (we don't have bookmarkedAt, so use date)
        const dateA = new Date(a.date.replace(/\./g, "-"));
        const dateB = new Date(b.date.replace(/\./g, "-"));
        return dateB.getTime() - dateA.getTime();
      });
  }, [posts, bookmarkedIds, isHydrated]);

  if (!isHydrated) {
    return (
      <div className="flex w-full flex-col items-center justify-start gap-5 overflow-auto bg-dev-primary p-4 pt-10 md:w-2/3">
        <div className="text-dev-secondary">Loading bookmarks...</div>
      </div>
    );
  }

  if (bookmarkedPosts.length === 0) {
    return (
      <div className="flex w-full flex-col items-center justify-start gap-5 overflow-auto bg-dev-primary p-4 pt-10 md:w-2/3">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-2xl text-white">No saved posts yet</p>
          <p className="text-dev-secondary">
            Bookmark posts from the home feed or when reading to save them here.
          </p>
          <Link
            href="/"
            className="text-dev-accent hover:text-dev-text hover:underline"
          >
            ← Back to all posts
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center justify-start gap-5 overflow-auto bg-dev-primary p-4 pt-10 md:w-2/3">
      <div className="w-full">
        <h2 className="mb-4 text-2xl text-white">
          Saved posts ({bookmarkedPosts.length})
        </h2>
        {bookmarkedPosts.map((post) => (
          <BookmarkCard key={post.id} post={post} />
        ))}
      </div>
    </div>
  );
}
