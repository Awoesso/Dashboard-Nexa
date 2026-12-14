import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";
import { rateLimit } from "@/lib/rateLimiting";
import { resetCaches } from "@/lib/queryCache";

interface AuthResponse {
  success: boolean;
  data?: unknown;
  error?: string;
}

type AuthContextType = {
  session: Session | null;
  isLoading: boolean;

  signUpNewUser: (
    email: string,
    password: string,
    firstName: string,
    lastName: string
  ) => Promise<AuthResponse>;
  verifySignupOtp: (email: string, token: string) => Promise<AuthResponse>;
  resendSignupOtp: (email: string) => Promise<AuthResponse>;
  signInWithOAuth: (provider: "google") => Promise<AuthResponse>;
  requestPasswordReset: (email: string) => Promise<AuthResponse>;
  updatePassword: (password: string) => Promise<AuthResponse>;
  signOutOtherSessions: () => Promise<AuthResponse>;

  signInUser: (
    email: string,
    password: string
  ) => Promise<AuthResponse>;

  signOut: () => Promise<void>;
};

const Authcontext = createContext<AuthContextType | undefined>(
  undefined
);

type AuthcontextProviderProps = {
  children: ReactNode;
};

export const AuthcontextProvider = ({
  children,
}: AuthcontextProviderProps) => {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // =========================
  // SIGN UP
  // =========================

  const signUpNewUser = async (
    email: string,
    password: string,
    firstName: string,
    lastName: string
  ): Promise<AuthResponse> => {
    try {
      const cleanEmail = email.trim();
      const cleanFirstName = firstName.trim();
      const cleanLastName = lastName.trim();

      // Rate limiting
      const rateLimitResult = rateLimit(
        `signup-${cleanEmail}`,
        3,
        60000
      );

      if (!rateLimitResult.allowed) {
        return {
          success: false,
          error: `Trop de tentatives de création de compte. Veuillez réessayer dans ${rateLimitResult.waitSeconds} secondes.`,
        };
      }

      // Create Supabase account
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            first_name: cleanFirstName,
            last_name: cleanLastName,
          },
        },
      });

      // Supabase error
      if (error) {
        return {
          success: false,
          error: error.message,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Signup error:", error);
      }

      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "An error occurred during signup.",
      };
    }
  };

  const verifySignupOtp = async (
    email: string,
    token: string,
  ): Promise<AuthResponse> => {
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: token.trim(),
        type: "signup",
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Nous ne pouvons pas vérifier ce code pour le moment.",
      };
    }
  };

  const resendSignupOtp = async (email: string): Promise<AuthResponse> => {
    try {
      const cleanEmail = email.trim();
      const rateLimitResult = rateLimit(`resend-signup-${cleanEmail}`, 3, 60000);

      if (!rateLimitResult.allowed) {
        return {
          success: false,
          error: `Trop de demandes. Veuillez réessayer dans ${rateLimitResult.waitSeconds} secondes.`,
        };
      }

      const { error } = await supabase.auth.resend({
        type: "signup",
        email: cleanEmail,
      });

      return error
        ? { success: false, error: error.message }
        : { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Nous ne pouvons pas renvoyer le code pour le moment.",
      };
    }
  };

  const signInWithOAuth = async (
    provider: "google",
  ): Promise<AuthResponse> => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/dashboard` },
      });

      return error
        ? { success: false, error: error.message }
        : { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Nous ne pouvons pas démarrer la connexion pour le moment.",
      };
    }
  };

  const requestPasswordReset = async (email: string): Promise<AuthResponse> => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: `${window.location.origin}/reset-password` },
      );

      return error
        ? { success: false, error: error.message }
        : { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Nous ne pouvons pas envoyer le lien de réinitialisation pour le moment.",
      };
    }
  };

  const updatePassword = async (password: string): Promise<AuthResponse> => {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        return { success: false, error: error.message };
      }

      const { error: revokeError } = await supabase.auth.signOut({ scope: "others" });
      return revokeError
        ? { success: false, error: "Mot de passe changé, mais les autres sessions n'ont pas pu être révoquées." }
        : { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Nous ne pouvons pas mettre à jour le mot de passe pour le moment.",
      };
    }
  };

  const signOutOtherSessions = async (): Promise<AuthResponse> => {
    try {
      const { error } = await supabase.auth.signOut({ scope: "others" });
      return error
        ? { success: false, error: error.message }
        : { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Nous ne pouvons pas révoquer les autres sessions pour le moment.",
      };
    }
  };

  // =========================
  // SIGN IN
  // =========================

  const signInUser = async (
    email: string,
    password: string
  ): Promise<AuthResponse> => {
    try {
      const cleanEmail = email.trim();

      // Rate limiting
      const rateLimitResult = rateLimit(
        `signin-${cleanEmail}`,
        5,
        60000
      );

      if (!rateLimitResult.allowed) {
        return {
          success: false,
          error: `Trop de tentatives de connexion. Veuillez réessayer dans ${rateLimitResult.waitSeconds} secondes.`,
        };
      }

      // Login
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

      // Supabase error
      if (error) {
        return {
          success: false,
          error: error.message,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Signin error:", error);
      }

      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "An error occurred during signin.",
      };
    }
  };

  // =========================
  // SESSION
  // =========================

  useEffect(() => {
    const getSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        setSession(session);
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error(
            "Error fetching session:",
            error
          );
        }

        setSession(null);
      } finally {
        setIsLoading(false);
      }
    };

    getSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setIsLoading(false);
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // =========================
  // SIGN OUT
  // =========================

  const signOut = async (): Promise<void> => {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      resetCaches();
      setSession(null);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error(
          "Error signing out:",
          error
        );
      }

      throw error;
    }
  };

  // =========================
  // PROVIDER
  // =========================

  return (
    <Authcontext.Provider
      value={{
        session,
        isLoading,
        signUpNewUser,
        verifySignupOtp,
        resendSignupOtp,
        signInWithOAuth,
        requestPasswordReset,
        updatePassword,
        signOutOtherSessions,
        signInUser,
        signOut,
      }}
    >
      {children}
    </Authcontext.Provider>
  );
};

// =========================
// USER AUTH
// =========================

export const UserAuth = () => {
  const context = useContext(Authcontext);

  if (!context) {
    throw new Error(
      "UserAuth must be used within AuthcontextProvider"
    );
  }

  return context;
};