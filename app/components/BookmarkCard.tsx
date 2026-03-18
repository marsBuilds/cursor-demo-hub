"use client";

import Link from "next/link";
import { useBookmarks } from "@/app/context/BookmarksContext";
import BookmarkButton from "./BookmarkButton";
import Container from "./Container";
import Divider from "./Divider";
import TextLink from "./TextLink";
import { PostData } from "@/lib/posts";
import { format, parse, differenceInDays, formatDistanceToNow } from "date-fns";
import { useState, useEffect } from "react";

interface BookmarkCardProps {
  post: PostData;
}

export default function BookmarkCard({ post }: BookmarkCardProps) {
  const { removeBookmark } = useBookmarks();
  const [formattedDate, setFormattedDate] = useState("");

  useEffect(() => {
    const parsedDate = parse(post.date, "yyyy.MM.dd", new Date());
    const currentYear = new Date().getFullYear();
    const postYear = parsedDate.getFullYear();
    const daysAgo = differenceInDays(new Date(), parsedDate);
    const isToday = new Date().toDateString() === parsedDate.toDateString();

    const formatted = isToday
      ? "today"
      : daysAgo < 14
        ? formatDistanceToNow(parsedDate, { addSuffix: true })
        : currentYear === postYear
          ? format(parsedDate, "MMM d")
          : format(parsedDate, "MMM d, yyyy");

    setFormattedDate(formatted);
  }, [post.date]);

  const slug = post.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  return (
    <Container variant="post">
      <div className="flex w-full items-center justify-between gap-2 md:gap-5">
        <Link href={`/posts/${slug}`} className="flex-1 min-w-0">
          <h4 className="text-lg leading-tight text-white decoration-white hover:underline md:text-xl">
            {post.title}
          </h4>
        </Link>
        <BookmarkButton postId={post.id} variant="compact" />
        <TextLink
          variant="underline"
          onClick={() => removeBookmark(post.id)}
          className="flex-shrink-0 text-sm"
        >
          Remove
        </TextLink>
      </div>
      <div className="text-xs text-white md:text-sm">
        {formattedDate} {post.readingTime ? `• ${post.readingTime} min read` : ""}
      </div>
      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 text-xs text-white md:gap-2 md:text-sm">
          {post.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-dev-secondary">
              #{tag.toLowerCase()}
            </span>
          ))}
        </div>
      )}
      <Divider />
    </Container>
  );
}
