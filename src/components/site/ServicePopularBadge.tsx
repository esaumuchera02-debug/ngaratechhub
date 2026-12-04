const POPULAR = new Set([
  "Bulk Printing",
  "Bulk Photocopying",
  "Document Printing",
  "Business Cards",
  "Stickers & Product Labels",
]);

export function ServicePopularBadge({ name }: { name: string }) {
  if (!POPULAR.has(name)) return null;
  return <span className="absolute right-3 top-3 z-10 rounded-full border border-border bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-sm">Popular</span>;
}