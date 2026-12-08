"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ReactNode, createContext, useContext, useState, useEffect, useCallback } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL || "";
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

// ─── Types ──────────────────────────────────────────────────────
interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "client";
  company?: string;
  phone?: string;
  avatar?: string;
  status: "active" | "inactive";
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  login: async () => ({ success: false }),
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

// ─── Inner Provider (runs inside ConvexProvider) ────────────────
function AuthInner({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [storedUserId, setStoredUserId] = useState<string | null>(null);
  const [storedToken, setStoredToken] = useState<string | null>(null);

  // Check stored session on mount (client only). Never fire the identity
  // query with an empty token — some browsers (session restore, cleared
  // storage) keep oookea_user_id without a valid oookea_session, and an
  // unauthenticated Convex query crashes the React tree.
  useEffect(() => {
    const id = localStorage.getItem("oookea_user_id");
    const token = localStorage.getItem("oookea_session");
    if (id && token) {
      setStoredUserId(id);
      setStoredToken(token);
    } else {
      if (id) localStorage.removeItem("oookea_user_id");
      setIsLoading(false);
    }
  }, []);

  // Fetch user from Convex when we have a stored ID + token
  const convexUser = useQuery(
    api.projects.getUserById,
    storedUserId && storedToken
      ? { token: storedToken, id: storedUserId as Id<"users"> }
      : "skip"
  );

  useEffect(() => {
    if (convexUser === undefined) return;
    if (convexUser) {
      setUser({
        id: (convexUser as any)._id,
        name: (convexUser as any).name,
        email: (convexUser as any).email,
        role: (convexUser as any).role as "admin" | "client",
        company: (convexUser as any).company ?? undefined,
        phone: (convexUser as any).phone ?? undefined,
        avatar: (convexUser as any).avatar ?? undefined,
        status: (convexUser as any).status as "active" | "inactive",
      });
    } else {
      // null = unknown user or expired/invalid session → clean logout
      localStorage.removeItem("oookea_user_id");
      localStorage.removeItem("oookea_session");
      setStoredUserId(null);
      setStoredToken(null);
      setUser(null);
    }
    setIsLoading(false);
  }, [convexUser]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      // loginUser is a mutation (it upgrades legacy password hashes on login)
      const result = await convex!.mutation(api.projects.loginUser, { email, password });
      if (result) {
        const userData: User = {
          id: (result as any)._id,
          name: (result as any).name,
          email: (result as any).email,
          role: (result as any).role as "admin" | "client",
          company: (result as any).company ?? undefined,
          phone: (result as any).phone ?? undefined,
          avatar: (result as any).avatar ?? undefined,
          status: (result as any).status as "active" | "inactive",
        };
        setUser(userData);
        localStorage.setItem("oookea_user_id", (result as any)._id);
        // Persist the server-issued session token — every Convex call sends it
        localStorage.setItem("oookea_session", (result as any).sessionToken);
        setStoredUserId((result as any)._id);
        return { success: true };
      }
      return { success: false, error: "Invalid email or password" };
    } catch {
      return { success: false, error: "Login failed. Please try again." };
    }
  }, []);

  const logout = useCallback(() => {
    // Invalidate the server-side session too
    const token = localStorage.getItem("oookea_session");
    if (token && convex) {
      convex.mutation(api.projects.logoutUser, { token }).catch(() => {});
    }
    setUser(null);
    localStorage.removeItem("oookea_user_id");
    localStorage.removeItem("oookea_session");
    setStoredUserId(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Outer Provider (Convex + Auth) ─────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  if (!convex) {
    return (
      <AuthContext.Provider value={{ user: null, isLoading: false, login: async () => ({ success: false, error: "Backend not configured" }), logout: () => {} }}>
        {children}
      </AuthContext.Provider>
    );
  }

  return (
    <ConvexProvider client={convex}>
      <AuthInner>{children}</AuthInner>
    </ConvexProvider>
  );
}

// ─── Protected Route ────────────────────────────────────────────
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E2E8F0] border-t-[#6366F1]" />
      </div>
    );
  }

  if (!user) {
    if (typeof window !== "undefined") {
      const path = window.location.pathname + window.location.search;
      const next = path && path !== "/" && !path.startsWith("/login") ? `?next=${encodeURIComponent(path)}` : "";
      window.location.href = `/login${next}`;
    }
    return null;
  }

  return <>{children}</>;
}
