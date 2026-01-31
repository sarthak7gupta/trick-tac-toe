interface LiveRegionProps {
  message: string;
  priority?: "polite" | "assertive";
}

export default function LiveRegion({
  message,
  priority = "polite",
}: LiveRegionProps) {
  return (
    <div
      role="status"
      aria-live={priority}
      aria-atomic="true"
      className="sr-only"
    >
      {message}
    </div>
  );
}
