import { getDemoSession } from '@/lib/auth/demo-session';
import { signInDemo, signOutDemo } from '@/app/actions/auth-demo';
import { isCommentsDatabaseConfigured } from '@/lib/comments/db';
import { ensurePostRecord, getCommentsForPost } from '@/lib/comments/queries';
import type { CommentWithAuthorReplies } from '@/lib/comments/queries';
import { prisma } from '@/lib/prisma';
import CommentsShell from './CommentsShell';
import type { CommentDTO } from './types';

function toCommentDTO(rows: CommentWithAuthorReplies[]): CommentDTO[] {
  return rows.map(c => ({
    id: c.id,
    body: c.body,
    deletedAt: c.deletedAt?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    author: { id: c.author.id, name: c.author.name },
    replies: c.replies.map(r => ({
      id: r.id,
      body: r.body,
      deletedAt: r.deletedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      author: { id: r.author.id, name: r.author.name },
      replies: [],
    })),
  }));
}

interface CommentSectionProps {
  postId: string;
  postTitle: string;
}

async function CommentSection({ postId, postTitle }: CommentSectionProps) {
  if (!isCommentsDatabaseConfigured()) {
    return (
      <section className='mt-12 w-full border-t border-dev-accent/20 pt-10'>
        <h2 className='mb-2 text-xl font-semibold text-dev-text'>Comments</h2>
        <p className='text-dev-secondary'>
          Comments are disabled until <code className='text-dev-accent'>DATABASE_URL</code> is set
          (PostgreSQL).
        </p>
      </section>
    );
  }

  await getDemoSession();

  let initialComments: CommentDTO[] = [];
  try {
    await ensurePostRecord(postId, postTitle);
    const rows = await getCommentsForPost(postId);
    initialComments = toCommentDTO(rows);
  } catch {
    return (
      <section className='mt-12 w-full border-t border-dev-accent/20 pt-10'>
        <h2 className='mb-2 text-xl font-semibold text-dev-text'>Comments</h2>
        <p className='text-dev-secondary'>Comments are temporarily unavailable.</p>
      </section>
    );
  }

  const session = await getDemoSession();
  let currentUser: { id: string; name: string } | null = null;
  if (session) {
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (user) {
      currentUser = { id: user.id, name: user.name };
    }
  }

  return (
    <section className='mt-12 w-full border-t border-dev-accent/20 pt-10'>
      <CommentsShell
        postId={postId}
        postTitle={postTitle}
        initialComments={initialComments}
        currentUser={currentUser}
        signInAction={signInDemo}
        signOutAction={signOutDemo}
      />
    </section>
  );
}

export default CommentSection;
