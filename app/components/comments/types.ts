export interface CommentAuthorDTO {
  id: string;
  name: string;
}

export interface CommentDTO {
  id: string;
  body: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: CommentAuthorDTO;
  replies: CommentDTO[];
}
