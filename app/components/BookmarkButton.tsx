"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useBookmarks } from "@/app/context/BookmarksContext";
import { clsx } from "clsx";

interface BookmarkButtonProps {
  postId: string;
  className?: string;
  variant?: "default" | "compact";
}

export default function BookmarkButton({
  postId,
  className,
  variant = "default",
}: BookmarkButtonProps) {
  const { isBookmarked, toggleBookmark, isHydrated } = useBookmarks();
  const bookmarked = isBookmarked(postId);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark(postId);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      toggleBookmark(postId);
    }
  };

  const size = variant === "compact" ? 16 : 18;

  return (
    <button
      type="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={bookmarked ? "Remove bookmark" : "Bookmark this post"}
      aria-pressed={bookmarked}
      className={clsx(
        "flex-shrink-0 rounded p-1 text-dev-text transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-dev-accent focus-visible:ring-offset-1",
        !isHydrated && "opacity-50",
        className
      )}
    >
      {bookmarked ? (
        <BookmarkCheck size={size} className="text-dev-accent" fill="currentColor" />
      ) : (
        <Bookmark size={size} className="text-dev-text" />
      )}
    </button>
  );
}
