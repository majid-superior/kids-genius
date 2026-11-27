import { useState, useEffect, useCallback, useMemo } from "react";
import { AuthContext } from "./authContextStore";
import {
  getStoredToken,
  getStoredUser,
  saveAuthSession,
  clearAuthSession,
  loginApi,
  registerApi,
  fetchMeApi,
} from "../services/api";

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearAuthSession();
    setUser(null);
  }, []);

  useEffect(() => {
    const handleExpired = () => logout();
    window.addEventListener("kids-genius-auth-expired", handleExpired);
    return () => {
      window.removeEventListener("kids-genius-auth-expired", handleExpired);
    };
  }, [logout]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    fetchMeApi({ signal: controller.signal })
      .then((data) => {
        if (data?.user) {
          saveAuthSession(token, data.user);
          setUser(data.user);
        } else {
          logout();
        }
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        logout();
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [logout]);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginApi({ email, password });
    saveAuthSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const data = await registerApi({ name, email, password });
    saveAuthSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const updateLocalUser = useCallback((nextUser) => {
    const token = getStoredToken();
    saveAuthSession(token, nextUser);
    setUser(nextUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      updateLocalUser,
    }),
    [user, loading, login, register, logout, updateLocalUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
