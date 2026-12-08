const MarketplaceSkeleton = () => {
  return (
    <section className="w-full! min-w-0!">
      {/* =================================================
          TOOLBAR
      ================================================= */}

      <div className="mb-[var(--vs-space-5)]! flex! flex-col! gap-[var(--vs-space-3)]! sm:flex-row! sm:items-center! sm:justify-between!">
        <div className="skeleton h-10! w-full! rounded-[var(--vs-radius-lg)]! sm:max-w-[var(--vs-size-search-max-width)]!" />

        <div className="skeleton h-10! w-28! rounded-[var(--vs-radius-lg)]!" />
      </div>

      {/* =================================================
          LIST
      ================================================= */}

      <div className="min-w-0! overflow-hidden! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]!">
        {/* Header */}

        <div className="hidden! h-10! items-center! gap-[var(--vs-space-4)]! border-b! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! px-[var(--vs-space-4)]! sm:flex!">
          <div className="skeleton h-2.5! w-16! flex-1! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton h-2.5! w-10! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton h-2.5! w-10! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton h-2.5! w-10! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton h-2.5! w-12! rounded-[var(--vs-radius-md)]!" />
        </div>

        {/* Rows */}

        {Array.from({
          length: 7,
        }).map((_, index) => (
          <ProductRowSkeleton
            key={index}
          />
        ))}

        {/* Footer */}

        <div className="border-t! border-[color:var(--vs-color-border-subtle)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3)]!">
          <div className="skeleton h-2.5! w-20! rounded-[var(--vs-radius-md)]!" />
        </div>
      </div>
    </section>
  );
};

const ProductRowSkeleton = () => {
  return (
    <div className="border-b! border-[color:var(--vs-color-border-subtle)]! px-[var(--vs-space-3-5)]! py-[var(--vs-space-3-5)]! last:border-b-0! sm:px-[var(--vs-space-4)]!">
      <div className="flex! items-center! gap-[var(--vs-space-3)]!">
        <div className="skeleton h-12! w-12! shrink-0! rounded-[var(--vs-radius-xl)]!" />

        <div className="min-w-0! flex-1! space-y-[var(--vs-space-2)]!">
          <div className="skeleton h-3! w-40! max-w-[70%]! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton h-2.5! w-28! rounded-[var(--vs-radius-md)]!" />
        </div>

        <div className="hidden! w-32! sm:block!">
          <div className="skeleton h-3! w-20! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton mt-[var(--vs-space-1-5)]! h-2.5! w-8! rounded-[var(--vs-radius-md)]!" />
        </div>

        <div className="hidden! w-20! lg:block!">
          <div className="skeleton h-3! w-8! rounded-[var(--vs-radius-md)]!" />
        </div>

        <div className="hidden! w-28! lg:block!">
          <div className="skeleton h-3! w-10! rounded-[var(--vs-radius-md)]!" />
        </div>

        <div className="hidden! w-28! sm:block!">
          <div className="skeleton h-2.5! w-14! rounded-[var(--vs-radius-md)]!" />
        </div>
      </div>
    </div>
  );
};

export default MarketplaceSkeleton;