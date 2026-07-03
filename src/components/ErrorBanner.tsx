interface ErrorBannerProps {
  message: string;
  details?: string;
  onDismiss?: () => void;
}

export function ErrorBanner({ message, details, onDismiss }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-malicious/40 bg-malicious/10 px-4 py-3 text-sm animate-fade-up"
    >
      <span className="mt-0.5 font-mono text-malicious">✕</span>
      <div className="flex-1">
        <p className="font-medium text-ink">{message}</p>
        {details && <p className="mt-1 font-mono text-xs text-dim">{details}</p>}
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="focus-ring rounded text-dim hover:text-ink"
          aria-label="Dismiss error"
        >
          ✕
        </button>
      )}
    </div>
  );
}
