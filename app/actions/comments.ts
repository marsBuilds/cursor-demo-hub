'use server';

import * as v from 'valibot';
import { prisma } from '@/lib/prisma';
import { getDemoSession } from '@/lib/auth/demo-session';
import { isCommentsDatabaseConfigured } from '@/lib/comments/db';
import { revalidatePath } from 'next/cache';

const BodySchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1, 'Comment cannot be empty'),
  v.maxLength(500, 'Comment is too long')
);

function postPathFromId(postId: string): string {
  return `/posts/${postId}`;
}

export type CommentActionResult = { ok: true } | { ok: false; error: string };

export async function createCommentAction(
  postId: string,
  postTitle: string,
  body: string,
  parentId?: string | null
): Promise<CommentActionResult> {
  if (!isCommentsDatabaseConfigured()) {
    return { ok: false, error: 'Comments require a database.' };
  }
  const session = await getDemoSession();
  if (!session) {
    return { ok: false, error: 'Sign in to comment.' };
  }
  const parsed = v.safeParse(BodySchema, body);
  if (!parsed.success) {
    return { ok: false, error: parsed.issues[0]?.message ?? 'Invalid comment' };
  }
  const text = parsed.output;

  if (parentId) {
    const parent = await prisma.comment.findFirst({
      where: { id: parentId, postId },
    });
    if (!parent || parent.parentId !== null) {
      return { ok: false, error: 'Invalid reply target.' };
    }
  }

  try {
    await prisma.$transaction(async tx => {
      await tx.post.upsert({
        where: { id: postId },
        create: { id: postId, title: postTitle },
        update: { title: postTitle },
      });
      await tx.comment.create({
        data: {
          body: text,
          authorId: session.userId,
          postId,
          parentId: parentId ?? null,
        },
      });
      await tx.post.update({
        where: { id: postId },
        data: { commentCount: { increment: 1 } },
      });
    });
  } catch {
    return { ok: false, error: 'Could not save comment.' };
  }

  revalidatePath(postPathFromId(postId));
  revalidatePath('/');
  return { ok: true };
}

export async function editCommentAction(
  commentId: string,
  body: string
): Promise<CommentActionResult> {
  if (!isCommentsDatabaseConfigured()) {
    return { ok: false, error: 'Comments require a database.' };
  }
  const session = await getDemoSession();
  if (!session) {
    return { ok: false, error: 'Sign in to edit.' };
  }
  const parsed = v.safeParse(BodySchema, body);
  if (!parsed.success) {
    return { ok: false, error: parsed.issues[0]?.message ?? 'Invalid comment' };
  }
  const text = parsed.output;

  const existing = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!existing || existing.deletedAt) {
    return { ok: false, error: 'Comment not found.' };
  }
  if (existing.authorId !== session.userId) {
    return { ok: false, error: 'You can only edit your own comments.' };
  }

  await prisma.comment.update({
    where: { id: commentId },
    data: { body: text },
  });

  const path = postPathFromId(existing.postId);
  revalidatePath(path);
  revalidatePath('/');
  return { ok: true };
}

export async function deleteCommentAction(commentId: string): Promise<CommentActionResult> {
  if (!isCommentsDatabaseConfigured()) {
    return { ok: false, error: 'Comments require a database.' };
  }
  const session = await getDemoSession();
  if (!session) {
    return { ok: false, error: 'Sign in to delete.' };
  }

  const existing = await prisma.comment.findUnique({
    where: { id: commentId },
    include: { _count: { select: { replies: true } } },
  });
  if (!existing) {
    return { ok: false, error: 'Comment not found.' };
  }
  if (existing.authorId !== session.userId) {
    return { ok: false, error: 'You can only delete your own comments.' };
  }

  const path = postPathFromId(existing.postId);

  if (existing._count.replies === 0) {
    await prisma.$transaction(async tx => {
      await tx.comment.delete({ where: { id: commentId } });
      await tx.post.update({
        where: { id: existing.postId },
        data: { commentCount: { decrement: 1 } },
      });
    });
  } else {
    await prisma.comment.update({
      where: { id: commentId },
      data: { deletedAt: new Date(), body: '' },
    });
  }

  revalidatePath(path);
  revalidatePath('/');
  return { ok: true };
}
