export interface CommentAuthor {
  id: string;
  name: string;
}

export interface CommentRecord {
  id: string;
  postSlug: string;
  body: string;
  authorId: string;
  authorName: string;
  parentId: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CommentNode extends CommentRecord {
  replies: CommentNode[];
}

export interface CommentSnapshot {
  comments: CommentNode[];
  commentCount: number;
}

export interface CommentFieldErrors {
  body?: string;
  name?: string;
}

export type CommentActionResult<T> =
  | {
      ok: true;
      data: T;
      message?: string;
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: CommentFieldErrors;
    };
