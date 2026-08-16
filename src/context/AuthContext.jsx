import React, { createContext, useContext, useState, useEffect } from "react";
import { loginUser, registerUser } from "../api";

export const AuthContext = createContext(null);

export const DEMO_USERS = [
  {
    id: "demo-admin",
    name: "Nivi Mehra",
    email: "nivi@invoiceos.ai",
    role: "Ops Administrator",
    company: "InvoiceOS Global",
    avatarBg: "from-violet-600 to-indigo-600",
    initials: "NM",
  },
  {
    id: "demo-finance",
    name: "Arjun Verma",
    email: "arjun@meridian.com",
    role: "Finance Manager",
    company: "Meridian Logistics",
    avatarBg: "from-emerald-600 to-teal-600",
    initials: "AV",
  },
  {
    id: "demo-auditor",
    name: "Sarah Jenkins",
    email: "sarah@audittrail.io",
    role: "Compliance Auditor",
    company: "Northbridge Foods",
    avatarBg: "from-sky-600 to-blue-600",
    initials: "SJ",
  },
];

const STORAGE_USER_KEY = "invoiceos_auth_user";
const STORAGE_TOKEN_KEY = "invoiceos_auth_token";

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

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_USER_KEY);
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
    }
  }, [token]);

  const getInitials = (name) => {
    if (!name) return "US";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const login = async ({ email, password, rememberMe = true }) => {
    setLoading(true);
    try {
      let userData = null;
      let userToken = null;

      try {
        const response = await loginUser({ email, password });
        if (response && response.user) {
          userData = response.user;
          userToken = response.access_token || "jwt_demo_token_" + Date.now();
        }
      } catch (err) {
        console.warn("Backend auth offline or error, using client-side fallback:", err.message);
      }

      if (!userData) {
        const matchedDemo = DEMO_USERS.find(
          (u) => u.email.toLowerCase() === email.toLowerCase()
        );
        if (matchedDemo) {
          userData = { ...matchedDemo };
        } else {
          const generatedName = email.split("@")[0].replace(/[._-]/g, " ");
          const formattedName = generatedName
            .split(" ")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ") || "Demo User";

          userData = {
            id: "user_" + Date.now(),
            name: formattedName,
            email: email,
            role: "Ops Administrator",
            company: "Enterprise Corp",
            avatarBg: "from-violet-600 to-indigo-600",
            initials: getInitials(formattedName),
          };
        }
        userToken = "jwt_token_" + Math.random().toString(36).substring(2);
      } else {
        if (!userData.initials) {
          userData.initials = getInitials(userData.name);
        }
        if (!userData.avatarBg) {
          userData.avatarBg = "from-violet-600 to-indigo-600";
        }
      }

      setUser(userData);
      setToken(userToken);
      return { success: true, user: userData };
    } finally {
      setLoading(false);
    }
  };

  const register = async ({ name, email, password, company, role }) => {
    setLoading(true);
    try {
      let userData = null;
      let userToken = null;

      try {
        const response = await registerUser({ name, email, password, company, role });
        if (response && response.user) {
          userData = response.user;
          userToken = response.access_token || "jwt_reg_token_" + Date.now();
        }
      } catch (err) {
        console.warn("Backend register offline or error, using client-side fallback:", err.message);
      }

      if (!userData) {
        userData = {
          id: "user_" + Date.now(),
          name: name.trim(),
          email: email.trim(),
          role: role || "Ops Administrator",
          company: company ? company.trim() : "Organization",
          avatarBg: "from-violet-600 to-sky-600",
          initials: getInitials(name),
        };
        userToken = "jwt_reg_" + Math.random().toString(36).substring(2);
      } else {
        if (!userData.initials) {
          userData.initials = getInitials(userData.name);
        }
        if (!userData.avatarBg) {
          userData.avatarBg = "from-violet-600 to-sky-600";
        }
      }

      setUser(userData);
      setToken(userToken);
      return { success: true, user: userData };
    } finally {
      setLoading(false);
    }
  };

  const loginDemo = (demoUser) => {
    setUser({ ...demoUser });
    setToken("demo_token_" + demoUser.id);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
  };

  const updateProfile = (updates) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        ...updates,
        initials: updates.name ? getInitials(updates.name) : prev.initials,
      };
      return updated;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        loginDemo,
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
