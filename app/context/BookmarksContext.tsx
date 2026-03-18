"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "bookmarked_post_ids";

function loadFromStorage(): Set<string> {
  if (typeof window === "undefined") {
    return new Set();
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return new Set();
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((id): id is string => typeof id === "string"));
  } catch {
    return new Set();
  }
}

function saveToStorage(ids: Set<string>): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage errors
  }
}

interface BookmarksContextType {
  bookmarkedIds: Set<string>;
  isBookmarked: (postId: string) => boolean;
  toggleBookmark: (postId: string) => void;
  removeBookmark: (postId: string) => void;
  isHydrated: boolean;
}

const BookmarksContext = createContext<BookmarksContextType | undefined>(
  undefined
);

export function BookmarksProvider({ children }: { children: ReactNode }) {
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setBookmarkedIds(loadFromStorage());
    setIsHydrated(true);
  }, []);

  const isBookmarked = useCallback(
    (postId: string) => bookmarkedIds.has(postId),
    [bookmarkedIds]
  );

  const toggleBookmark = useCallback((postId: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);
      }
      saveToStorage(next);
      return next;
    });
  }, []);

  const removeBookmark = useCallback((postId: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      next.delete(postId);
      saveToStorage(next);
      return next;
    });
  }, []);

  return (
    <BookmarksContext.Provider
      value={{
        bookmarkedIds,
        isBookmarked,
        toggleBookmark,
        removeBookmark,
        isHydrated,
      }}
    >
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks(): BookmarksContextType {
  const context = useContext(BookmarksContext);
  if (context === undefined) {
    throw new Error("useBookmarks must be used within a BookmarksProvider");
  }
  return context;
}
