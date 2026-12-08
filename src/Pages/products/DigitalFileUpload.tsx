import {
  FileText,
  Upload,
  X,
} from "lucide-react";

import type { RefCallback, RefObject } from "react";
import type { ProductFileRecord } from "@/services/productsService";
import Button from "@/components/ui/Button";

interface Props {
  file: File | null;
  existingFile?: ProductFileRecord | null;
  inputRef: RefObject<HTMLInputElement | null>;
  validationTargetRef: RefCallback<HTMLElement>;
  error?: string;
  onChange: (file: File | null) => void;
  onRemoveExisting?: () => void;
  loading?: boolean;
}

const DigitalFileUpload = ({
  file,
  existingFile = null,
  inputRef,
  validationTargetRef,
  error,
  onChange,
  onRemoveExisting,
  loading = false,
}: Props) => {
  /* =========================================================
     SKELETON
  ========================================================= */

  if (loading) {
    return (
      <section
        className="w-full! min-w-0! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! shadow-[var(--vs-shadow-utility-sm)]! sm:p-[var(--vs-space-5)]!"
        role="status"
        aria-label="Chargement du fichier numérique"
      >
        <div>
          {/* Header */}

          <div className="flex! items-center! gap-[var(--vs-space-2-5)]!">
            <div className="skeleton h-7! w-7! shrink-0! rounded-[var(--vs-radius-full)]!" />

            <div className="min-w-0! flex-1!">
              <div className="skeleton h-3.5! w-24! rounded-[var(--vs-radius-md)]!" />

              <div className="skeleton mt-[var(--vs-space-1-5)]! h-2.5! w-36! max-w-full! rounded-[var(--vs-radius-md)]!" />
            </div>
          </div>

          {/* Upload area */}

          <div className="skeleton mt-[var(--vs-space-4)]! h-28! w-full! rounded-[var(--vs-radius-2xl)]!" />
        </div>
      </section>
    );
  }

  return (
    <section
      ref={validationTargetRef}
      tabIndex={-1}
      aria-labelledby="digital-file-heading"
      className="w-full! min-w-0! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! shadow-[var(--vs-shadow-utility-sm)]! transition-all! duration-200! focus:outline-none! focus:ring-2! focus:ring-[color:var(--vs-color-primary-500)]/40! focus:ring-offset-2! sm:p-[var(--vs-space-5)]!"
    >
      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="flex! items-center! gap-[var(--vs-space-2-5)]!">
        <div className="flex! h-7! w-7! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-neutral-900)]! text-[color:var(--vs-color-neutral-0)]!">
          <FileText
            size={13}
            strokeWidth={1.9}
          />
        </div>

        <div className="min-w-0!">
          <h2
            id="digital-file-heading"
            className="app-section-title text-[color:var(--vs-color-text-primary)]!"
          >
            Fichier numérique
          </h2>

          <p className="mt-0.5! truncate! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
            Fichier associé au produit numérique.
          </p>
        </div>
      </div>

      {/* =====================================================
          INPUT
      ===================================================== */}

      <input
        ref={inputRef}
        type="file"
        hidden
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "digital-file-error" : undefined}
        onChange={(event) => {
          onChange(
            event.target.files?.[0] ?? null,
          );

          event.target.value = "";
        }}
      />

      {/* =====================================================
          EMPTY STATE
      ===================================================== */}

      {!file && existingFile ? (
        <div className="mt-[var(--vs-space-4)]! flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-3)]! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! p-[var(--vs-space-3)]!">
          <div className="flex! min-w-0! flex-1! items-center! gap-[var(--vs-space-3)]!">
            <div className="flex! h-9! w-9! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! text-[color:var(--vs-color-action-link-text)]! shadow-[var(--vs-shadow-utility-sm)]!">
              <FileText size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0! flex-1!">
              <p className="truncate! text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]!">
                {existingFile.file_name}
              </p>
              <p className="mt-0.5! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]! sm:text-[length:var(--vs-font-size-10)]!">
                {formatFileSize(existingFile.file_size)}
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            type="button"
            onClick={() => inputRef.current?.click()}
            className="shrink-0!"
          >
            Remplacer
          </Button>
          <button
            type="button"
            onClick={onRemoveExisting}
            aria-label="Retirer le fichier numérique enregistré"
            className="flex! h-8! w-8! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-xl)]! text-[color:var(--vs-color-text-muted)]! hover:bg-[color:var(--vs-color-status-error-surface)]! hover:text-[color:var(--vs-color-danger-500)]!"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : !file ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`
            group!
            mt-[var(--vs-space-4)]!
            flex!
            min-h-28!
            w-full!
            cursor-pointer!
            flex-col!
            items-center!
            justify-center!
            gap-[var(--vs-space-1-5)]!
            rounded-[var(--vs-radius-2xl)]!
            border!
            border-dashed!
            bg-[color:var(--vs-color-surface-canvas)]!
            px-[var(--vs-space-4)]!
            py-[var(--vs-space-5)]!
            text-center!
            transition-all!
            duration-200!
            hover:bg-[color:var(--vs-color-state-selected-surface)]/30!
            active:scale-[0.995]!
            ${
              error
                ? "border-[color:var(--vs-color-palette-red-300)]! hover:border-[color:var(--vs-color-palette-red-400)]!"
                : "border-[color:var(--vs-color-border-default)]! hover:border-[color:var(--vs-color-palette-blue-400)]!"
            }
          `}
        >
          {/* Icon */}

          <div
            className="
              flex!
              h-9!
              w-9!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-xl)]!
              border!
              border-[color:var(--vs-color-border-default)]!
              bg-[color:var(--vs-color-surface-card)]!
              text-[color:var(--vs-color-text-muted)]!
              shadow-[var(--vs-shadow-utility-sm)]!
              transition-all!
              duration-200!
              group-hover:border-[color:var(--vs-color-status-info-border)]!
              group-hover:text-[color:var(--vs-color-action-link-text)]!
            "
          >
            <Upload
              size={16}
              strokeWidth={1.9}
            />
          </div>

          {/* Primary text */}

          <span className="mt-0.5! text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-neutral-700)]! transition-colors! group-hover:text-[color:var(--vs-color-action-link-text)]!">
            Choose file
          </span>

          {/* Secondary text */}

          <span className="text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
            PDF, ZIP, PNG, JPG, etc.
          </span>
        </button>
      ) : (
        /* ===================================================
           FILE SELECTED
        =================================================== */

        <div className="mt-[var(--vs-space-4)]! flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-3)]! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! p-[var(--vs-space-3)]! transition-all! duration-200!">
          {/* File info */}

          <div className="flex! min-w-0! flex-1! items-center! gap-[var(--vs-space-3)]!">
            <div className="flex! h-9! w-9! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! text-[color:var(--vs-color-action-link-text)]! shadow-[var(--vs-shadow-utility-sm)]!">
              <FileText
                size={16}
                strokeWidth={1.9}
              />
            </div>

            <div className="min-w-0! flex-1!">
              <p className="truncate! text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
                {file.name}
              </p>

              <p className="mt-0.5! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]! sm:text-[length:var(--vs-font-size-10)]!">
                {formatFileSize(file.size)}
              </p>
            </div>
          </div>

          {/* Remove */}

          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Retirer le fichier"
            className="
              flex!
              h-8!
              w-8!
              shrink-0!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-xl)]!
              text-[color:var(--vs-color-text-muted)]!
              transition-all!
              duration-150!
              hover:bg-[color:var(--vs-color-status-error-surface)]!
              hover:text-[color:var(--vs-color-danger-500)]!
              active:scale-90!
            "
          >
            <X
              size={14}
              strokeWidth={1.9}
            />
          </button>
        </div>
      )}

      {/* =====================================================
          ERROR
      ===================================================== */}

      {error && (
        <p
          id="digital-file-error"
          className="mt-[var(--vs-space-2)]! text-[length:var(--vs-font-size-10)]! font-semibold! leading-relaxed! text-[color:var(--vs-color-danger-500)]!"
        >
          {error}
        </p>
      )}
    </section>
  );
};

/* =========================================================
   FILE SIZE
========================================================= */

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export default DigitalFileUpload;