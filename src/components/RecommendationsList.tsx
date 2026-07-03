export function RecommendationsList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((rec, i) => (
        <li key={i} className="flex items-start gap-2.5 text-sm text-ink">
          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
          <span className="leading-relaxed">{rec}</span>
        </li>
      ))}
    </ul>
  );
}
