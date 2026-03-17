export function isCommentsDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}
