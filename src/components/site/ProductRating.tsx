import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export function ProductRating({
  productId,
  onClick,
  compact = false,
}: {
  productId: string;
  onClick?: () => void;
  compact?: boolean;
}) {
  const { data } = useQuery({
    queryKey: ["product-rating-summary", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_reviews")
        .select("rating")
        .eq("product_id", productId)
        .eq("status", "approved")
        .limit(500);
      if (error) throw error;
      const rows = data ?? [];
      return {
        count: rows.length,
        average: rows.length
          ? rows.reduce((sum, row) => sum + row.rating, 0) / rows.length
          : 0,
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  if (!data) return null;

  if (!data.count) {
    return (
      <span className={compact ? "text-[11px] text-muted-foreground" : "text-xs text-muted-foreground"}>
        No reviews yet
      </span>
    );
  }

  const content = (
    <span className={`inline-flex items-center gap-1.5 ${compact ? "text-[11px]" : "text-xs"} font-semibold`}>
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
      <span>{data.average.toFixed(1)}</span>
      <span className="font-normal text-muted-foreground">
        ({data.count} {data.count === 1 ? "review" : "reviews"})
      </span>
    </span>
  );

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      aria-label={`Read ${data.count} customer reviews, rated ${data.average.toFixed(1)} out of 5`}
    >
      {content}
    </button>
  ) : (
    <span>{content}</span>
  );
}
