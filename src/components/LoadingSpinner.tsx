export function LoadingSpinner({ label = "Scanning" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 font-mono text-sm text-dim" role="status" aria-live="polite">
      <span className="relative flex h-4 w-4">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand/40" />
        <span className="relative inline-flex h-4 w-4 rounded-full border-2 border-brand border-t-transparent animate-spin" />
      </span>
      <span>
        {label}
        <span className="animate-blink">_</span>
      </span>
    </div>
  );
}
