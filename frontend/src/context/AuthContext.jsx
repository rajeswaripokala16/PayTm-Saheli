import { createContext, useContext, useEffect, useState } from "react";
import { authAPI } from "../services/api";
import { useTranslation } from "./LanguageContext";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setLanguage } = useTranslation();

  const loadUser = async () => {
    const token = localStorage.getItem("saheli_token");
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await authAPI.me();
      setUser(data);
      if (data.preferred_language) {
        setLanguage(data.preferred_language);
      }
    } catch {
      localStorage.removeItem("saheli_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const login = async (identifier, password) => {
    const { data } = await authAPI.login({ identifier, password });
    localStorage.setItem("saheli_token", data.access_token);
    setUser(data.user);
    if (data.user?.preferred_language) {
      setLanguage(data.user.preferred_language);
    }
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await authAPI.register(payload);
    localStorage.setItem("saheli_token", data.access_token);
    setUser(data.user);
    if (data.user?.preferred_language) {
      setLanguage(data.user.preferred_language);
    }
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("saheli_token");
    setUser(null);
  };

  const refreshProfile = async () => {
    const { data } = await authAPI.getProfile();
    setUser(data);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshProfile, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
