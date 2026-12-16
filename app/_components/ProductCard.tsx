import { formatPrice, outOfTierLabel } from '@/lib/recommendations';
import type { BudgetChoice, RecommendedProduct } from '@/lib/recommendations';

interface ProductCardProps {
  product: RecommendedProduct;
  choice: BudgetChoice;
}

export default function ProductCard({ product, choice }: ProductCardProps) {
  const bandLabel = outOfTierLabel(product, choice);
  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="rounded-xl border border-zinc-100 px-4 py-3 space-y-2 dark:border-zinc-800"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{product.name}</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{product.brand}</p>
        </div>
        <p className="shrink-0 text-sm font-semibold">{formatPrice(product.price_inr)}</p>
      </div>

      {bandLabel && (
        <p
          data-testid={`product-band-${product.id}`}
          className="inline-block rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
        >
          {bandLabel}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {product.key_ingredients.map((ingredient) => (
          <span
            key={ingredient}
            className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {ingredient.replaceAll('_', ' ')}
          </span>
        ))}
      </div>

      <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{product.why}</p>
    </article>
  );
}
