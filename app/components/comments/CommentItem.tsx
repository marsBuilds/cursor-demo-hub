'use client';

import { formatDistanceToNow } from 'date-fns';
import { useCallback, useState, useTransition } from 'react';
import type { CommentDTO } from './types';
import CommentForm from './CommentForm';
import {
  deleteCommentAction,
  editCommentAction,
  type CommentActionResult,
} from '@/app/actions/comments';

interface CommentItemProps {
  comment: CommentDTO;
  currentUserId: string | undefined;
  depth: 0 | 1;
  openReplyId: string | null;
  setOpenReplyId: (id: string | null) => void;
  onSubmitComment: (body: string, parentId?: string | null) => Promise<CommentActionResult>;
  onAfterMutation: () => void;
}

function isEdited(c: CommentDTO): boolean {
  return new Date(c.updatedAt).getTime() - new Date(c.createdAt).getTime() > 2000;
}

function CommentItem({
  comment,
  currentUserId,
  depth,
  openReplyId,
  setOpenReplyId,
  onSubmitComment,
  onAfterMutation,
}: CommentItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editBody, setEditBody] = useState(comment.body);
  const [editError, setEditError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isAuthor = currentUserId === comment.author.id;
  const removed = Boolean(comment.deletedAt);
  const showReply = depth === 0 && !removed;
  const replyOpen = openReplyId === comment.id;

  const initials =
    comment.author.name
      .split(/\s+/)
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';

  const saveEdit = useCallback(() => {
    setEditError(null);
    startTransition(async () => {
      const res = await editCommentAction(comment.id, editBody);
      if (!res.ok) {
        setEditError(res.error ?? 'Could not save');
        return;
      }
      setIsEditing(false);
      onAfterMutation();
    });
  }, [comment.id, editBody, onAfterMutation]);

  const remove = useCallback(() => {
    if (!globalThis.confirm('Delete this comment?')) {
      return;
    }
    startTransition(async () => {
      await deleteCommentAction(comment.id);
      onAfterMutation();
    });
  }, [comment.id, onAfterMutation]);

  return (
    <div className={depth === 1 ? 'ml-6 border-l-2 border-dev-accent/20 pl-4' : ''}>
      <div className='flex gap-3 py-3'>
        <div
          className='flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-dev-accent/20 text-xs font-semibold text-dev-accent'
          aria-hidden
        >
          {initials}
        </div>
        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm'>
            <span className='font-medium text-dev-text'>{comment.author.name}</span>
            <time
              className='text-dev-secondary'
              dateTime={comment.createdAt}
              title={comment.createdAt}
            >
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
            </time>
            {!removed && isEdited(comment) ? (
              <span className='text-xs text-dev-secondary'>edited</span>
            ) : null}
          </div>

          {isEditing ? (
            <div className='mt-2 flex flex-col gap-2'>
              <textarea
                value={editBody}
                onChange={e => setEditBody(e.target.value)}
                rows={3}
                maxLength={500}
                className='w-full resize-y rounded-lg border border-dev-accent/30 bg-dev-bg px-3 py-2 text-dev-text focus:border-dev-accent focus:outline-none focus:ring-1 focus:ring-dev-accent'
                disabled={pending}
              />
              <div className='flex gap-2'>
                <button
                  type='button'
                  onClick={() => saveEdit()}
                  disabled={pending || editBody.trim().length === 0}
                  className='rounded bg-dev-accent px-3 py-1 text-sm text-white disabled:opacity-50'
                >
                  Save
                </button>
                <button
                  type='button'
                  onClick={() => {
                    setIsEditing(false);
                    setEditBody(comment.body);
                    setEditError(null);
                  }}
                  className='rounded border border-dev-accent/30 px-3 py-1 text-sm text-dev-text'
                >
                  Cancel
                </button>
              </div>
              {editError ? <p className='text-sm text-red-600'>{editError}</p> : null}
            </div>
          ) : (
            <p className='mt-1 whitespace-pre-wrap break-words text-dev-text'>
              {removed ? (
                <span className='italic text-dev-secondary'>Comment removed</span>
              ) : (
                comment.body
              )}
            </p>
          )}

          {!removed && !isEditing ? (
            <div className='mt-2 flex flex-wrap gap-3 text-sm'>
              {showReply ? (
                <button
                  type='button'
                  className='text-dev-accent hover:underline'
                  onClick={() => setOpenReplyId(replyOpen ? null : comment.id)}
                >
                  Reply
                </button>
              ) : null}
              {isAuthor ? (
                <>
                  <button
                    type='button'
                    className='text-dev-accent hover:underline'
                    onClick={() => {
                      setEditBody(comment.body);
                      setIsEditing(true);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type='button'
                    className='text-dev-accent hover:underline'
                    onClick={() => remove()}
                  >
                    Delete
                  </button>
                </>
              ) : null}
            </div>
          ) : null}

          {showReply && replyOpen ? (
            <div className='mt-3 rounded-lg bg-dev-accent/5 p-3'>
              <CommentForm
                formId={`reply-${comment.id}`}
                parentId={comment.id}
                onSubmitComment={onSubmitComment}
                onSuccess={() => {
                  setOpenReplyId(null);
                  onAfterMutation();
                }}
                submitLabel='Post reply'
              />
            </div>
          ) : null}
        </div>
      </div>

      {comment.replies.length > 0 ? (
        <div className='space-y-0'>
          {comment.replies.map(reply => (
            <CommentItem
              key={reply.id}
              comment={reply}
              currentUserId={currentUserId}
              depth={1}
              openReplyId={openReplyId}
              setOpenReplyId={setOpenReplyId}
              onSubmitComment={onSubmitComment}
              onAfterMutation={onAfterMutation}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default CommentItem;
