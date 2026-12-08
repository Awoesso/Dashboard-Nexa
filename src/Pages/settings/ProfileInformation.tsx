import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  AlertCircle,
  Bell,
  Check,
  ChevronRight,
  Globe,
  ImagePlus,
  Loader2,
  LogOut,
  Mail,
  Package,
  RotateCcw,
  Shield,
  Store,
  User,
  UserRound,
  X,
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
import { APP_NAME } from "@/lib/appConfig";
import PhoneNumberInput from "@/components/ui/PhoneNumberInput";
import {
  getBrowserPhoneCountry,
  getPhoneCountryCode,
} from "@/data/phoneCountries";

/* =========================================================
   TYPES
========================================================= */

type SettingsTab =
  | "general"
  | "store"
  | "notifications"
  | "security";

type NotificationPreferences = {
  orders: boolean;
};

/* =========================================================
   CONSTANTS
========================================================= */

const STORAGE_KEY =
  `${APP_NAME.toLowerCase()}-settings-notifications`;

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  orders: true,
};

const inputClass =
  "h-10! w-full! min-w-0! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! px-[var(--vs-space-3-5)]! text-xs! font-medium! text-[color:var(--vs-color-text-primary)]! outline-none! transition-all! duration-150! placeholder:text-[color:var(--vs-color-text-muted)]! focus:border-[color:var(--vs-color-primary-600)]! focus:bg-[color:var(--vs-color-surface-card)]! focus:ring-2! focus:ring-[color:var(--vs-color-focus-ring)]/10! disabled:cursor-not-allowed! disabled:opacity-60!";

/* =========================================================
   MAIN COMPONENT
========================================================= */

const ProfileStoreSettings = () => {
  const { session, signOut } = UserAuth();

  const {
    profile,
    isLoading,
    error,
    refreshProfile,
  } = useProfile();

  /* =======================================================
     TAB
  ======================================================= */

  const [activeTab, setActiveTab] =
    useState<SettingsTab>("general");

  /* =======================================================
     FORM
  ======================================================= */

  const [firstName, setFirstName] =
    useState("");

  const [lastName, setLastName] =
    useState("");

  const [phone, setPhone] =
    useState("");
  const [phoneCountryCode, setPhoneCountryCode] =
    useState<string>(() => getBrowserPhoneCountry() ?? "");

  const [storeName, setStoreName] =
    useState("");

  const [avatarUrl, setAvatarUrl] =
    useState("");

  const [bio, setBio] =
    useState("");

  const [timezone, setTimezone] =
    useState("GMT+00:00 - UTC");

  const [notifications, setNotifications] =
    useState<NotificationPreferences>(() => {
      const saved =
        localStorage.getItem(
          STORAGE_KEY,
        );

      if (!saved) {
        return DEFAULT_NOTIFICATIONS;
      }

      try {
        const parsed = JSON.parse(saved);

        return {
          ...DEFAULT_NOTIFICATIONS,
          ...parsed,
        };
      } catch {
        return DEFAULT_NOTIFICATIONS;
      }
    });

  /* =======================================================
     UI STATE
  ======================================================= */

  const [isUploading, setIsUploading] =
    useState(false);

  const [isSaving, setIsSaving] =
    useState(false);

  const [saveSuccess, setSaveSuccess] =
    useState(false);

  const [saveError, setSaveError] =
    useState("");

  const [showLogoutModal, setShowLogoutModal] =
    useState(false);

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  const fileInputRef =
    useRef<HTMLInputElement>(null);
  const previousProfile = useRef<typeof profile>(null);

  /* =======================================================
     PROFILE → FORM
  ======================================================= */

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
      previous.phone_country_code === profile.phone_country_code &&
      previous.store_name === profile.store_name &&
      previous.bio === profile.bio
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
    setStoreName(profile.store_name || "");
    setAvatarUrl(profile.avatar_url || "");
    setBio(profile.bio || "");
  }, [profile]);

  /* =======================================================
     ESCAPE
  ======================================================= */

  useEffect(() => {
    if (!showLogoutModal) {
      return;
    }

    const handleEscape = (
      event: KeyboardEvent,
    ) => {
      if (
        event.key === "Escape" &&
        !isLoggingOut
      ) {
        setShowLogoutModal(false);
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape,
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape,
      );
    };
  }, [
    showLogoutModal,
    isLoggingOut,
  ]);

  /* =======================================================
     AVATAR UPLOAD
  ======================================================= */

  const handleAvatarUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file =
      event.target.files?.[0];

    if (
      !file ||
      !session?.user?.id
    ) {
      return;
    }

    try {
      setIsUploading(true);
      setSaveError("");
      setSaveSuccess(false);

      const nextAvatarUrl = await uploadAndSaveAvatar(
        file,
        session.user.id,
        profile?.avatar_url || "",
        refreshProfile,
      );
      setAvatarUrl(
        nextAvatarUrl,
      );
    } catch (err) {
      setSaveError(getAvatarErrorMessage(err));
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  /* =======================================================
     RESET
  ======================================================= */

  const handleReset = () => {
    if (!profile) {
      return;
    }

    setFirstName(
      profile.first_name || "",
    );

    setLastName(
      profile.last_name || "",
    );

    setPhone(
      profile.phone || "",
    );
    setPhoneCountryCode(
      profile.phone_country_code ||
        getPhoneCountryCode(profile.phone) ||
        getBrowserPhoneCountry() ||
        "",
    );

    setStoreName(
      profile.store_name || "",
    );

    setAvatarUrl(
      profile.avatar_url || "",
    );

    setBio(
      profile.bio || "",
    );

    setSaveSuccess(false);
    setSaveError("");
  };

  /* =======================================================
     SAVE
  ======================================================= */

  const handleSave = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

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

      setActiveTab("general");
      return;
    }

    if (!lastName.trim()) {
      setSaveError(
        "Veuillez renseigner votre nom.",
      );

      setActiveTab("general");
      return;
    }

    try {
      setIsSaving(true);
      setSaveSuccess(false);
      setSaveError("");

      const previousAvatarPath = getOwnedAvatarObjectPath(
        profile?.avatar_url || "",
        session.user.id,
      );
      const nextAvatarPath = getOwnedAvatarObjectPath(
        avatarUrl.trim(),
        session.user.id,
      );

      const {
        error: updateError,
      } = await supabase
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

          store_name:
            storeName.trim() || null,

          avatar_url:
            avatarUrl.trim() || null,

          bio:
            bio.trim() || null,

          updated_at:
            new Date().toISOString(),
        })
        .eq(
          "id",
          session.user.id,
        );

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

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(
          notifications,
        ),
      );

      await refreshProfile();

      setSaveSuccess(true);

      window.setTimeout(() => {
        setSaveSuccess(false);
      }, 3000);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Nous ne pouvons pas enregistrer les paramètres pour le moment.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  /* =======================================================
     NOTIFICATIONS
  ======================================================= */

  const toggleNotifications = () => {
    setNotifications(
      (current) => ({
        ...current,
        orders:
          !current.orders,
      }),
    );

    setSaveSuccess(false);
  };

  /* =======================================================
     LOGOUT
  ======================================================= */

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);

      await signOut();

      setShowLogoutModal(false);
    } catch (err) {
      console.error(
        "Logout failed:",
        err,
      );

      setIsLoggingOut(false);
    }
  };

  /* =======================================================
     LOADING
  ======================================================= */

  if (isLoading) {
    return (
      <SettingsSkeleton />
    );
  }

  /* =======================================================
     ERROR
  ======================================================= */

  if (error) {
    return (
      <main className="min-h-full! w-full! bg-[color:var(--vs-color-surface-canvas)]! px-[var(--vs-space-3)]! py-[var(--vs-space-3)]! sm:px-[var(--vs-space-4)]! sm:py-[var(--vs-space-5)]! lg:px-[var(--vs-space-6)]! lg:py-[var(--vs-space-6)]!">
        <div className="mx-auto! w-full! max-w-6xl!">
          <div className="flex! items-start! gap-[var(--vs-space-2-5)]! rounded-[var(--vs-radius-xl)]! border! border-[color:var(--vs-color-status-error-border)]! bg-[color:var(--vs-color-status-error-surface)]! p-[var(--vs-space-3)]! text-[color:var(--vs-color-danger-600)]!">
            <AlertCircle
              size={15}
              className="mt-0.5! shrink-0!"
            />

            <p className="text-[length:var(--vs-font-size-10)]! font-semibold! leading-relaxed! sm:text-[length:var(--vs-font-size-11)]!">
              {error}
            </p>
          </div>
        </div>
      </main>
    );
  }

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <>
      <main className="min-h-full! w-full! min-w-0! bg-[color:var(--vs-color-surface-canvas)]! px-[var(--vs-space-3)]! py-[var(--vs-space-3)]! sm:px-[var(--vs-space-4)]! sm:py-[var(--vs-space-5)]! lg:px-[var(--vs-space-6)]! lg:py-[var(--vs-space-6)]!">
        <div className="mx-auto! w-full! max-w-6xl!">
          {/* =================================================
              HEADER
          ================================================= */}

          <header className="mb-[var(--vs-space-5)]!">
            <div className="flex! min-w-0! items-end! justify-between! gap-[var(--vs-space-4)]!">
              <div className="min-w-0!">
                <h1 className="app-page-title text-[color:var(--vs-color-text-primary)]!">
                  Settings
                </h1>

                <p className="app-page-description! mt-[var(--vs-space-1)]! max-w-xl! text-[color:var(--vs-color-text-secondary)]!">
                  Manage your account, store, notifications and
                  security preferences.
                </p>
              </div>

              <div className="hidden! shrink-0! items-center! gap-[var(--vs-space-1-5)]! sm:flex!">
                <span className="h-1.5! w-1.5! rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-success-500)]!" />

                <span className="text-[length:var(--vs-font-size-9)]! font-semibold! text-[color:var(--vs-color-text-secondary)]!">
                  Active
                </span>
              </div>
            </div>
          </header>

          {/* =================================================
              TABS
          ================================================= */}

          <div className="mb-[var(--vs-space-5)]! overflow-x-auto! border-b! border-[color:var(--vs-color-border-default)]!">
            <nav
              className="flex! min-w-max! items-center! gap-[var(--vs-space-5)]! sm:gap-[var(--vs-space-6)]!"
              aria-label="Navigation des paramètres"
            >
              <SettingsTab
                active={
                  activeTab === "general"
                }
                icon={
                  <User
                    size={14}
                    strokeWidth={1.8}
                  />
                }
                label="Général"
                onClick={() =>
                  setActiveTab("general")
                }
              />

              <SettingsTab
                active={
                  activeTab === "store"
                }
                icon={
                  <Store
                    size={14}
                    strokeWidth={1.8}
                  />
                }
                label="Boutique"
                onClick={() =>
                  setActiveTab("store")
                }
              />

              <SettingsTab
                active={
                  activeTab ===
                  "notifications"
                }
                icon={
                  <Bell
                    size={14}
                    strokeWidth={1.8}
                  />
                }
                label="Notifications"
                onClick={() =>
                  setActiveTab(
                    "notifications",
                  )
                }
              />

              <SettingsTab
                active={
                  activeTab ===
                  "security"
                }
                icon={
                  <Shield
                    size={14}
                    strokeWidth={1.8}
                  />
                }
                label="Sécurité"
                onClick={() =>
                  setActiveTab("security")
                }
              />
            </nav>
          </div>

          {/* =================================================
              MAIN CONTENT
          ================================================= */}

          <form
            onSubmit={handleSave}
            className="w-full! min-w-0! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! shadow-[var(--vs-shadow-utility-sm)]!"
          >
            {activeTab === "general" && (
              <GeneralSection
                firstName={firstName}
                lastName={lastName}
                phone={phone}
                phoneCountryCode={phoneCountryCode}
                email={
                  session?.user?.email || ""
                }
                avatarUrl={avatarUrl}
                bio={bio}
                isUploading={
                  isUploading
                }
                isSaving={isSaving}
                fileInputRef={
                  fileInputRef
                }
                onFirstNameChange={
                  setFirstName
                }
                onLastNameChange={
                  setLastName
                }
                onPhoneChange={(value, countryCode) => {
                  setPhone(value);
                  setPhoneCountryCode(countryCode);
                }}
                onAvatarUrlChange={
                  setAvatarUrl
                }
                onBioChange={setBio}
                onAvatarUpload={
                  handleAvatarUpload
                }
                onOpenAvatarPicker={() =>
                  fileInputRef.current?.click()
                }
              />
            )}

            {activeTab === "store" && (
              <StoreSection
                storeName={storeName}
                phone={phone}
                phoneCountryCode={phoneCountryCode}
                timezone={timezone}
                onStoreNameChange={
                  setStoreName
                }
                onPhoneChange={(value, countryCode) => {
                  setPhone(value);
                  setPhoneCountryCode(countryCode);
                }}
                onTimezoneChange={
                  setTimezone
                }
              />
            )}

            {activeTab ===
              "notifications" && (
              <NotificationsSection
                enabled={
                  notifications.orders
                }
                onToggle={
                  toggleNotifications
                }
              />
            )}

            {activeTab === "security" && (
              <SecuritySection
                email={
                  session?.user?.email ||
                  ""
                }
                onLogout={() =>
                  setShowLogoutModal(true)
                }
              />
            )}

            {/* =================================================
                FEEDBACK
            ================================================= */}

            {(saveSuccess ||
              saveError) && (
              <div className="border-t! border-[color:var(--vs-color-border-default)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3-5)]! sm:px-[var(--vs-space-5)]!">
                {saveSuccess && (
                  <div className="flex! items-center! gap-[var(--vs-space-2)]! text-[color:var(--vs-color-success-600)]!">
                    <Check
                      size={14}
                      strokeWidth={2.2}
                    />

                    <p className="text-[length:var(--vs-font-size-10)]! font-semibold! sm:text-[length:var(--vs-font-size-11)]!">
                      Paramètres enregistrés.
                    </p>
                  </div>
                )}

                {saveError && (
                  <div className="flex! items-start! gap-[var(--vs-space-2)]! text-[color:var(--vs-color-danger-500)]!">
                    <AlertCircle
                      size={14}
                      className="mt-0.5! shrink-0!"
                    />

                    <p className="text-[length:var(--vs-font-size-10)]! font-semibold! leading-relaxed! sm:text-[length:var(--vs-font-size-11)]!">
                      {saveError}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* =================================================
                ACTIONS
            ================================================= */}

            {activeTab !== "security" && (
              <div className="flex! flex-col-reverse! gap-[var(--vs-space-2-5)]! border-t! border-[color:var(--vs-color-border-default)]! p-[var(--vs-space-4)]! sm:flex-row! sm:justify-end! sm:p-[var(--vs-space-5)]!">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={
                    isSaving ||
                    isUploading
                  }
                  className="
                    inline-flex!
                    h-10!
                    w-full!
                    items-center!
                    justify-center!
                    gap-[var(--vs-space-1-5)]!
                    rounded-[var(--vs-radius-xl)]!
                    border!
                    border-[color:var(--vs-color-border-default)]!
                    bg-[color:var(--vs-color-surface-card)]!
                    px-[var(--vs-space-4)]!
                    text-[length:var(--vs-font-size-10)]!
                    font-semibold!
                    text-[color:var(--vs-color-neutral-600)]!
                    transition-all!
                    duration-150!
                    hover:border-[color:var(--vs-color-border-strong)]!
                    hover:bg-[color:var(--vs-color-surface-subtle)]!
                    hover:text-[color:var(--vs-color-text-primary)]!
                    active:scale-[0.99]!
                    disabled:cursor-not-allowed!
                    disabled:opacity-50!
                    sm:w-auto!
                    sm:text-[length:var(--vs-font-size-11)]!
                  "
                >
                  <RotateCcw
                    size={13}
                    strokeWidth={1.9}
                  />

                  Reset
                </button>

                <button
                  type="submit"
                  disabled={
                    isSaving ||
                    isUploading
                  }
                  className="
                    inline-flex!
                    h-10!
                    w-full!
                    items-center!
                    justify-center!
                    gap-[var(--vs-space-1-5)]!
                    rounded-[var(--vs-radius-xl)]!
                    bg-[color:var(--vs-color-action-primary-background)]!
                    px-[var(--vs-space-4)]!
                    text-[length:var(--vs-font-size-10)]!
                    font-semibold!
                    text-[color:var(--vs-color-neutral-0)]!
                    transition-all!
                    duration-150!
                    hover:bg-[color:var(--vs-color-action-primary-background-hover)]!
                    active:scale-[0.99]!
                    disabled:cursor-not-allowed!
                    disabled:opacity-60!
                    sm:w-auto!
                    sm:text-[length:var(--vs-font-size-11)]!
                  "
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
                </button>
              </div>
            )}
          </form>
        </div>
      </main>

      {/* =====================================================
          LOGOUT MODAL
      ===================================================== */}

      {showLogoutModal && (
        <LogoutModal
          isLoggingOut={
            isLoggingOut
          }
          onClose={() =>
            setShowLogoutModal(false)
          }
          onConfirm={
            handleLogout
          }
        />
      )}
    </>
  );
};

/* ===========================================================
   SETTINGS TAB
=========================================================== */

interface SettingsTabProps {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}

const SettingsTab = ({
  active,
  icon,
  label,
  onClick,
}: SettingsTabProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={
        active
          ? "page"
          : undefined
      }
      className={`
        relative!
        inline-flex!
        h-11!
        shrink-0!
        items-center!
        gap-[var(--vs-space-1-5)]!
        border-b-2!
        text-[length:var(--vs-font-size-10)]!
        font-semibold!
        transition-colors!
        duration-150!
        sm:text-[length:var(--vs-font-size-11)]!
        ${
          active
            ? "border-[color:var(--vs-color-primary-600)]! text-[color:var(--vs-color-primary-600)]!"
            : "border-transparent! text-[color:var(--vs-color-text-secondary)]! hover:text-[color:var(--vs-color-text-primary)]!"
        }
      `}
    >
      {icon}
      {label}
    </button>
  );
};

/* ===========================================================
   GENERAL
=========================================================== */

interface GeneralSectionProps {
  firstName: string;
  lastName: string;
  phone: string;
  phoneCountryCode: string;
  email: string;
  avatarUrl: string;
  bio: string;
  isUploading: boolean;
  isSaving: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFirstNameChange: (
    value: string,
  ) => void;
  onLastNameChange: (
    value: string,
  ) => void;
  onPhoneChange: (
    value: string,
    countryCode: string,
  ) => void;
  onAvatarUrlChange: (
    value: string,
  ) => void;
  onBioChange: (
    value: string,
  ) => void;
  onAvatarUpload: (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => void;
  onOpenAvatarPicker: () => void;
}

const GeneralSection = ({
  firstName,
  lastName,
  phone,
  phoneCountryCode,
  email,
  avatarUrl,
  bio,
  isUploading,
  isSaving,
  fileInputRef,
  onFirstNameChange,
  onLastNameChange,
  onPhoneChange,
  onAvatarUrlChange,
  onBioChange,
  onAvatarUpload,
  onOpenAvatarPicker,
}: GeneralSectionProps) => {
  const [failedAvatarUrl, setFailedAvatarUrl] =
    useState<string | null>(null);

  return (
    <div className="divide-y! divide-gray-200!">
      {/* Header */}

      <div className="p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <h2 className="font-heading! text-[length:var(--vs-font-size-14)]! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]! sm:text-[length:var(--vs-font-size-15)]!">
          Informations personnelles
        </h2>

        <p className="mt-0.5! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
          Gérez les informations associées à votre compte.
        </p>
      </div>

      {/* Profile */}

      <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:p-[var(--vs-space-5)]!">
        <SettingLabel
          title="Photo de profil"
          description="Choisissez une image nette pour votre compte."
        />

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
                <div className="flex! h-full! w-full! items-center! justify-center! text-xs! font-semibold! text-[color:var(--vs-color-text-secondary)]!">
                  {firstName.trim() || lastName.trim()
                    ? `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase()
                    : <UserRound size={22} strokeWidth={1.8} />}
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
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={
                  onAvatarUpload
                }
              />

              <button
                type="button"
                onClick={
                  onOpenAvatarPicker
                }
                disabled={
                  isUploading ||
                  isSaving
                }
                className="
                  inline-flex!
                  h-8!
                  items-center!
                  gap-[var(--vs-space-1-5)]!
                  rounded-[var(--vs-radius-xl)]!
                  border!
                  border-[color:var(--vs-color-border-default)]!
                  bg-[color:var(--vs-color-surface-card)]!
                  px-[var(--vs-space-3)]!
                  text-[length:var(--vs-font-size-10)]!
                  font-semibold!
                  text-[color:var(--vs-color-neutral-600)]!
                  transition-all!
                  duration-150!
                  hover:border-[color:var(--vs-color-border-strong)]!
                  hover:bg-[color:var(--vs-color-surface-subtle)]!
                  hover:text-[color:var(--vs-color-text-primary)]!
                  active:scale-[0.99]!
                  disabled:cursor-not-allowed!
                  disabled:opacity-50!
                "
              >
                <ImagePlus
                  size={12}
                  strokeWidth={1.9}
                />
                Modifier la photo
              </button>

              <p className="mt-[var(--vs-space-1-5)]! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
                JPEG, PNG ou WebP · 2 Mo maximum après compression
              </p>
              <p className="mt-[var(--vs-space-1)]! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
                La photo est enregistrée immédiatement.
              </p>
            </div>
          </div>

          <div className="mt-[var(--vs-space-3)]!">
            <label
              htmlFor="settings-avatar-url"
              className="mb-[var(--vs-space-1-5)]! block! text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-neutral-700)]!"
            >
              Adresse de l’image
            </label>

            <input
              id="settings-avatar-url"
              type="url"
              value={avatarUrl}
              onChange={(event) =>
                onAvatarUrlChange(
                  event.target.value,
                )
              }
              placeholder="https://example.com/avatar.png"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Name */}

      <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:p-[var(--vs-space-5)]!">
        <SettingLabel
          title="Nom complet"
          description="Le nom affiché dans votre tableau de bord."
        />

        <div className="grid! min-w-0! grid-cols-1! gap-[var(--vs-space-3)]! sm:grid-cols-2!">
          <Field
            id="settings-first-name"
            label="Prénom"
            value={firstName}
            placeholder="Prénom"
            onChange={
              onFirstNameChange
            }
          />

          <Field
            id="settings-last-name"
            label="Nom"
            value={lastName}
            placeholder="Nom"
            onChange={
              onLastNameChange
            }
          />
        </div>
      </div>

      {/* Email */}

      <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:p-[var(--vs-space-5)]!">
        <SettingLabel
          title="Adresse e-mail"
          description="Utilisée pour vous connecter et recevoir les alertes de votre compte."
        />

        <div className="relative! min-w-0!">
          <Mail
            size={14}
            strokeWidth={1.8}
            className="pointer-events-none! absolute! left-3! top-1/2! -translate-y-1/2! text-[color:var(--vs-color-text-muted)]!"
          />

          <input
            type="email"
            value={email}
            disabled
            className={`${inputClass} cursor-not-allowed! bg-[color:var(--vs-color-neutral-100)]! pl-9! text-[color:var(--vs-color-text-secondary)]!`}
          />
        </div>
      </div>

      {/* Phone */}

      <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:p-[var(--vs-space-5)]!">
        <SettingLabel
          title="Numéro de téléphone"
          description="Numéro principal associé à votre compte."
        />

        <PhoneNumberInput
          id="settings-phone"
          label="Numéro de téléphone"
          value={phone}
          countryCode={phoneCountryCode}
          onChange={onPhoneChange}
        />
      </div>

      {/* Bio */}

      <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:p-[var(--vs-space-5)]!">
        <SettingLabel
          title="Présentation"
          description="Une courte description de votre profil."
        />

        <textarea
          id="settings-bio"
          rows={4}
          value={bio}
          onChange={(event) =>
            onBioChange(
              event.target.value,
            )
          }
          placeholder="Rédigez une courte présentation…"
          className="
            w-full!
            min-w-0!
            resize-none!
            rounded-[var(--vs-radius-xl)]!
            border!
            border-[color:var(--vs-color-border-default)]!
            bg-[color:var(--vs-color-surface-canvas)]!
            px-[var(--vs-space-3-5)]!
            py-[var(--vs-space-3)]!
            text-xs!
            font-medium!
            text-[color:var(--vs-color-text-primary)]!
            outline-none!
            transition-all!
            duration-150!
            placeholder:text-[color:var(--vs-color-text-muted)]!
            focus:border-[color:var(--vs-color-primary-600)]!
            focus:bg-[color:var(--vs-color-surface-card)]!
            focus:ring-2!
            focus:ring-[color:var(--vs-color-focus-ring)]/10!
          "
        />
      </div>
    </div>
  );
};

/* ===========================================================
   STORE
=========================================================== */

interface StoreSectionProps {
  storeName: string;
  phone: string;
  phoneCountryCode: string;
  timezone: string;
  onStoreNameChange: (
    value: string,
  ) => void;
  onPhoneChange: (
    value: string,
    countryCode: string,
  ) => void;
  onTimezoneChange: (
    value: string,
  ) => void;
}

const StoreSection = ({
  storeName,
  phone,
  phoneCountryCode,
  timezone,
  onStoreNameChange,
  onPhoneChange,
  onTimezoneChange,
}: StoreSectionProps) => {
  return (
    <div className="divide-y! divide-gray-200!">
      <div className="p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <h2 className="font-heading! text-[length:var(--vs-font-size-14)]! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]! sm:text-[length:var(--vs-font-size-15)]!">
          Informations de la boutique
        </h2>

        <p className="mt-0.5! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
          Configurez les informations associées à votre boutique.
        </p>
      </div>

      {/* Store name */}

      <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:p-[var(--vs-space-5)]!">
        <SettingLabel
          title="Nom de la boutique"
          description="Affiché sur votre boutique et les pages destinées à vos clients."
        />

        <Field
          id="settings-store-name"
          label="Nom de la boutique"
          value={storeName}
          placeholder="Nom de votre boutique"
          onChange={
            onStoreNameChange
          }
        />
      </div>

      {/* Phone */}

      <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:p-[var(--vs-space-5)]!">
        <SettingLabel
          title="Téléphone d’assistance"
          description="Main contact number for customer support."
        />

        <PhoneNumberInput
          id="settings-support-phone"
          label="Téléphone d’assistance"
          value={phone}
          countryCode={phoneCountryCode}
          onChange={onPhoneChange}
        />
      </div>

      {/* Timezone */}

      <div className="grid! grid-cols-1! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:p-[var(--vs-space-5)]!">
        <SettingLabel
          title="Fuseau horaire"
          description="Used for local order and activity timestamps."
        />

        <div className="relative! min-w-0!">
          <Globe
            size={14}
            strokeWidth={1.8}
            className="pointer-events-none! absolute! left-3! top-1/2! -translate-y-1/2! text-[color:var(--vs-color-text-muted)]!"
          />

          <select
            value={timezone}
            onChange={(event) =>
              onTimezoneChange(
                event.target.value,
              )
            }
            className={`${inputClass} appearance-none! pl-9! pr-9!`}
          >
            <option value="GMT+00:00 - UTC">
              GMT+00:00 - UTC (Lomé)
            </option>

            <option value="GMT+01:00 - CET">
              GMT+01:00 - CET (Paris)
            </option>

            <option value="GMT-05:00 - EST">
              GMT-05:00 - EST (New York)
            </option>
          </select>

          <ChevronRight
            size={13}
            className="pointer-events-none! absolute! right-3! top-1/2! -translate-y-1/2! rotate-90! text-[color:var(--vs-color-text-muted)]!"
          />
        </div>
      </div>
    </div>
  );
};

/* ===========================================================
   NOTIFICATIONS
=========================================================== */

interface NotificationsSectionProps {
  enabled: boolean;
  onToggle: () => void;
}

const NotificationsSection = ({
  enabled,
  onToggle,
}: NotificationsSectionProps) => {
  return (
    <div className="divide-y! divide-gray-200!">
      <div className="p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <h2 className="font-heading! text-[length:var(--vs-font-size-14)]! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]! sm:text-[length:var(--vs-font-size-15)]!">
          Notifications
        </h2>

        <p className="mt-0.5! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
          Choose which activities should generate notifications.
        </p>
      </div>

      <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
          <Package
            size={16}
            strokeWidth={1.8}
            className={`mt-0.5! shrink-0! ${
              enabled
                ? "text-[color:var(--vs-color-primary-600)]!"
                : "text-[color:var(--vs-color-text-muted)]!"
            }`}
          />

          <div className="min-w-0!">
            <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
              Nouvelles commandes
            </p>

            <p className="mt-0.5! max-w-xl! text-[length:var(--vs-font-size-9)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
              Recevez une notification à chaque nouvelle commande.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Activer ou désactiver les notifications de nouvelles commandes"
          onClick={onToggle}
          className={`
            relative!
            h-6!
            w-11!
            shrink-0!
            rounded-[var(--vs-radius-full)]!
            transition-colors!
            duration-200!
            focus:outline-none!
            focus:ring-2!
            focus:ring-[color:var(--vs-color-focus-ring)]/20!
            ${
              enabled
                ? "bg-[color:var(--vs-color-action-primary-background)]!"
                : "bg-[color:var(--vs-color-palette-gray-300)]!"
            }
          `}
        >
          <span
            className={`
              absolute!
              top-1!
              h-4!
              w-4!
              rounded-[var(--vs-radius-full)]!
              bg-[color:var(--vs-color-surface-card)]!
              shadow-[var(--vs-shadow-utility-sm)]!
              transition-transform!
              duration-200!
              ${
                enabled
                  ? "translate-x-6!"
                  : "translate-x-1!"
              }
            `}
          />
        </button>
      </div>
    </div>
  );
};

/* ===========================================================
   SECURITY
=========================================================== */

interface SecuritySectionProps {
  email: string;
  onLogout: () => void;
}

const SecuritySection = ({
  email,
  onLogout,
}: SecuritySectionProps) => {
  return (
    <div className="divide-y! divide-gray-200!">
      <div className="p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <h2 className="font-heading! text-[length:var(--vs-font-size-14)]! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]! sm:text-[length:var(--vs-font-size-15)]!">
          Security
        </h2>

        <p className="mt-0.5! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
          Manage account access and your current session.
        </p>
      </div>

      {/* Account status */}

      <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
          <Check
            size={16}
            strokeWidth={2.2}
            className="mt-0.5! shrink-0! text-[color:var(--vs-color-success-600)]!"
          />

          <div className="min-w-0!">
            <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
              Account status
            </p>

            <p className="mt-0.5! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
              Your account is authenticated and active.
            </p>
          </div>
        </div>

        <span className="shrink-0! text-[length:var(--vs-font-size-9)]! font-semibold! text-[color:var(--vs-color-success-600)]!">
          Active
        </span>
      </div>

      {/* Current session */}

      <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
          <Mail
            size={15}
            strokeWidth={1.8}
            className="mt-0.5! shrink-0! text-[color:var(--vs-color-text-muted)]!"
          />

          <div className="min-w-0!">
            <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
              Session actuelle
            </p>

            <p className="mt-0.5! max-w-lg! break-all! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
              {email ||               "Utilisateur authentifié"}
            </p>
          </div>
        </div>

        <span className="shrink-0! text-[length:var(--vs-font-size-9)]! font-semibold! text-[color:var(--vs-color-text-muted)]!">
          Actuelle
        </span>
      </div>

      {/* Protection */}

      <div className="p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div className="flex! items-start! gap-[var(--vs-space-2-5)]!">
          <Shield
            size={16}
            strokeWidth={1.8}
            className="mt-0.5! shrink-0! text-[color:var(--vs-color-primary-600)]!"
          />

          <div className="min-w-0!">
            <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
              Account protection
            </p>

            <p className="mt-0.5! max-w-xl! text-[length:var(--vs-font-size-9)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
              Authentication and sessions are securely managed
              by your authentication provider.
            </p>
          </div>
        </div>
      </div>

      {/* Sign out */}

      <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
          <LogOut
            size={15}
            strokeWidth={1.8}
            className="mt-0.5! shrink-0! text-[color:var(--vs-color-text-muted)]!"
          />

          <div className="min-w-0!">
            <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
              Sign out
            </p>

            <p className="mt-0.5! text-[length:var(--vs-font-size-9)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
              End the               Session actuelle on this device.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="
            inline-flex!
            h-9!
            shrink-0!
            items-center!
            gap-[var(--vs-space-1-5)]!
            rounded-[var(--vs-radius-xl)]!
            border!
            border-[color:var(--vs-color-border-default)]!
            bg-[color:var(--vs-color-surface-card)]!
            px-[var(--vs-space-3)]!
            text-[length:var(--vs-font-size-10)]!
            font-semibold!
            text-[color:var(--vs-color-neutral-600)]!
            transition-all!
            duration-150!
            hover:border-[color:var(--vs-color-status-error-border)]!
            hover:bg-[color:var(--vs-color-status-error-surface)]!
            hover:text-[color:var(--vs-color-danger-600)]!
            active:scale-[0.99]!
            sm:text-[length:var(--vs-font-size-11)]!
          "
        >
          <LogOut
            size={13}
            strokeWidth={1.9}
          />
          Sign out
        </button>
      </div>

      {/* Danger zone */}

      <div className="p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
        <div className="border-l-2! border-[color:var(--vs-color-status-error-border)]! pl-[var(--vs-space-3)]!">
          <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-status-error-text)]! sm:text-xs!">
            Danger zone
          </p>

          <p className="mt-0.5! max-w-xl! text-[length:var(--vs-font-size-9)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
            Permanent account deletion can be added later with
            server-side protection and a dedicated confirmation flow.
          </p>
        </div>
      </div>
    </div>
  );
};

/* ===========================================================
   SETTING LABEL
=========================================================== */

interface SettingLabelProps {
  title: string;
  description: string;
}

const SettingLabel = ({
  title,
  description,
}: SettingLabelProps) => {
  return (
    <div className="min-w-0!">
      <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
        {title}
      </p>

      <p className="mt-0.5! max-w-xs! text-[length:var(--vs-font-size-9)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
        {description}
      </p>
    </div>
  );
};

/* ===========================================================
   FIELD
=========================================================== */

interface FieldProps {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  type?: string;
  onChange: (
    value: string,
  ) => void;
}

const Field = ({
  id,
  label,
  value,
  placeholder,
  type = "text",
  onChange,
}: FieldProps) => {
  return (
    <div className="min-w-0!">
      <label
        htmlFor={id}
        className="mb-[var(--vs-space-1-5)]! block! text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-neutral-700)]!"
      >
        {label}
      </label>

      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) =>
          onChange(
            event.target.value,
          )
        }
        className={inputClass}
      />
    </div>
  );
};

/* ===========================================================
   LOGOUT MODAL
=========================================================== */

interface LogoutModalProps {
  isLoggingOut: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const LogoutModal = ({
  isLoggingOut,
  onClose,
  onConfirm,
}: LogoutModalProps) => {
  return (
    <div
      className="
        fixed!
        inset-0!
            z-100!
        flex!
        items-center!
        justify-center!
        bg-[color:var(--vs-color-palette-gray-950)]/40!
        p-[var(--vs-space-4)]!
        backdrop-blur-md!
      "
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-title"
      aria-describedby="logout-description"
      onMouseDown={(event) => {
        if (
          event.target ===
            event.currentTarget &&
          !isLoggingOut
        ) {
          onClose();
        }
      }}
    >
      <div
        className="
          w-full!
          max-w-sm!
          overflow-hidden!
          rounded-[var(--vs-radius-2xl)]!
          border!
          border-[color:var(--vs-color-border-default)]!
          bg-[color:var(--vs-color-surface-card)]!
          shadow-[var(--vs-shadow-utility-2xl)]!
          shadow-[color:var(--vs-color-palette-gray-950)]/15!
          animate-in!
          fade-in!
          zoom-in-95!
          duration-150!
        "
        onMouseDown={(event) =>
          event.stopPropagation()
        }
      >
        <div className="flex! items-start! justify-between! gap-[var(--vs-space-3)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
          <div className="flex! min-w-0! items-start! gap-[var(--vs-space-2-5)]!">
            <div className="flex! h-9! w-9! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-xl)]! bg-[color:var(--vs-color-status-error-surface)]! text-[color:var(--vs-color-danger-500)]!">
              <LogOut
                size={16}
                strokeWidth={1.9}
              />
            </div>

            <div className="min-w-0!">
              <h3
                id="logout-title"
                className="font-heading! text-sm! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]!"
              >
                Se déconnecter de {APP_NAME} ?
              </h3>

              <p
                id="logout-description"
                className="mt-[var(--vs-space-1)]! text-[length:var(--vs-font-size-10)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!"
              >
                Are you sure you want to end your current session?
              </p>
            </div>
          </div>

          {!isLoggingOut && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="
                flex!
                h-7!
                w-7!
                shrink-0!
                items-center!
                justify-center!
                rounded-[var(--vs-radius-lg)]!
                text-[color:var(--vs-color-text-muted)]!
                transition-all!
                duration-150!
                hover:bg-[color:var(--vs-color-neutral-100)]!
                hover:text-[color:var(--vs-color-neutral-700)]!
                active:scale-95!
              "
            >
              <X
                size={14}
                strokeWidth={2}
              />
            </button>
          )}
        </div>

        <div className="border-y! border-[color:var(--vs-color-border-subtle)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3)]! sm:px-[var(--vs-space-5)]!">
          <p className="text-[length:var(--vs-font-size-9)]! font-medium! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
            You will need to sign in again to access your dashboard.
          </p>
        </div>

        <div className="flex! flex-col-reverse! gap-[var(--vs-space-2)]! p-[var(--vs-space-4)]! sm:flex-row! sm:justify-end! sm:p-[var(--vs-space-5)]!">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoggingOut}
            className="
              inline-flex!
              h-10!
              w-full!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-xl)]!
              border!
              border-[color:var(--vs-color-border-default)]!
              bg-[color:var(--vs-color-surface-card)]!
              px-[var(--vs-space-4)]!
              text-[length:var(--vs-font-size-10)]!
              font-semibold!
              text-[color:var(--vs-color-neutral-600)]!
              transition-all!
              duration-150!
              hover:border-[color:var(--vs-color-border-strong)]!
              hover:bg-[color:var(--vs-color-surface-subtle)]!
              hover:text-[color:var(--vs-color-text-primary)]!
              active:scale-[0.99]!
              disabled:cursor-not-allowed!
              disabled:opacity-50!
              sm:w-auto!
              sm:text-[length:var(--vs-font-size-11)]!
            "
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={
              onConfirm
            }
            disabled={
              isLoggingOut
            }
            className="
              inline-flex!
              h-10!
              w-full!
              items-center!
              justify-center!
              gap-[var(--vs-space-1-5)]!
              rounded-[var(--vs-radius-xl)]!
              bg-[color:var(--vs-color-danger-600)]!
              px-[var(--vs-space-4)]!
              text-[length:var(--vs-font-size-10)]!
              font-semibold!
              text-[color:var(--vs-color-neutral-0)]!
              transition-all!
              duration-150!
              hover:bg-[color:var(--vs-color-danger-700)]!
              active:scale-[0.99]!
              disabled:cursor-not-allowed!
              disabled:opacity-60!
              sm:w-auto!
              sm:text-[length:var(--vs-font-size-11)]!
            "
          >
            {isLoggingOut ? (
              <>
                <Loader2
                  size={13}
                  className="animate-spin!"
                />
                Signing out...
              </>
            ) : (
              <>
                <LogOut
                  size={13}
                  strokeWidth={1.9}
                />
                Sign out
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ===========================================================
   SKELETON
=========================================================== */

const SettingsSkeleton = () => {
  return (
    <main className="min-h-full! w-full! bg-[color:var(--vs-color-surface-canvas)]! px-[var(--vs-space-3)]! py-[var(--vs-space-3)]! sm:px-[var(--vs-space-4)]! sm:py-[var(--vs-space-5)]! lg:px-[var(--vs-space-6)]! lg:py-[var(--vs-space-6)]!">
      <div className="mx-auto! w-full! max-w-6xl!">
        {/* Header */}

        <div className="mb-[var(--vs-space-5)]! space-y-[var(--vs-space-1-5)]!">
          <div className="skeleton h-5! w-24! rounded-[var(--vs-radius-md)]!" />
          <div className="skeleton h-2.5! w-64! max-w-full! rounded-[var(--vs-radius-md)]!" />
        </div>

        {/* Tabs */}

        <div className="mb-[var(--vs-space-5)]! flex! gap-[var(--vs-space-5)]! border-b! border-[color:var(--vs-color-border-default)]!">
          {Array.from({
            length: 4,
          }).map((_, index) => (
            <div
              key={index}
              className="skeleton h-11! w-20! shrink-0! rounded-[var(--vs-radius-md)]!"
            />
          ))}
        </div>

        {/* Main */}

        <div className="overflow-hidden! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! shadow-[var(--vs-shadow-utility-sm)]!">
          <div className="p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
            <div className="skeleton h-3.5! w-32! rounded-[var(--vs-radius-md)]!" />

            <div className="skeleton mt-[var(--vs-space-1-5)]! h-2.5! w-56! max-w-full! rounded-[var(--vs-radius-md)]!" />
          </div>

          <div className="divide-y! divide-gray-200!">
            {Array.from({
              length: 4,
            }).map((_, index) => (
              <div
                key={index}
                className="grid! grid-cols-1! gap-[var(--vs-space-4)]! p-[var(--vs-space-4)]! sm:grid-cols-[180px_minmax(0,1fr)]! sm:p-[var(--vs-space-5)]!"
              >
                <div className="space-y-[var(--vs-space-1-5)]!">
                  <div className="skeleton h-2.5! w-24! rounded-[var(--vs-radius-md)]!" />
                  <div className="skeleton h-2.5! w-36! max-w-full! rounded-[var(--vs-radius-md)]!" />
                </div>

                <div className="skeleton h-10! w-full! rounded-[var(--vs-radius-xl)]!" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
};

export default ProfileStoreSettings;