import { prisma } from '@/lib/prisma';
import type { Comment, User } from '@prisma/client';

export type CommentWithAuthorReplies = Comment & {
  author: User;
  replies: (Comment & { author: User })[];
};

export async function ensurePostRecord(postId: string, title: string): Promise<void> {
  await prisma.post.upsert({
    where: { id: postId },
    create: { id: postId, title },
    update: { title },
  });
}

export async function getCommentsForPost(postId: string): Promise<CommentWithAuthorReplies[]> {
  const topLevel = await prisma.comment.findMany({
    where: { postId, parentId: null },
    orderBy: { createdAt: 'asc' },
    include: {
      author: true,
      replies: {
        orderBy: { createdAt: 'asc' },
        include: { author: true },
      },
    },
  });
  return topLevel;
}

export async function getCommentCountsByPostIds(
  postIds: string[]
): Promise<Record<string, number>> {
  if (postIds.length === 0) {
    return {};
  }
  const rows = await prisma.post.findMany({
    where: { id: { in: postIds } },
    select: { id: true, commentCount: true },
  });
  const map: Record<string, number> = {};
  for (const id of postIds) {
    map[id] = 0;
  }
  for (const row of rows) {
    map[row.id] = row.commentCount;
  }
  return map;
}
