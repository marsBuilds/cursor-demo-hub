/** URL slug for a blog post, derived from its title (matches routing in `app/posts/[...slug]`). */
export function titleToPostSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}
