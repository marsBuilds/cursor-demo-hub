"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";

import CommentForm from "@/app/components/CommentForm";
import { CommentActionResult, CommentNode, CommentSnapshot } from "@/lib/comments-types";

interface CommentItemProps {
  comment: CommentNode;
  currentAuthorId: string | undefined;
  isAuthenticated: boolean;
  activeReplyCommentId: string | null;
  onReply: (
    parentId: string,
    body: string,
  ) => Promise<CommentActionResult<CommentSnapshot>>;
  onEdit: (
    commentId: string,
    body: string,
  ) => Promise<CommentActionResult<CommentSnapshot>>;
  onDelete: (commentId: string) => Promise<CommentActionResult<CommentSnapshot>>;
  onToggleReply: (commentId: string | null) => void;
  onRequestSignIn: () => void;
  className?: string;
}

function CommentItem({
  comment,
  currentAuthorId,
  isAuthenticated,
  activeReplyCommentId,
  onReply,
  onEdit,
  onDelete,
  onToggleReply,
  onRequestSignIn,
  className = "",
}: CommentItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const isOwner = comment.authorId === currentAuthorId;
  const isReplying = activeReplyCommentId === comment.id;

  const formattedTimestamp = useMemo(
    () => format(new Date(comment.createdAt), "MMM d, yyyy 'at' h:mm a"),
    [comment.createdAt],
  );

  const wasEdited =
    new Date(comment.updatedAt).getTime() - new Date(comment.createdAt).getTime() > 1000;

  async function handleDelete(): Promise<void> {
    const confirmed = window.confirm("Delete this comment?");

    if (!confirmed) {
      return;
    }

    setIsDeleting(true);
    await onDelete(comment.id);
    setIsDeleting(false);
  }

  return (
    <div className={`rounded-2xl border border-dev-text/10 bg-white p-4 ${className}`}>
      <div className="flex flex-col gap-4">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-dev-accent/15 text-sm font-semibold text-dev-accent">
            {comment.authorName.slice(0, 1).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-medium text-dev-text">{comment.authorName}</span>
              <span className="text-xs text-dev-secondary">{formattedTimestamp}</span>
              {wasEdited && !comment.deletedAt ? (
                <span className="text-xs text-dev-secondary">edited</span>
              ) : null}
            </div>

            <div className="mt-2 text-sm leading-6 text-dev-text">
              {comment.deletedAt ? (
                <p className="italic text-dev-secondary">Comment removed</p>
              ) : isEditing ? (
                <CommentForm
                  key={`edit-${comment.id}`}
                  initialValue={comment.body}
                  submitLabel="Save changes"
                  placeholder="Update your comment..."
                  variant="nested"
                  onSubmit={(body) => onEdit(comment.id, body)}
                  onCancel={() => setIsEditing(false)}
                />
              ) : (
                <p className="whitespace-pre-wrap">{comment.body}</p>
              )}
            </div>

            {!comment.deletedAt ? (
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-dev-secondary">
                {comment.parentId === null ? (
                  isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => onToggleReply(isReplying ? null : comment.id)}
                      className="transition hover:text-dev-accent"
                    >
                      {isReplying ? "Cancel reply" : "Reply"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onRequestSignIn}
                      className="transition hover:text-dev-accent"
                    >
                      Sign in to reply
                    </button>
                  )
                ) : null}

                {isOwner ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsEditing((currentState) => !currentState)}
                      className="transition hover:text-dev-accent"
                    >
                      {isEditing ? "Cancel edit" : "Edit"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="transition hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {isReplying ? (
          <div className="ml-4 border-l border-dev-text/10 pl-4 md:ml-10 md:pl-6">
            <CommentForm
              submitLabel="Post reply"
              placeholder={`Reply to ${comment.authorName}...`}
              variant="nested"
              onSubmit={(body) => onReply(comment.id, body)}
              onCancel={() => onToggleReply(null)}
            />
          </div>
        ) : null}

        {comment.replies.length > 0 ? (
          <div className="ml-4 flex flex-col gap-3 border-l border-dev-text/10 pl-4 md:ml-10 md:pl-6">
            {comment.replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                currentAuthorId={currentAuthorId}
                isAuthenticated={isAuthenticated}
                activeReplyCommentId={activeReplyCommentId}
                onReply={onReply}
                onEdit={onEdit}
                onDelete={onDelete}
                onToggleReply={onToggleReply}
                onRequestSignIn={onRequestSignIn}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default CommentItem;
