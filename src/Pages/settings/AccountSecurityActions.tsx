import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserAuth } from "@/Context/Authcontext";
import { supabase } from "@/lib/supabase";
import Button from "@/components/ui/Button";
import { formControlClassName } from "@/components/ui/formControlStyles";

const inputClass = `${formControlClassName} mt-[var(--vs-space-1)]`;

const AccountSecurityActions = () => {
  const navigate = useNavigate();
  const { session, signOutOtherSessions } = UserAuth();
  const [newEmail, setNewEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [factors, setFactors] = useState<Array<{ id: string; friendly_name?: string | null }>>([]);
  const [factorId, setFactorId] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [otp, setOtp] = useState("");

  useEffect(() => {
    let active = true;
    void supabase.auth.mfa.listFactors()
      .then(({ data, error: factorError }) => {
        if (!active) return;
        if (factorError) {
          setError(factorError.message);
          return;
        }
        setFactors(data.totp.filter((factor) => factor.status === "verified"));
      })
      .catch((factorError: unknown) => {
        if (!active) return;
        setError(
          factorError instanceof Error
            ? factorError.message
            : "Impossible de charger les facteurs d’authentification.",
        );
      });
    return () => { active = false; };
  }, []);

  const showResult = (text: string, isError = false) => {
    setError(isError ? text : "");
    setMessage(isError ? "" : text);
  };

  const changeEmail = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    showResult("");
    const { error: updateError } = await supabase.auth.updateUser(
      { email: newEmail.trim() },
      { emailRedirectTo: `${window.location.origin}/dashboard/settings` },
    );
    setBusy(false);
    if (updateError) showResult(updateError.message, true);
    else showResult("Consulte les deux boîtes e-mail et confirme les changements demandés par Supabase.");
  };

  const revokeOtherSessions = async () => {
    setBusy(true);
    showResult("");
    const result = await signOutOtherSessions();
    setBusy(false);
    showResult(result.success ? "Les autres sessions ont été déconnectées." : result.error ?? "Action impossible.", !result.success);
  };

  const startTotp = async () => {
    setBusy(true);
    showResult("");
    const { data, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "VendorShell Authenticator",
    });
    setBusy(false);
    if (enrollError) {
      showResult(enrollError.message, true);
      return;
    }
    setFactorId(data.id);
    setQrCode(data.totp.qr_code);
    setSecret(data.totp.secret);
  };

  const verifyTotp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    showResult("");
    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
    if (challengeError) {
      setBusy(false);
      showResult(challengeError.message, true);
      return;
    }
    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: otp,
    });
    setBusy(false);
    if (verifyError) {
      showResult(verifyError.message, true);
      return;
    }
    setFactors((current) => [...current, { id: factorId, friendly_name: "VendorShell Authenticator" }]);
    setFactorId("");
    setQrCode("");
    setSecret("");
    setOtp("");
    showResult("L’authentification à deux facteurs est activée.");
  };

  const removeTotp = async (id: string) => {
    setBusy(true);
    showResult("");
    const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId: id });
    setBusy(false);
    if (unenrollError) showResult(unenrollError.message, true);
    else {
      setFactors((current) => current.filter((factor) => factor.id !== id));
      showResult("Le facteur TOTP a été désactivé.");
    }
  };

  const deleteAccount = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (confirmation !== "SUPPRIMER MON COMPTE") {
      showResult("Saisis exactement SUPPRIMER MON COMPTE pour confirmer.", true);
      return;
    }
    setBusy(true);
    showResult("");
    try {
      const { error: deleteError } = await supabase.functions.invoke("delete-account", {
        body: { confirmation },
      });
      if (deleteError) {
        setBusy(false);
        showResult(deleteError.message, true);
        return;
      }
      await supabase.auth.signOut({ scope: "local" });
      setBusy(false);
      navigate("/signin", { replace: true });
    } catch (deleteError) {
      setBusy(false);
      showResult(deleteError instanceof Error ? deleteError.message : "Suppression impossible.", true);
    }
  };

  return (
    <div className="space-y-[var(--vs-space-6)] border-y border-[color:var(--vs-color-border-default)] py-[var(--vs-space-5)]">
      <section className="grid gap-[var(--vs-space-4)] sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h3 className="text-xs font-semibold text-[color:var(--vs-color-text-primary)]">Changer l’adresse e-mail</h3>
          <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] leading-4 text-[color:var(--vs-color-text-secondary)]">Adresse actuelle : {session?.user.email ?? "indisponible"}</p>
          <form onSubmit={changeEmail}>
            <label htmlFor="account-new-email" className="mt-[var(--vs-space-3)] block text-[length:var(--vs-font-size-10)] font-medium text-[color:var(--vs-color-neutral-700)]">Nouvelle adresse</label>
            <input id="account-new-email" type="email" autoComplete="email" required value={newEmail} onChange={(event) => setNewEmail(event.target.value)} className={inputClass} />
            <Button variant="secondary" type="submit" disabled={busy || !newEmail.trim()} className="mt-[var(--vs-space-3)]!">Demander le changement</Button>
          </form>
        </div>
        <div>
          <h3 className="text-xs font-semibold text-[color:var(--vs-color-text-primary)]">Authentification à deux facteurs</h3>
          <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] leading-4 text-[color:var(--vs-color-text-secondary)]">Protégez votre compte à l’aide d’une application compatible avec le protocole TOTP.</p>
          {factors.length ? (
            factors.map((factor) => <div key={factor.id} className="mt-[var(--vs-space-2)] flex items-center justify-between gap-[var(--vs-space-2)] text-xs"><span>{factor.friendly_name || "Application TOTP"}</span><Button variant="danger" type="button" disabled={busy} onClick={() => void removeTotp(factor.id)}>Désactiver</Button></div>)
          ) : (
            <Button variant="secondary" type="button" disabled={busy || Boolean(factorId)} onClick={() => void startTotp()} className="mt-[var(--vs-space-3)]!">Configurer TOTP</Button>
          )}
          {qrCode && (
            <form onSubmit={verifyTotp} className="mt-[var(--vs-space-3)] space-y-[var(--vs-space-2)]">
              <img src={qrCode} alt="QR code de configuration TOTP" className="h-40 w-40 border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-2)]" />
              <p className="break-all text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-neutral-600)]">Clé manuelle : {secret}</p>
              <label htmlFor="totp-code" className="block text-[length:var(--vs-font-size-10)] font-medium">Code de l’application</label>
              <input id="totp-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} className={inputClass} />
              <Button variant="primary" type="submit" disabled={busy || otp.length !== 6} className="mt-[var(--vs-space-3)]!">Vérifier et activer</Button>
            </form>
          )}
        </div>
      </section>

      <section>
        <h3 className="text-xs font-semibold text-[color:var(--vs-color-text-primary)]">Sessions actives</h3>
        <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] leading-4 text-[color:var(--vs-color-text-secondary)]">La liste détaillée des appareils n’est pas disponible ici. Vous pouvez toutefois révoquer toutes les autres sessions.</p>
        <Button variant="secondary" type="button" disabled={busy} onClick={() => void revokeOtherSessions()} className="mt-[var(--vs-space-3)]!">Déconnecter les autres appareils</Button>
      </section>

      {(error || message) && <p role={error ? "alert" : "status"} className={`text-xs ${error ? "text-[color:var(--vs-color-status-error-text)]" : "text-[color:var(--vs-color-status-success-text)]"}`}>{error || message}</p>}

      <section className="border-t border-[color:var(--vs-color-status-error-border)] pt-[var(--vs-space-5)]">
        <h3 className="text-xs font-semibold text-[color:var(--vs-color-palette-red-800)]">Zone dangereuse</h3>
        <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] leading-4 text-[color:var(--vs-color-neutral-600)]">La suppression de votre compte est irréversible. Les boutiques contenant des commandes seront archivées afin de préserver les données de commande.</p>
        <form onSubmit={deleteAccount} className="mt-[var(--vs-space-3)] max-w-md">
          <label htmlFor="delete-confirmation" className="block text-[length:var(--vs-font-size-10)] font-medium text-[color:var(--vs-color-neutral-700)]">Pour confirmer, veuillez saisir SUPPRIMER MON COMPTE</label>
          <input id="delete-confirmation" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className={inputClass} />
          <Button variant="danger" type="submit" disabled={busy || confirmation !== "SUPPRIMER MON COMPTE"} className="mt-[var(--vs-space-3)]!">Supprimer mon compte</Button>
        </form>
      </section>
    </div>
  );
};

export default AccountSecurityActions;
