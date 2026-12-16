import ProductImage from '@/app/_components/ProductImage';
import { formatPrice, outOfTierLabel } from '@/lib/recommendations';
import type { BudgetChoice, RecommendedProduct } from '@/lib/recommendations';

interface ProductCardProps {
  product: RecommendedProduct;
  choice: BudgetChoice;
}

// One wide row. From `sm:` the picture fills the left side at full height; below
// it, a small picture sits beside the name and price and the rest runs full width.
export default function ProductCard({ product, choice }: ProductCardProps) {
  const bandLabel = outOfTierLabel(product, choice);
  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 overflow-hidden rounded-2xl border border-surface-border bg-surface p-4 shadow-sm transition duration-200 hover:border-brand/40 hover:shadow-lg sm:grid-cols-[11rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-0 sm:p-0 md:grid-cols-[13rem_minmax(0,1fr)]"
    >
      <div className="relative min-h-24 rounded-xl bg-brand-soft sm:row-span-2 sm:min-h-48 sm:rounded-none">
        <ProductImage product={product} />
      </div>

      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-6 sm:pt-6">
        <div className="min-w-0">
          <h3 className="text-base leading-snug font-semibold break-words text-foreground sm:text-lg">
            {product.name}
          </h3>
          <p className="mt-0.5 text-sm text-muted">{product.brand}</p>
        </div>
        <p className="shrink-0 text-lg leading-snug font-semibold text-brand tabular-nums sm:text-xl">
          {formatPrice(product.price_inr)}
        </p>
      </div>

      <div className="col-span-2 flex min-w-0 flex-col items-start gap-4 sm:col-span-1 sm:col-start-2 sm:px-6 sm:pt-4 sm:pb-6">
        {bandLabel && (
          <p
            data-testid={`product-band-${product.id}`}
            className="rounded-full border border-sage/60 px-2.5 py-1 text-xs font-medium text-foreground"
          >
            {bandLabel}
          </p>
        )}

        <ul aria-label="Key ingredients" className="flex flex-wrap gap-2">
          {product.key_ingredients.map((ingredient) => (
            <li
              key={ingredient}
              className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand capitalize"
            >
              {ingredient.replaceAll('_', ' ')}
            </li>
          ))}
        </ul>

        <div className="w-full border-t border-surface-border pt-4">
          <p className="text-sm font-semibold text-brand">Why this suits you</p>
          <p className="mt-1 max-w-prose text-sm leading-relaxed text-foreground">{product.why}</p>
        </div>
      </div>
    </article>
  );
}
