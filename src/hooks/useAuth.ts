"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { UserRole } from "@/types/user";

export interface UserProfile {
  id: string;
  email: string;
  nama: string;
  nim?: string | null;
  nip?: string | null;
  fakultas: string | null;
  program_studi?: string | null;
  unit_organisasi?: string | null;
  role: UserRole;
  avatar_url?: string | null;
  no_telepon?: string | null;
}

interface SessionResponse {
  user?: UserProfile;
  error?: string;
}

export function useAuth(requiredRole?: UserRole) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => ({
        response,
        result: await response.json() as SessionResponse,
      }))
      .then(({ response, result }) => {
        if (!active) return;
        if (response.status === 401) {
          setUser(null);
          if (requiredRole) router.replace("/login");
          return;
        }
        if (!response.ok || !result.user) {
          throw new Error(result.error || "Sesi tidak dapat diverifikasi.");
        }

        setUser(result.user);
        if (requiredRole && result.user.role !== requiredRole) {
          router.replace(`/${result.user.role}/dashboard`);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Failed to load the MySQL session:", error);
        setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requiredRole, router]);

  const logout = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("Server gagal mengakhiri sesi.");
      }
    } catch (error) {
      console.error("Failed to end the MySQL session:", error);
      return;
    }

    setUser(null);
    router.replace("/login");
  }, [router]);

  return { user, loading, logout, setUser };
}
