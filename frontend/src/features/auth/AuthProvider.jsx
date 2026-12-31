import { useCallback, useEffect, useMemo, useState } from "react";
import { api, refreshSession, setAccessToken } from "../../lib/api";
import { AuthContext } from "./authContext";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    refreshSession()
      .then((result) => {
        setAccessToken(result.data?.token);
        if (result.data?.token) return api.get("/users/me").then((profile) => { if (active) setUser(profile.data.user); });
      })
      .catch(() => setAccessToken(null))
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  const refreshUser = useCallback(async () => {
    const profile = await api.get("/users/me");
    setUser(profile.data.user);
    return profile.data.user;
  }, []);

  const value = useMemo(() => ({
    user,
    ready,
    async login(credentials) {
      const result = await api.post("/auth/login", credentials);
      setAccessToken(result.data.token);
      setUser(result.data.user);
      return result.data.user;
    },
    async register(details) {
      const result = await api.post("/auth/register", details);
      if (result.data?.token) {
        setAccessToken(result.data.token);
        setUser(result.data.user);
      }
      return result;
    },
    refreshUser,
    async logout() {
      try { await api.post("/auth/logout", {}); } finally {
        setAccessToken(null);
        setUser(null);
      }
    },
  }), [user, ready, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
