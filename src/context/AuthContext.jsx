import React, { createContext, useContext, useState, useEffect } from "react";
import { API_BASE_URL, getCurrentUser, loginUser, registerUser, updateUserProfileApi } from "../api";

export const AuthContext = createContext(null);

const STORAGE_USER_KEY = "invoiceos_auth_user";
const STORAGE_TOKEN_KEY = "invoiceos_auth_token";

function extractErrorMessage(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim()) return detail;
  if (detail && typeof detail === "object" && detail.message) return detail.message;
  if (err?.code === "ERR_NETWORK" || err?.message?.includes("Network Error")) {
    const target = API_BASE_URL || window.location.origin;
    return `Cannot connect to authentication server (${target}). Please ensure the backend is running.`;
  }
  return err?.message || fallback;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_TOKEN_KEY) || null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);

  // Verify persisted session token with backend on startup
  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    let cancelled = false;
    getCurrentUser()
      .then((res) => {
        if (!cancelled && res?.user) {
          setUser(res.user);
          localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(res.user));
        }
      })
      .catch((err) => {
        // Clear invalid/expired session on 401
        if (!cancelled && err?.response?.status === 401) {
          setUser(null);
          setToken(null);
          localStorage.removeItem(STORAGE_USER_KEY);
          localStorage.removeItem(STORAGE_TOKEN_KEY);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const getInitials = (name) => {
    if (!name) return "US";
    const parts = name.trim().split(" ").filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const login = async ({ email, password, rememberMe = true }) => {
    setLoading(true);
    try {
      const response = await loginUser({ email, password, rememberMe });
      if (!response?.user || !response?.access_token) {
        throw new Error("Invalid authentication response from server.");
      }

      const userData = {
        ...response.user,
        initials: response.user.initials || getInitials(response.user.name),
        avatarBg: response.user.avatarBg || "from-violet-600 to-indigo-600",
      };

      localStorage.setItem(STORAGE_TOKEN_KEY, response.access_token);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userData));
      setToken(response.access_token);
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Invalid email or password."));
    } finally {
      setLoading(false);
    }
  };

  const register = async ({ name, email, password, company, role }) => {
    setLoading(true);
    try {
      const response = await registerUser({ name, email, password, company, role });
      if (!response?.user || !response?.access_token) {
        throw new Error("Invalid registration response from server.");
      }

      const userData = {
        ...response.user,
        initials: response.user.initials || getInitials(response.user.name),
        avatarBg: response.user.avatarBg || "from-violet-600 to-sky-600",
      };

      localStorage.setItem(STORAGE_TOKEN_KEY, response.access_token);
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userData));
      setToken(response.access_token);
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Registration failed."));
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
  };

  const updateProfile = async (updates) => {
    try {
      const res = await updateUserProfileApi(updates);
      if (res?.user) {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(res.user));
        setUser(res.user);
        return res.user;
      }
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Failed to update profile."));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!(user && token),
        loading,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
