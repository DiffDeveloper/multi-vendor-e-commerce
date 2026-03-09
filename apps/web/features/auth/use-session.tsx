"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiGet, AUTH_CHANGED_EVENT, hasAccessToken } from "@/lib/api-client";
import { AuthMeResponse } from "@/lib/store-types";

type SessionContextValue = {
  user: AuthMeResponse | null;
  loading: boolean;
  error: string;
  refreshSession: () => Promise<void>;
  setUser: (user: AuthMeResponse | null) => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<AuthMeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshSession = useCallback(async () => {
    if (!hasAccessToken()) {
      setUserState(null);
      setError("");
      setLoading(false);
      return;
    }

    try {
      const response = await apiGet<AuthMeResponse>("/api/auth/me", {
        auth: true,
      });
      setUserState(response);
      setError("");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to verify session";
      const isUnauthorized =
        message.includes("Unauthorized") ||
        message.includes("401") ||
        message.includes("invalid or expired");

      setUserState(null);
      setError(isUnauthorized ? "" : message);
    } finally {
      setLoading(false);
    }
  }, []);

  const setUser = useCallback((nextUser: AuthMeResponse | null) => {
    setUserState(nextUser);
    setLoading(false);
    setError("");
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    function handleAuthChanged() {
      if (!hasAccessToken()) {
        setUserState(null);
        setError("");
        setLoading(false);
        return;
      }

      void refreshSession();
    }

    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    };
  }, [refreshSession]);

  const value = useMemo(
    () => ({
      user,
      loading,
      error,
      refreshSession,
      setUser,
    }),
    [error, loading, refreshSession, setUser, user],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used within SessionProvider");
  }
  return context;
}
