"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AUTH_STORAGE_KEY } from "@/store/authStorage";
import { useLazyGetProfileQuery, useLoginMutation } from "@/store/api/authApi";
import { baseApi } from "@/store/api/baseApi";
import { useAppDispatch } from "@/store/hooks";
import { ApiError } from "@/store/types";
import type { User } from "@/types";

interface StoredAuth {
  token: string;
  user: User;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (partial: Partial<Pick<User, "name" | "email" | "avatar">>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredAuth(): StoredAuth | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (!parsed.token || !parsed.user?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredAuth(auth: StoredAuth | null) {
  if (typeof window === "undefined") return;
  if (!auth) {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const [stored, setStored] = useState<StoredAuth | null>(null);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [loginMutation] = useLoginMutation();
  const [fetchProfile] = useLazyGetProfileQuery();

  useEffect(() => {
    setStored(readStoredAuth());
    setBootstrapped(true);
  }, []);

  useEffect(() => {
    if (!bootstrapped) return;
    const initial = readStoredAuth();
    if (!initial?.token) return;

    void fetchProfile()
      .unwrap()
      .then((user) => {
        setStored((prev) => (prev ? { ...prev, user } : { token: initial.token, user }));
      })
      .catch(() => {
        setStored(null);
        writeStoredAuth(null);
      });
  }, [bootstrapped, fetchProfile]);

  useEffect(() => {
    if (!bootstrapped) return;
    writeStoredAuth(stored);
  }, [stored, bootstrapped]);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const result = await loginMutation({ email: email.trim(), password }).unwrap();
        dispatch(baseApi.util.resetApiState());
        setStored({ token: result.token, user: result.user });
      } catch (err) {
        const message =
          err && typeof err === "object" && "message" in err
            ? String((err as { message: string }).message)
            : "Login failed";
        throw new ApiError(message);
      }
    },
    [dispatch, loginMutation],
  );

  const logout = useCallback(() => {
    setStored(null);
    writeStoredAuth(null);
    dispatch(baseApi.util.resetApiState());
  }, [dispatch]);

  const updateUser = useCallback((partial: Partial<Pick<User, "name" | "email" | "avatar">>) => {
    setStored((prev) => (prev ? { ...prev, user: { ...prev.user, ...partial } } : prev));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: stored?.user ?? null,
      token: stored?.token ?? null,
      isAuthenticated: !!stored?.token && !!stored?.user,
      isLoading: !bootstrapped,
      login,
      logout,
      updateUser,
    }),
    [stored, bootstrapped, login, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
