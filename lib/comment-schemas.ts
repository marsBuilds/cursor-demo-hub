import * as v from "valibot";

export const MAX_COMMENT_LENGTH = 500;
export const MAX_COMMENT_NAME_LENGTH = 40;
export const MIN_COMMENT_NAME_LENGTH = 2;

const commentIdSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1, "Missing comment id"),
);

const postSlugSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid post identifier"),
);

export const commentBodySchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1, "Comment cannot be empty"),
  v.maxLength(
    MAX_COMMENT_LENGTH,
    `Comments must be ${MAX_COMMENT_LENGTH} characters or fewer`,
  ),
);

export const commentNameSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(
    MIN_COMMENT_NAME_LENGTH,
    `Name must be at least ${MIN_COMMENT_NAME_LENGTH} characters`,
  ),
  v.maxLength(
    MAX_COMMENT_NAME_LENGTH,
    `Name must be ${MAX_COMMENT_NAME_LENGTH} characters or fewer`,
  ),
);

export const signInCommentAuthorSchema = v.object({
  name: commentNameSchema,
});

export const createCommentSchema = v.object({
  postSlug: postSlugSchema,
  body: commentBodySchema,
  parentId: v.optional(v.nullable(commentIdSchema)),
});

export const editCommentSchema = v.object({
  commentId: commentIdSchema,
  postSlug: postSlugSchema,
  body: commentBodySchema,
});

export const deleteCommentSchema = v.object({
  commentId: commentIdSchema,
  postSlug: postSlugSchema,
});

export type SignInCommentAuthorInput = v.InferOutput<
  typeof signInCommentAuthorSchema
>;
export type CreateCommentInput = v.InferOutput<typeof createCommentSchema>;
export type EditCommentInput = v.InferOutput<typeof editCommentSchema>;
export type DeleteCommentInput = v.InferOutput<typeof deleteCommentSchema>;
