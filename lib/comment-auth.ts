import "server-only";

import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import * as v from "valibot";

import { commentNameSchema } from "@/lib/comment-schemas";
import { CommentAuthor } from "@/lib/comments-types";

const COMMENT_AUTHOR_COOKIE = "cursor_demo_comment_author";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const commentAuthorCookieSchema = v.object({
  id: v.pipe(v.string(), v.trim(), v.minLength(1)),
  name: commentNameSchema,
});

function parseCommentAuthorCookie(value: string): CommentAuthor | null {
  try {
    const parsedValue = JSON.parse(value) as unknown;
    const parsedResult = v.safeParse(commentAuthorCookieSchema, parsedValue);

    if (!parsedResult.success) {
      return null;
    }

    return parsedResult.output;
  } catch {
    return null;
  }
}

export async function getCurrentCommentAuthor(): Promise<CommentAuthor | null> {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(COMMENT_AUTHOR_COOKIE)?.value;

  if (!cookieValue) {
    return null;
  }

  const currentAuthor = parseCommentAuthorCookie(cookieValue);
  return currentAuthor;
}

export async function setCurrentCommentAuthor(
  name: string,
): Promise<CommentAuthor> {
  const cookieStore = await cookies();
  const existingAuthor = await getCurrentCommentAuthor();
  const nextAuthor: CommentAuthor = {
    id: existingAuthor?.id ?? randomUUID(),
    name,
  };

  cookieStore.set(COMMENT_AUTHOR_COOKIE, JSON.stringify(nextAuthor), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE_SECONDS,
    path: "/",
  });

  return nextAuthor;
}

export async function clearCurrentCommentAuthor(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COMMENT_AUTHOR_COOKIE);
}
