import {
  PackageOpen,
} from "lucide-react";

import ProductRow, {
  type MarketplaceProduct,
} from "../marketplace/ProductRow";

type MarketplaceListProps = {
  products: MarketplaceProduct[];
};

const MarketplaceList = ({
  products,
}: MarketplaceListProps) => {
  return (
    <div className="min-w-0! overflow-hidden! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]!">

      {/* ===============================================
          TABLE HEADER
      =============================================== */}

      <div
        className="
          hidden!
          items-center!
          gap-[var(--vs-space-4)]!
          border-b!
          border-[color:var(--vs-color-border-default)]!
          bg-[color:var(--vs-color-surface-canvas)]!
          px-[var(--vs-space-4)]!
          py-[var(--vs-space-2-5)]!
          text-[length:var(--vs-font-size-9)]!
          font-semibold!
          uppercase!
          tracking-wide!
          text-[color:var(--vs-color-text-muted)]!
          sm:flex!
        "
      >
        <div className="min-w-0! flex-1!">
          Product
        </div>

        <div className="w-32! shrink-0!">
          Price
        </div>

        <div className="w-20! shrink-0!">
          Ventes
        </div>

        <div className="w-28! shrink-0!">
          Stock
        </div>

        <div className="w-28! shrink-0!">
          Statut
        </div>
      </div>

      {/* ===============================================
          PRODUCTS
      =============================================== */}

      <div className="min-w-0!">
        {products.map((product) => (
          <ProductRow
            key={product.id}
            product={product}
          />
        ))}
      </div>

      {/* ===============================================
          FOOTER
      =============================================== */}

      <div className="flex! items-center! justify-between! border-t! border-[color:var(--vs-color-border-subtle)]! px-[var(--vs-space-3)]! py-[var(--vs-space-3)]! sm:px-[var(--vs-space-4)]!">
        <div className="flex! items-center! gap-[var(--vs-space-1-5)]!">
          <PackageOpen
            size={12}
            strokeWidth={1.8}
            className="text-[color:var(--vs-color-text-muted)]!"
          />

          <span className="text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
            {products.length} products
          </span>
        </div>
      </div>

    </div>
  );
};

export default MarketplaceList;