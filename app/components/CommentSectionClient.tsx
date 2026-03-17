"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  createCommentAction,
  deleteCommentAction,
  editCommentAction,
  signInCommentAuthorAction,
  signOutCommentAuthorAction,
} from "@/app/actions/comments";
import CommentCountBadge from "@/app/components/CommentCountBadge";
import CommentForm from "@/app/components/CommentForm";
import CommentIdentityForm from "@/app/components/CommentIdentityForm";
import CommentItem from "@/app/components/CommentItem";
import { CommentActionResult, CommentAuthor, CommentNode, CommentSnapshot } from "@/lib/comments-types";

interface CommentSectionClientProps {
  postSlug: string;
  initialComments: CommentNode[];
  initialCommentCount: number;
  initialAuthor: CommentAuthor | null;
  className?: string;
}

function CommentSectionClient({
  postSlug,
  initialComments,
  initialCommentCount,
  initialAuthor,
  className = "",
}: CommentSectionClientProps) {
  const router = useRouter();
  const signInSectionRef = useRef<HTMLDivElement>(null);
  const [comments, setComments] = useState(initialComments);
  const [commentCount, setCommentCount] = useState(initialCommentCount);
  const [currentAuthor, setCurrentAuthor] = useState(initialAuthor);
  const [activeReplyCommentId, setActiveReplyCommentId] = useState<string | null>(null);
  const [sectionMessage, setSectionMessage] = useState("");
  const [isSigningOut, startSignOutTransition] = useTransition();

  function applySnapshot(snapshot: CommentSnapshot): void {
    setComments(snapshot.comments);
    setCommentCount(snapshot.commentCount);
  }

  async function handleMutation(
    mutation: Promise<CommentActionResult<CommentSnapshot>>,
  ): Promise<CommentActionResult<CommentSnapshot>> {
    const result = await mutation;

    if (!result.ok) {
      setSectionMessage(result.message);
      return result;
    }

    applySnapshot(result.data);
    setActiveReplyCommentId(null);
    setSectionMessage(result.message ?? "");
    router.refresh();
    return result;
  }

  async function handleSignIn(
    name: string,
  ): Promise<CommentActionResult<{ author: CommentAuthor }>> {
    const result = await signInCommentAuthorAction({ name });

    if (!result.ok) {
      setSectionMessage(result.message);
      return result;
    }

    setCurrentAuthor(result.data.author);
    setSectionMessage(result.message ?? "");
    router.refresh();
    return result;
  }

  function handleRequestSignIn(): void {
    signInSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function handleSignOut(): void {
    startSignOutTransition(async () => {
      const result = await signOutCommentAuthorAction();

      if (!result.ok) {
        setSectionMessage(result.message);
        return;
      }

      setCurrentAuthor(null);
      setActiveReplyCommentId(null);
      setSectionMessage("");
      router.refresh();
    });
  }

  return (
    <section className={`flex w-full flex-col gap-6 ${className}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-semibold text-dev-text">Comments</h2>
          <CommentCountBadge count={commentCount} />
        </div>

        {currentAuthor ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-dev-secondary">
            <span>Commenting as {currentAuthor.name}</span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="rounded-full border border-dev-text/15 px-3 py-1 text-dev-text transition hover:bg-dev-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSigningOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        ) : null}
      </div>

      <div ref={signInSectionRef} className="flex flex-col gap-4">
        {currentAuthor ? (
          <CommentForm
            submitLabel="Post comment"
            placeholder="Share your thoughts on this post..."
            onSubmit={(body) =>
              handleMutation(
                createCommentAction({
                  postSlug,
                  body,
                }),
              )
            }
          />
        ) : (
          <CommentIdentityForm onSignIn={handleSignIn} />
        )}

        {sectionMessage ? (
          <p className="text-sm text-dev-secondary">{sectionMessage}</p>
        ) : null}
      </div>

      {comments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-dev-text/20 bg-dev-card px-5 py-10 text-center text-dev-secondary">
          Be the first to comment.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentAuthorId={currentAuthor?.id}
              isAuthenticated={currentAuthor !== null}
              activeReplyCommentId={activeReplyCommentId}
              onReply={(parentId, body) =>
                handleMutation(
                  createCommentAction({
                    postSlug,
                    parentId,
                    body,
                  }),
                )
              }
              onEdit={(commentId, body) =>
                handleMutation(
                  editCommentAction({
                    commentId,
                    postSlug,
                    body,
                  }),
                )
              }
              onDelete={(commentId) =>
                handleMutation(
                  deleteCommentAction({
                    commentId,
                    postSlug,
                  }),
                )
              }
              onToggleReply={setActiveReplyCommentId}
              onRequestSignIn={handleRequestSignIn}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default CommentSectionClient;
