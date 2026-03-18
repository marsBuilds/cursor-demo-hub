import "server-only";

import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";

import { CommentAuthor, CommentNode, CommentRecord } from "@/lib/comments-types";

interface CommentsFileContents {
  comments: CommentRecord[];
}

interface CreateCommentOptions {
  postSlug: string;
  body: string;
  parentId?: string | null;
  author: CommentAuthor;
}

interface EditCommentOptions {
  commentId: string;
  body: string;
  authorId: string;
}

interface DeleteCommentResult {
  softDeleted: boolean;
}

const dataDirectory = path.join(process.cwd(), "data");
const commentsFilePath = path.join(dataDirectory, "comments.json");

const globalForCommentWrites = globalThis as typeof globalThis & {
  commentWriteQueue?: Promise<void>;
};

function sortCommentsByCreatedAt(left: CommentRecord, right: CommentRecord): number {
  return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
}

function normalizeComments(comments: CommentRecord[]): CommentRecord[] {
  return comments
    .map((comment) => ({
      ...comment,
      parentId: comment.parentId ?? null,
      deletedAt: comment.deletedAt ?? null,
    }))
    .sort(sortCommentsByCreatedAt);
}

function hasReplies(comments: CommentRecord[], commentId: string): boolean {
  return comments.some((comment) => comment.parentId === commentId);
}

function removeCommentById(comments: CommentRecord[], commentId: string): CommentRecord[] {
  return comments.filter((comment) => comment.id !== commentId);
}

function pruneDeletedAncestors(
  comments: CommentRecord[],
  startingParentId: string | null,
): CommentRecord[] {
  let nextComments = comments;
  let parentId = startingParentId;

  while (parentId) {
    const parent = nextComments.find((comment) => comment.id === parentId);

    if (!parent || !parent.deletedAt || hasReplies(nextComments, parentId)) {
      break;
    }

    nextComments = removeCommentById(nextComments, parentId);
    parentId = parent.parentId;
  }

  return nextComments;
}

function buildCommentTree(comments: CommentRecord[]): CommentNode[] {
  const commentNodesById = new Map<string, CommentNode>();
  const topLevelComments: CommentNode[] = [];

  for (const comment of normalizeComments(comments)) {
    commentNodesById.set(comment.id, {
      ...comment,
      replies: [],
    });
  }

  for (const comment of normalizeComments(comments)) {
    const commentNode = commentNodesById.get(comment.id);

    if (!commentNode) {
      continue;
    }

    if (comment.parentId) {
      const parentNode = commentNodesById.get(comment.parentId);

      if (parentNode) {
        parentNode.replies.push(commentNode);
      }

      continue;
    }

    topLevelComments.push(commentNode);
  }

  return topLevelComments;
}

async function ensureCommentsFile(): Promise<void> {
  await fs.mkdir(dataDirectory, { recursive: true });

  try {
    await fs.access(commentsFilePath);
  } catch {
    await fs.writeFile(
      commentsFilePath,
      JSON.stringify({ comments: [] }, null, 2),
      "utf8",
    );
  }
}

async function readCommentsFile(): Promise<CommentsFileContents> {
  await ensureCommentsFile();

  const fileContents = await fs.readFile(commentsFilePath, "utf8");

  try {
    const parsedContents = JSON.parse(fileContents) as Partial<CommentsFileContents>;
    return {
      comments: Array.isArray(parsedContents.comments)
        ? normalizeComments(parsedContents.comments)
        : [],
    };
  } catch {
    return { comments: [] };
  }
}

async function writeCommentsFile(contents: CommentsFileContents): Promise<void> {
  await ensureCommentsFile();
  await fs.writeFile(
    commentsFilePath,
    JSON.stringify({ comments: normalizeComments(contents.comments) }, null, 2),
    "utf8",
  );
}

async function withCommentWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const previousOperation = globalForCommentWrites.commentWriteQueue ?? Promise.resolve();
  await previousOperation.catch(() => undefined);

  let releaseOperationLock: (() => void) | undefined;

  globalForCommentWrites.commentWriteQueue = new Promise<void>((resolve) => {
    releaseOperationLock = resolve;
  });

  try {
    return await operation();
  } finally {
    releaseOperationLock?.();
  }
}

export async function getCommentCount(postSlug: string): Promise<number> {
  const { comments } = await readCommentsFile();
  return comments.filter((comment) => comment.postSlug === postSlug).length;
}

export async function getCommentCountsByPost(
  postSlugs: string[],
): Promise<Record<string, number>> {
  const { comments } = await readCommentsFile();

  return postSlugs.reduce<Record<string, number>>((counts, postSlug) => {
    counts[postSlug] = comments.filter((comment) => comment.postSlug === postSlug).length;
    return counts;
  }, {});
}

export async function getCommentsForPost(postSlug: string): Promise<CommentNode[]> {
  const { comments } = await readCommentsFile();
  return buildCommentTree(comments.filter((comment) => comment.postSlug === postSlug));
}

export async function createComment(
  options: CreateCommentOptions,
): Promise<CommentRecord> {
  return withCommentWriteLock(async () => {
    const { comments } = await readCommentsFile();
    const parentComment = options.parentId
      ? comments.find((comment) => comment.id === options.parentId)
      : null;

    if (options.parentId && !parentComment) {
      throw new Error("The comment you are replying to no longer exists.");
    }

    if (parentComment && parentComment.postSlug !== options.postSlug) {
      throw new Error("Replies must stay on the same post.");
    }

    if (parentComment?.parentId) {
      throw new Error("Replies can only be added to top-level comments.");
    }

    const now = new Date().toISOString();
    const nextComment: CommentRecord = {
      id: randomUUID(),
      postSlug: options.postSlug,
      body: options.body,
      authorId: options.author.id,
      authorName: options.author.name,
      parentId: options.parentId ?? null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    comments.push(nextComment);
    await writeCommentsFile({ comments });

    return nextComment;
  });
}

export async function editComment(options: EditCommentOptions): Promise<CommentRecord> {
  return withCommentWriteLock(async () => {
    const { comments } = await readCommentsFile();
    const existingComment = comments.find((comment) => comment.id === options.commentId);

    if (!existingComment) {
      throw new Error("The comment you are editing no longer exists.");
    }

    if (existingComment.authorId !== options.authorId) {
      throw new Error("You can only edit your own comments.");
    }

    if (existingComment.deletedAt) {
      throw new Error("Removed comments cannot be edited.");
    }

    existingComment.body = options.body;
    existingComment.updatedAt = new Date().toISOString();

    await writeCommentsFile({ comments });
    return existingComment;
  });
}

export async function deleteComment(
  commentId: string,
  authorId: string,
): Promise<DeleteCommentResult> {
  return withCommentWriteLock(async () => {
    const { comments } = await readCommentsFile();
    const existingComment = comments.find((comment) => comment.id === commentId);

    if (!existingComment) {
      throw new Error("The comment you are deleting no longer exists.");
    }

    if (existingComment.authorId !== authorId) {
      throw new Error("You can only delete your own comments.");
    }

    if (hasReplies(comments, commentId)) {
      existingComment.body = "";
      existingComment.deletedAt = new Date().toISOString();
      existingComment.updatedAt = new Date().toISOString();
      await writeCommentsFile({ comments });
      return { softDeleted: true };
    }

    const nextComments = pruneDeletedAncestors(
      removeCommentById(comments, commentId),
      existingComment.parentId,
    );
    await writeCommentsFile({ comments: nextComments });
    return { softDeleted: false };
  });
}
