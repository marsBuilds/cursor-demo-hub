'use client';

import { useCallback, useState } from 'react';
import type { CommentActionResult } from '@/app/actions/comments';

interface CommentFormProps {
  formId: string;
  parentId?: string | null;
  onSubmitComment: (body: string, parentId?: string | null) => Promise<CommentActionResult>;
  onSuccess?: () => void;
  submitLabel?: string;
  className?: string;
}

const MAX = 500;

function CommentForm({
  formId,
  parentId = null,
  onSubmitComment,
  onSuccess,
  submitLabel = 'Post comment',
  className = '',
}: CommentFormProps) {
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const trimmed = body.trim();
  const disabled = trimmed.length === 0 || isPending || trimmed.length > MAX;

  const submit = useCallback(async () => {
    setError(null);
    setIsPending(true);
    try {
      const res = await onSubmitComment(body, parentId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setBody('');
      onSuccess?.();
    } finally {
      setIsPending(false);
    }
  }, [body, parentId, onSubmitComment, onSuccess]);

  return (
    <form
      className={`flex flex-col gap-2 ${className}`}
      onSubmit={e => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className='sr-only' htmlFor={`comment-${formId}-${parentId ?? 'root'}`}>
        Comment
      </label>
      <textarea
        id={`comment-${formId}-${parentId ?? 'root'}`}
        name='body'
        rows={3}
        maxLength={MAX}
        value={body}
        onChange={e => setBody(e.target.value)}
        placeholder='Write a comment…'
        className='w-full resize-y rounded-lg border border-dev-accent/30 bg-dev-bg px-3 py-2 text-dev-text placeholder:text-dev-secondary/70 focus:border-dev-accent focus:outline-none focus:ring-1 focus:ring-dev-accent'
        disabled={isPending}
      />
      <div className='flex flex-wrap items-center justify-between gap-2 text-sm text-dev-secondary'>
        <span>
          {body.length}/{MAX}
        </span>
        <button
          type='submit'
          disabled={disabled}
          className='rounded-lg bg-dev-accent px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50'
        >
          {isPending ? 'Posting…' : submitLabel}
        </button>
      </div>
      {error ? <p className='text-sm text-red-600'>{error}</p> : null}
    </form>
  );
}

export default CommentForm;
