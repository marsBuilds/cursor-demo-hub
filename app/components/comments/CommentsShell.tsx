'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useOptimistic, useTransition, useState } from 'react';
import { createCommentAction, type CommentActionResult } from '@/app/actions/comments';
import CommentForm from './CommentForm';
import CommentItem from './CommentItem';
import type { CommentDTO, CommentAuthorDTO } from './types';

interface CommentsShellProps {
  postId: string;
  postTitle: string;
  initialComments: CommentDTO[];
  currentUser: CommentAuthorDTO | null;
  signInAction: (formData: FormData) => Promise<void>;
  signOutAction: (formData: FormData) => Promise<void>;
}

function mergeCommentTree(
  tree: CommentDTO[],
  comment: CommentDTO,
  parentId: string | null
): CommentDTO[] {
  const leaf: CommentDTO = { ...comment, replies: [] };
  if (!parentId) {
    return [...tree, leaf];
  }
  return tree.map(top => {
    if (top.id === parentId) {
      return { ...top, replies: [...top.replies, leaf] };
    }
    return top;
  });
}

function CommentsShell({
  postId,
  postTitle,
  initialComments,
  currentUser,
  signInAction,
  signOutAction,
}: CommentsShellProps) {
  const router = useRouter();
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [optimisticComments, addOptimistic] = useOptimistic(
    initialComments,
    (
      state,
      action: {
        type: 'add';
        comment: CommentDTO;
        parentId: string | null;
      }
    ) => mergeCommentTree(state, action.comment, action.parentId)
  );

  const refresh = useCallback(() => {
    router.refresh();
  }, [router]);

  const onSubmitComment = useCallback(
    async (body: string, parentId?: string | null): Promise<CommentActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Sign in to comment.' };
      }
      const p = parentId ?? null;
      const now = new Date().toISOString();
      const pending: CommentDTO = {
        id: `optimistic-${Date.now()}`,
        body: body.trim(),
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
        author: currentUser,
        replies: [],
      };

      return await new Promise<CommentActionResult>(resolve => {
        startTransition(async () => {
          addOptimistic({ type: 'add', comment: pending, parentId: p });
          const res = await createCommentAction(postId, postTitle, body, p);
          router.refresh();
          resolve(res);
        });
      });
    },
    [addOptimistic, currentUser, postId, postTitle, router]
  );

  return (
    <div className='w-full'>
      <h2 className='mb-4 text-xl font-semibold text-dev-text'>Comments</h2>

      {currentUser ? (
        <div className='mb-8 rounded-lg border border-dev-accent/20 bg-dev-accent/5 p-4'>
          <p className='mb-2 text-sm text-dev-secondary'>
            Signed in as <span className='font-medium text-dev-text'>{currentUser.name}</span>
          </p>
          <CommentForm
            formId={postId}
            parentId={null}
            onSubmitComment={onSubmitComment}
            onSuccess={refresh}
          />
        </div>
      ) : (
        <div className='mb-8 rounded-lg border border-dashed border-dev-accent/30 bg-dev-bg p-4 text-dev-secondary'>
          <p className='mb-3'>Sign in to comment (demo: choose any display name).</p>
          <form className='flex flex-wrap items-end gap-2' action={signInAction}>
            <input type='hidden' name='currentPath' value={`/posts/${postId}`} />
            <div className='flex min-w-[200px] flex-1 flex-col gap-1'>
              <label htmlFor='demo-name' className='text-sm text-dev-text'>
                Display name
              </label>
              <input
                id='demo-name'
                name='name'
                type='text'
                maxLength={50}
                required
                className='rounded-lg border border-dev-accent/30 bg-dev-bg px-3 py-2 text-dev-text'
                placeholder='Your name'
              />
            </div>
            <button
              type='submit'
              className='rounded-lg bg-dev-accent px-4 py-2 text-sm font-medium text-white'
            >
              Sign in
            </button>
          </form>
        </div>
      )}

      {optimisticComments.length === 0 ? (
        <p className='text-dev-secondary'>Be the first to comment.</p>
      ) : (
        <ul className='divide-y divide-dev-accent/10'>
          {optimisticComments.map(c => (
            <li key={c.id} className='list-none'>
              <CommentItem
                comment={c}
                currentUserId={currentUser?.id}
                depth={0}
                openReplyId={openReplyId}
                setOpenReplyId={setOpenReplyId}
                onSubmitComment={onSubmitComment}
                onAfterMutation={refresh}
              />
            </li>
          ))}
        </ul>
      )}

      {currentUser ? (
        <form className='mt-4' action={signOutAction}>
          <input type='hidden' name='currentPath' value={`/posts/${postId}`} />
          <button
            type='submit'
            className='text-sm text-dev-secondary underline hover:text-dev-text'
          >
            Sign out
          </button>
        </form>
      ) : null}
    </div>
  );
}

export default CommentsShell;
