"use client";

import { FormEvent, useState, useTransition } from "react";
import * as v from "valibot";

import { commentBodySchema, MAX_COMMENT_LENGTH } from "@/lib/comment-schemas";
import { CommentActionResult, CommentSnapshot } from "@/lib/comments-types";

interface CommentFormProps {
  initialValue?: string;
  submitLabel?: string;
  placeholder?: string;
  variant?: "default" | "nested";
  onSubmit: (body: string) => Promise<CommentActionResult<CommentSnapshot>>;
  onCancel?: () => void;
  className?: string;
}

function CommentForm({
  initialValue = "",
  submitLabel = "Post comment",
  placeholder = "Share your thoughts...",
  variant = "default",
  onSubmit,
  onCancel,
  className = "",
}: CommentFormProps) {
  const [body, setBody] = useState(initialValue);
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const variantStyles = {
    default: "bg-dev-card",
    nested: "bg-white",
  };

  const remainingCharacters = MAX_COMMENT_LENGTH - body.length;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const parsedBody = v.safeParse(commentBodySchema, body);

    if (!parsedBody.success) {
      setErrorMessage(parsedBody.issues[0]?.message ?? "Enter a comment before submitting.");
      return;
    }

    setErrorMessage("");

    startTransition(async () => {
      const result = await onSubmit(parsedBody.output);

      if (!result.ok) {
        setErrorMessage(result.fieldErrors?.body ?? result.message);
        return;
      }

      setBody("");
      onCancel?.();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl border border-dev-text/15 p-4 ${variantStyles[variant]} ${className}`}
    >
      <div className="flex flex-col gap-3">
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder={placeholder}
          maxLength={MAX_COMMENT_LENGTH}
          disabled={isPending}
          rows={variant === "nested" ? 3 : 4}
          className="w-full resize-y rounded-xl border border-dev-text/15 bg-white px-4 py-3 text-dev-text outline-none transition focus:border-dev-accent disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-dev-secondary">
              {remainingCharacters} character{remainingCharacters === 1 ? "" : "s"} remaining
            </span>
            {errorMessage ? <p className="text-sm text-red-600">{errorMessage}</p> : null}
          </div>

          <div className="flex gap-3">
            {onCancel ? (
              <button
                type="button"
                onClick={onCancel}
                disabled={isPending}
                className="rounded-xl border border-dev-text/15 px-4 py-2 text-sm font-medium text-dev-text transition hover:bg-dev-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
            ) : null}

            <button
              type="submit"
              disabled={isPending || body.trim().length === 0}
              className="rounded-xl bg-dev-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? "Saving..." : submitLabel}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

export default CommentForm;
