import { getCurrentCommentAuthor } from "@/lib/comment-auth";
import { getCommentCount, getCommentsForPost } from "@/lib/comments-store";

import CommentSectionClient from "@/app/components/CommentSectionClient";

interface CommentSectionProps {
  postSlug: string;
  className?: string;
}

function CommentSection(props: CommentSectionProps) {
  return <CommentSectionContent {...props} />;
}

async function CommentSectionContent(props: CommentSectionProps) {
  const { postSlug, className = "" } = props;
  const [comments, commentCount, currentAuthor] = await Promise.all([
    getCommentsForPost(postSlug),
    getCommentCount(postSlug),
    getCurrentCommentAuthor(),
  ]);

  return (
    <CommentSectionClient
      postSlug={postSlug}
      initialComments={comments}
      initialCommentCount={commentCount}
      initialAuthor={currentAuthor}
      className={className}
    />
  );
}

export default CommentSection;
