import {
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import Button from "@/components/ui/Button";

type MarketplaceErrorStateProps = {
  message?: string;
  onRetry?: () => void;
};

const MarketplaceErrorState = ({
  message = "Nous ne pouvons pas charger vos produits pour le moment.",
  onRetry,
}: MarketplaceErrorStateProps) => {
  return (
    <div
      className="
        flex!
        min-h-[var(--vs-size-empty-state-min-height)]!
        items-center!
        justify-center!
        px-[var(--vs-space-4)]!
        py-[var(--vs-space-10)]!
        sm:min-h-[var(--vs-size-empty-state-min-height-responsive)]!
      "
    >
      <div className="w-full! max-w-sm! text-center!">
        <div
          className="
            mx-auto!
            flex!
            h-11!
            w-11!
            items-center!
            justify-center!
            rounded-[var(--vs-radius-xl)]!
            border!
            border-[color:var(--vs-color-border-default)]!
            bg-[color:var(--vs-color-surface-card)]!
            text-[color:var(--vs-color-text-muted)]!
          "
        >
          <AlertCircle
            size={20}
            strokeWidth={1.7}
          />
        </div>

        <h3
          className="
            mt-[var(--vs-space-3)]!
            app-section-title
            text-[color:var(--vs-color-text-primary)]!
          "
        >
          Une erreur est survenue
        </h3>

        <p
          className="
            mt-[var(--vs-space-1-5)]!
            app-section-description
            text-[color:var(--vs-color-text-secondary)]!
          "
        >
          {message}
        </p>

        {onRetry && (
          <Button
            variant="secondary"
            type="button"
            onClick={onRetry}
            className="mt-[var(--vs-space-4)]!"
          >
            <RotateCcw
              size={12}
              strokeWidth={1.9}
            />

            Réessayer
          </Button>
        )}
      </div>
    </div>
  );
};

export default MarketplaceErrorState;