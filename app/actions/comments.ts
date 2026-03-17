"use server";

import { revalidatePath } from "next/cache";
import * as v from "valibot";

import {
  clearCurrentCommentAuthor,
  getCurrentCommentAuthor,
  setCurrentCommentAuthor,
} from "@/lib/comment-auth";
import {
  createCommentSchema,
  deleteCommentSchema,
  editCommentSchema,
  signInCommentAuthorSchema,
} from "@/lib/comment-schemas";
import {
  createComment,
  deleteComment,
  editComment,
  getCommentCount,
  getCommentsForPost,
} from "@/lib/comments-store";
import { CommentActionResult, CommentAuthor, CommentSnapshot } from "@/lib/comments-types";

interface ValidationIssue {
  message: string;
  path?: Array<{
    key: PropertyKey;
  }>;
}

function flattenValidationIssues(issues: readonly ValidationIssue[] | undefined) {
  if (!issues) {
    return undefined;
  }

  return {
    body: issues.find((issue) =>
      issue.path?.some((pathSegment) => pathSegment.key === "body"),
    )?.message,
    name: issues.find((issue) =>
      issue.path?.some((pathSegment) => pathSegment.key === "name"),
    )?.message,
  };
}

async function getCommentSnapshot(postSlug: string): Promise<CommentSnapshot> {
  const [comments, commentCount] = await Promise.all([
    getCommentsForPost(postSlug),
    getCommentCount(postSlug),
  ]);

  return {
    comments,
    commentCount,
  };
}

function revalidateCommentPaths(postSlug: string): void {
  revalidatePath("/");
  revalidatePath(`/posts/${postSlug}`);
}

export async function signInCommentAuthorAction(
  input: unknown,
): Promise<CommentActionResult<{ author: CommentAuthor }>> {
  const parsedInput = v.safeParse(signInCommentAuthorSchema, input);

  if (!parsedInput.success) {
    return {
      ok: false,
      message: "Enter a display name to start commenting.",
      fieldErrors: flattenValidationIssues(
        parsedInput.issues as readonly ValidationIssue[] | undefined,
      ),
    };
  }

  const author = await setCurrentCommentAuthor(parsedInput.output.name);

  return {
    ok: true,
    data: { author },
    message: "You can comment now.",
  };
}

export async function signOutCommentAuthorAction(): Promise<
  CommentActionResult<{ author: null }>
> {
  await clearCurrentCommentAuthor();

  return {
    ok: true,
    data: { author: null },
  };
}

export async function createCommentAction(
  input: unknown,
): Promise<CommentActionResult<CommentSnapshot>> {
  const parsedInput = v.safeParse(createCommentSchema, input);

  if (!parsedInput.success) {
    return {
      ok: false,
      message: "Review your comment and try again.",
      fieldErrors: flattenValidationIssues(
        parsedInput.issues as readonly ValidationIssue[] | undefined,
      ),
    };
  }

  const currentAuthor = await getCurrentCommentAuthor();

  if (!currentAuthor) {
    return {
      ok: false,
      message: "Sign in to comment.",
    };
  }

  try {
    await createComment({
      ...parsedInput.output,
      author: currentAuthor,
    });

    revalidateCommentPaths(parsedInput.output.postSlug);

    return {
      ok: true,
      data: await getCommentSnapshot(parsedInput.output.postSlug),
      message: "Comment posted.",
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to post comment.",
    };
  }
}

export async function editCommentAction(
  input: unknown,
): Promise<CommentActionResult<CommentSnapshot>> {
  const parsedInput = v.safeParse(editCommentSchema, input);

  if (!parsedInput.success) {
    return {
      ok: false,
      message: "Review your comment and try again.",
      fieldErrors: flattenValidationIssues(
        parsedInput.issues as readonly ValidationIssue[] | undefined,
      ),
    };
  }

  const currentAuthor = await getCurrentCommentAuthor();

  if (!currentAuthor) {
    return {
      ok: false,
      message: "Sign in to edit comments.",
    };
  }

  try {
    await editComment({
      ...parsedInput.output,
      authorId: currentAuthor.id,
    });

    revalidateCommentPaths(parsedInput.output.postSlug);

    return {
      ok: true,
      data: await getCommentSnapshot(parsedInput.output.postSlug),
      message: "Comment updated.",
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to update comment.",
    };
  }
}

export async function deleteCommentAction(
  input: unknown,
): Promise<CommentActionResult<CommentSnapshot>> {
  const parsedInput = v.safeParse(deleteCommentSchema, input);

  if (!parsedInput.success) {
    return {
      ok: false,
      message: "Unable to delete that comment.",
    };
  }

  const currentAuthor = await getCurrentCommentAuthor();

  if (!currentAuthor) {
    return {
      ok: false,
      message: "Sign in to delete comments.",
    };
  }

  try {
    await deleteComment(parsedInput.output.commentId, currentAuthor.id);
    revalidateCommentPaths(parsedInput.output.postSlug);

    return {
      ok: true,
      data: await getCommentSnapshot(parsedInput.output.postSlug),
      message: "Comment deleted.",
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to delete comment.",
    };
  }
}
