import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ImagePlus,
  Loader2,
  Mail,
  RotateCcw,
  UserRound,
} from "lucide-react";

import { supabase } from "@/lib/supabase";
import { getOwnedAvatarObjectPath } from "@/lib/avatarStorage";
import { getAvatarErrorMessage } from "@/lib/avatarImageUtils";
import {
  removeAvatarQuietly,
  uploadAndSaveAvatar,
} from "@/services/avatarService";
import { UserAuth } from "@/Context/Authcontext";
import { useProfile } from "@/Context/useProfile";
import Button from "@/components/ui/Button";
import PhoneNumberInput from "@/components/ui/PhoneNumberInput";
import { formControlClassName } from "@/components/ui/formControlStyles";
import {
  getBrowserPhoneCountry,
  getPhoneCountryCode,
} from "@/data/phoneCountries";

const inputClass = formControlClassName;

const GeneralSettings = () => {
  const { session } = UserAuth();

  const {
    profile,
    isLoading,
    error,
    refreshProfile,
  } = useProfile();

  const avatarInputRef =
    useRef<HTMLInputElement>(null);
  const previousProfile = useRef<typeof profile>(null);

  const [firstName, setFirstName] =
    useState("");
  const [lastName, setLastName] =
    useState("");
  const [phone, setPhone] =
    useState("");
  const [phoneCountryCode, setPhoneCountryCode] =
    useState<string>(() => getBrowserPhoneCountry() ?? "");
  const [avatarUrl, setAvatarUrl] =
    useState("");
  const [failedAvatarUrl, setFailedAvatarUrl] =
    useState<string | null>(null);

  const [isSaving, setIsSaving] =
    useState(false);
  const [isUploading, setIsUploading] =
    useState(false);

  const [success, setSuccess] =
    useState(false);
  const [saveError, setSaveError] =
    useState("");

  /* =========================================================
     PROFILE → FORM
  ========================================================= */

  useEffect(() => {
    if (!profile) {
      return;
    }

    const previous = previousProfile.current;
    previousProfile.current = profile;
    if (
      previous?.id === profile.id &&
      previous.first_name === profile.first_name &&
      previous.last_name === profile.last_name &&
      previous.phone === profile.phone &&
      previous.phone_country_code === profile.phone_country_code
    ) {
      setAvatarUrl(profile.avatar_url || "");
      return;
    }

    setFirstName(profile.first_name || "");
    setLastName(profile.last_name || "");
    setPhone(profile.phone || "");
    setPhoneCountryCode(
      profile.phone_country_code ||
        getPhoneCountryCode(profile.phone) ||
        getBrowserPhoneCountry() ||
        "",
    );
    setAvatarUrl(profile.avatar_url || "");
  }, [profile]);

  /* =========================================================
     RESET
  ========================================================= */

  const handleReset = () => {
    if (!profile) {
      return;
    }

    setFirstName(profile.first_name || "");
    setLastName(profile.last_name || "");
    setPhone(profile.phone || "");
    setPhoneCountryCode(
      profile.phone_country_code ||
        getPhoneCountryCode(profile.phone) ||
        getBrowserPhoneCountry() ||
        "",
    );
    setAvatarUrl(profile.avatar_url || "");

    setSuccess(false);
    setSaveError("");
  };

  /* =========================================================
     SAVE
  ========================================================= */

  const handleSave = async () => {
    if (!session?.user?.id) {
      setSaveError(
        "Votre session est introuvable.",
      );
      return;
    }

    if (!firstName.trim()) {
      setSaveError(
        "Veuillez renseigner votre prénom.",
      );
      return;
    }

    if (!lastName.trim()) {
      setSaveError(
        "Veuillez renseigner votre nom.",
      );
      return;
    }

    try {
      setIsSaving(true);
      setSuccess(false);
      setSaveError("");

      const previousAvatarPath = getOwnedAvatarObjectPath(
        profile?.avatar_url || "",
        session.user.id,
      );
      const nextAvatarPath = getOwnedAvatarObjectPath(
        avatarUrl.trim(),
        session.user.id,
      );

      const { error: updateError } =
        await supabase
          .from("profiles")
          .update({
            first_name:
              firstName.trim(),
            last_name:
              lastName.trim(),
            phone:
              phone.trim() || null,
            phone_country_code:
              phoneCountryCode || getPhoneCountryCode(phone),
            avatar_url:
              avatarUrl.trim() || null,
            updated_at:
              new Date().toISOString(),
          })
          .eq("id", session.user.id);

      if (updateError) {
        throw updateError;
      }

      if (
        previousAvatarPath &&
        nextAvatarPath &&
        previousAvatarPath !== nextAvatarPath
      ) {
        await removeAvatarQuietly(
          profile?.avatar_url || "",
          session.user.id,
        );
      }

      await refreshProfile();

      setSuccess(true);

      window.setTimeout(() => {
        setSuccess(false);
      }, 3000);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Nous ne pouvons pas enregistrer les modifications pour le moment.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  /* =========================================================
     AVATAR
  ========================================================= */

  const handleAvatarButtonClick = () => {
    avatarInputRef.current?.click();
  };

  const handleAvatarFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!session?.user?.id) {
      setSaveError(
        "Votre session est introuvable.",
      );
      event.target.value = "";
      return;
    }

    try {
      setIsUploading(true);
      setSaveError("");
      setSuccess(false);

      const nextAvatarUrl = await uploadAndSaveAvatar(
        file,
        session.user.id,
        profile?.avatar_url || "",
        refreshProfile,
      );
      setAvatarUrl(nextAvatarUrl);
    } catch (err) {
      setSaveError(getAvatarErrorMessage(err));
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  /* =========================================================
     LOADING
  ========================================================= */

  if (isLoading) {
    return (
      <section className="w-full! min-w-0!">
        <div className="mb-[var(--vs-space-6)]!">
          <div className="skeleton h-3.5! w-36! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton mt-[var(--vs-space-2)]! h-2.5! w-60! max-w-full! rounded-[var(--vs-radius-md)]!" />
        </div>

        <div className="divide-y! divide-[color:var(--vs-color-border-default)]! border-y! border-[color:var(--vs-color-border-default)]!">
          <div className="py-[var(--vs-space-5)]!">
            <div className="flex! items-center! gap-[var(--vs-space-3)]!">
              <div className="skeleton h-14! w-14! shrink-0! rounded-[var(--vs-radius-full)]!" />

              <div className="flex! min-w-0! flex-1! flex-col! gap-[var(--vs-space-2)]!">
                <div className="skeleton h-3! w-28! rounded-[var(--vs-radius-md)]!" />
                <div className="skeleton h-2.5! w-44! max-w-full! rounded-[var(--vs-radius-md)]!" />
                <div className="skeleton h-8! w-24! rounded-[var(--vs-radius-lg)]!" />
              </div>
            </div>
          </div>

          <div className="grid! grid-cols-1! gap-[var(--vs-space-3)]! py-[var(--vs-space-5)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:gap-[var(--vs-space-6)]!">
            <div className="space-y-[var(--vs-space-2)]!">
              <div className="skeleton h-2.5! w-20! rounded-[var(--vs-radius-md)]!" />
              <div className="skeleton h-2.5! w-36! rounded-[var(--vs-radius-md)]!" />
            </div>

            <div className="grid! grid-cols-1! gap-[var(--vs-space-3)]! sm:grid-cols-2!">
              <div className="skeleton h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
              <div className="skeleton h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
            </div>
          </div>

          <div className="grid! grid-cols-1! gap-[var(--vs-space-3)]! py-[var(--vs-space-5)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:gap-[var(--vs-space-6)]!">
            <div className="space-y-[var(--vs-space-2)]!">
              <div className="skeleton h-2.5! w-24! rounded-[var(--vs-radius-md)]!" />
              <div className="skeleton h-2.5! w-40! rounded-[var(--vs-radius-md)]!" />
            </div>

            <div className="skeleton h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
          </div>

          <div className="grid! grid-cols-1! gap-[var(--vs-space-3)]! py-[var(--vs-space-5)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:gap-[var(--vs-space-6)]!">
            <div className="space-y-[var(--vs-space-2)]!">
              <div className="skeleton h-2.5! w-24! rounded-[var(--vs-radius-md)]!" />
              <div className="skeleton h-2.5! w-36! rounded-[var(--vs-radius-md)]!" />
            </div>

            <div className="skeleton h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
          </div>

          <div className="grid! grid-cols-1! gap-[var(--vs-space-3)]! py-[var(--vs-space-5)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:gap-[var(--vs-space-6)]!">
            <div className="space-y-[var(--vs-space-2)]!">
              <div className="skeleton h-2.5! w-20! rounded-[var(--vs-radius-md)]!" />
              <div className="skeleton h-2.5! w-40! rounded-[var(--vs-radius-md)]!" />
            </div>

            <div className="skeleton h-10! w-full! rounded-[var(--vs-radius-lg)]!" />
          </div>
        </div>
      </section>
    );
  }

  /* =========================================================
     ERROR
  ========================================================= */

  if (error) {
    return (
      <section className="w-full! min-w-0!">
        <div className="flex! items-start! gap-[var(--vs-space-2-5)]! border-y! border-[color:var(--vs-color-status-error-border)]! bg-[color:var(--vs-color-status-error-surface)]/60! px-[var(--vs-space-3)]! py-[var(--vs-space-3)]! text-[color:var(--vs-color-danger-600)]!">
          <AlertCircle
            size={15}
            className="mt-0.5! shrink-0!"
          />

          <p className="text-[length:var(--vs-font-size-10)]! font-semibold! leading-relaxed! sm:text-[length:var(--vs-font-size-11)]!">
            {error}
          </p>
        </div>
      </section>
    );
  }

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <section className="w-full! min-w-0!">
      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="mb-[var(--vs-space-6)]!">
        <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]!">
          Informations personnelles
        </h2>

        <p className="mt-[var(--vs-space-1)]! max-w-xl! text-[length:var(--vs-font-size-10)]! leading-5! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
          Mettez à jour les informations associées à votre compte.
        </p>
      </div>

      {/* =====================================================
          SETTINGS
      ===================================================== */}

      <div className="divide-y! divide-[color:var(--vs-color-border-default)]! border-y! border-[color:var(--vs-color-border-default)]!">
        {/* ===================================================
            PROFILE PHOTO
        =================================================== */}

        <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! py-[var(--vs-space-5)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:gap-[var(--vs-space-6)]!">
          <div className="min-w-0!">
            <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
              Photo de profil
            </p>

            <p className="mt-[var(--vs-space-1)]! max-w-[220px]! text-[length:var(--vs-font-size-9)]! leading-4! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
              Ajoutez une image à votre profil ou à votre boutique.
            </p>
          </div>

          <div className="min-w-0!">
            <div className="flex! items-center! gap-[var(--vs-space-3)]!">
              <div className="relative! h-14! w-14! shrink-0! overflow-hidden! rounded-[var(--vs-radius-full)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]!">
                {avatarUrl && failedAvatarUrl !== avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Photo de profil"
                    className="h-full! w-full! object-cover!"
                    onError={() => setFailedAvatarUrl(avatarUrl)}
                  />
                ) : (
                  <div className="flex! h-full! w-full! items-center! justify-center! text-[color:var(--vs-color-text-muted)]!">
                    {firstName.trim() || lastName.trim()
                      ? `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase()
                      : <UserRound size={21} strokeWidth={1.8} />}
                  </div>
                )}

                {isUploading && (
                  <div className="absolute! inset-0! flex! items-center! justify-center! bg-[color:var(--vs-color-palette-gray-900)]/40! text-[color:var(--vs-color-neutral-0)]!">
                    <Loader2
                      size={15}
                      className="animate-spin!"
                    />
                  </div>
                )}
              </div>

              <div className="min-w-0!">
                <p className="text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-neutral-700)]!">
                  JPEG, PNG ou WebP · 2 Mo maximum après compression
                </p>

                <Button
                  variant="secondary"
                  type="button"
                  onClick={handleAvatarButtonClick}
                  disabled={isUploading || isSaving}
                  className="mt-[var(--vs-space-1-5)]!"
                >
                  {isUploading ? (
                    <Loader2
                      size={12}
                      className="animate-spin!"
                    />
                  ) : (
                    <ImagePlus
                      size={12}
                      strokeWidth={1.9}
                    />
                  )}
                  {isUploading
                    ? "Envoi en cours…"
                    : "Modifier la photo"}
                </Button>
              </div>
            </div>

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              disabled={isUploading || isSaving}
              onChange={
                handleAvatarFileChange
              }
            />

            <p className="mt-[var(--vs-space-2)]! text-[length:var(--vs-font-size-9)]! leading-4! text-[color:var(--vs-color-text-secondary)]!">
              La photo est enregistrée immédiatement.
            </p>
          </div>
        </div>

        {/* ===================================================
            FULL NAME
        =================================================== */}

        <SettingsRow
          title="Nom complet"
          description="Le nom affiché dans votre tableau de bord."
        >
          <div className="grid! min-w-0! grid-cols-1! gap-[var(--vs-space-3)]! sm:grid-cols-2!">
            <Field
              label="Prénom"
              htmlFor="profile-first-name"
            >
              <input
                id="profile-first-name"
                type="text"
                value={firstName}
                onChange={(event) =>
                  setFirstName(
                    event.target.value,
                  )
                }
                placeholder="Prénom"
                autoComplete="given-name"
                className={inputClass}
              />
            </Field>

            <Field
              label="Nom"
              htmlFor="profile-last-name"
            >
              <input
                id="profile-last-name"
                type="text"
                value={lastName}
                onChange={(event) =>
                  setLastName(
                    event.target.value,
                  )
                }
                placeholder="Nom"
                autoComplete="family-name"
                className={inputClass}
              />
            </Field>
          </div>
        </SettingsRow>

        {/* ===================================================
            EMAIL
        =================================================== */}

        <SettingsRow
          title="Adresse e-mail"
          description="Utilisée pour vous connecter et recevoir les alertes de votre compte."
        >
          <div className="relative!">
            <Mail
              size={14}
              strokeWidth={1.8}
              className="pointer-events-none! absolute! left-3! top-1/2! -translate-y-1/2! text-[color:var(--vs-color-text-muted)]!"
            />

            <input
              id="profile-email"
              type="email"
              disabled
              value={
                session?.user?.email || ""
              }
              className={`${inputClass} cursor-not-allowed! bg-[color:var(--vs-color-neutral-100)]! pl-9! text-[color:var(--vs-color-text-secondary)]!`}
            />
          </div>
        </SettingsRow>

        {/* ===================================================
            PHONE
        =================================================== */}

        <SettingsRow
          title="Numéro de téléphone"
          description="Numéro principal associé à votre compte."
        >
          <PhoneNumberInput
            id="profile-phone"
            label="Numéro de téléphone"
            value={phone}
            countryCode={phoneCountryCode}
            onChange={(value, countryCode) => {
              setPhone(value);
              setPhoneCountryCode(countryCode);
            }}
          />
        </SettingsRow>
      </div>

      {/* =====================================================
          FEEDBACK
      ===================================================== */}

      {success && (
        <div className="mt-[var(--vs-space-4)]! flex! items-center! gap-[var(--vs-space-2)]! border-y! border-[color:var(--vs-color-status-success-border)]! bg-[color:var(--vs-color-status-success-surface)]/60! px-[var(--vs-space-3)]! py-[var(--vs-space-3)]! text-[color:var(--vs-color-status-success-text)]!">
          <Check
            size={14}
            strokeWidth={2.2}
          />

          <p className="text-[length:var(--vs-font-size-10)]! font-semibold! sm:text-[length:var(--vs-font-size-11)]!">
            Modifications enregistrées.
          </p>
        </div>
      )}

      {saveError && (
        <div className="mt-[var(--vs-space-4)]! flex! items-start! gap-[var(--vs-space-2)]! border-y! border-[color:var(--vs-color-status-error-border)]! bg-[color:var(--vs-color-status-error-surface)]/60! px-[var(--vs-space-3)]! py-[var(--vs-space-3)]! text-[color:var(--vs-color-danger-600)]!">
          <AlertCircle
            size={14}
            strokeWidth={2}
            className="mt-0.5! shrink-0!"
          />

          <p className="text-[length:var(--vs-font-size-10)]! font-semibold! leading-relaxed! sm:text-[length:var(--vs-font-size-11)]!">
            {saveError}
          </p>
        </div>
      )}

      {/* =====================================================
          ACTIONS
      ===================================================== */}

      <div className="mt-[var(--vs-space-5)]! flex! flex-col-reverse! gap-[var(--vs-space-2-5)]! border-t! border-[color:var(--vs-color-border-default)]! pt-[var(--vs-space-4)]! sm:flex-row! sm:justify-end!">
        <Button
          variant="secondary"
          onClick={handleReset}
          disabled={isSaving || isUploading}
        >
          <RotateCcw
            size={13}
            strokeWidth={1.9}
          />

          Reset
        </Button>

        <Button
          variant="primary"
          type="button"
          onClick={handleSave}
          disabled={
            isSaving || isUploading
          }
        >
          {isSaving ? (
            <>
              <Loader2
                size={13}
                className="animate-spin!"
              />
              Enregistrement en cours…
            </>
          ) : (
            <>
              <Check
                size={13}
                strokeWidth={2.1}
              />
              Enregistrer les modifications
            </>
          )}
        </Button>
      </div>
    </section>
  );
};

/* =========================================================
   SETTINGS ROW
========================================================= */

type SettingsRowProps = {
  title: string;
  description: string;
  children: React.ReactNode;
};

const SettingsRow = ({
  title,
  description,
  children,
}: SettingsRowProps) => {
  return (
    <div className="grid! grid-cols-1! gap-[var(--vs-space-3)]! py-[var(--vs-space-5)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:gap-[var(--vs-space-6)]!">
      <div className="min-w-0!">
        <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
          {title}
        </p>

        <p className="mt-[var(--vs-space-1)]! max-w-[220px]! text-[length:var(--vs-font-size-9)]! leading-4! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
          {description}
        </p>
      </div>

      <div className="min-w-0!">
        {children}
      </div>
    </div>
  );
};

/* =========================================================
   FIELD
========================================================= */

type FieldProps = {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
};

const Field = ({
  label,
  htmlFor,
  children,
}: FieldProps) => {
  return (
    <div className="min-w-0!">
      <label
        htmlFor={htmlFor}
        className="mb-[var(--vs-space-1-5)]! block! text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-neutral-700)]!"
      >
        {label}
      </label>

      {children}
    </div>
  );
};

export default GeneralSettings;