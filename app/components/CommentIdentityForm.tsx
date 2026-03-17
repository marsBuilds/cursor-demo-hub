"use client";

import { FormEvent, useState, useTransition } from "react";
import * as v from "valibot";

import { commentNameSchema } from "@/lib/comment-schemas";
import { CommentActionResult, CommentAuthor } from "@/lib/comments-types";

interface CommentIdentityFormProps {
  onSignIn: (name: string) => Promise<CommentActionResult<{ author: CommentAuthor }>>;
  className?: string;
}

function CommentIdentityForm({
  onSignIn,
  className = "",
}: CommentIdentityFormProps) {
  const [name, setName] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const parsedName = v.safeParse(commentNameSchema, name);

    if (!parsedName.success) {
      setErrorMessage(parsedName.issues[0]?.message ?? "Enter a valid display name.");
      return;
    }

    setErrorMessage("");

    startTransition(async () => {
      const result = await onSignIn(parsedName.output);

      if (!result.ok) {
        setErrorMessage(result.fieldErrors?.name ?? result.message);
        return;
      }

      setName("");
    });
  }

  return (
    <form
      id="comment-sign-in"
      onSubmit={handleSubmit}
      className={`rounded-2xl border border-dev-text/15 bg-dev-card p-5 ${className}`}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h3 className="text-lg font-semibold text-dev-text">Sign in to comment</h3>
          <p className="text-sm text-dev-secondary">
            This demo uses a browser-scoped display name so you can post, edit, and delete your own comments.
          </p>
        </div>

        <div className="flex flex-col gap-3 md:flex-row">
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Display name"
            disabled={isPending}
            className="min-w-0 flex-1 rounded-xl border border-dev-text/15 bg-white px-4 py-3 text-dev-text outline-none transition focus:border-dev-accent disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isPending}
            className="rounded-xl bg-dev-accent px-4 py-3 font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Signing in..." : "Continue"}
          </button>
        </div>

        {errorMessage ? (
          <p className="text-sm text-red-600">{errorMessage}</p>
        ) : (
          <p className="text-xs text-dev-secondary">No password required.</p>
        )}
      </div>
    </form>
  );
}

export default CommentIdentityForm;
