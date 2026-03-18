interface CommentCountBadgeProps {
  count: number;
  variant?: "default" | "inverted";
  className?: string;
}

function CommentCountBadge({
  count,
  variant = "default",
  className = "",
}: CommentCountBadgeProps) {
  const variantStyles = {
    default: "border border-dev-text/20 bg-dev-card text-dev-text",
    inverted: "border border-white/20 bg-white/10 text-white",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${variantStyles[variant]} ${className}`}
    >
      {count} comment{count === 1 ? "" : "s"}
    </span>
  );
}

export default CommentCountBadge;
