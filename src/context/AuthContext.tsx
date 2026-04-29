import React, { createContext, useState, useContext, useEffect } from "react";
import api from "../services/api";
import { AxiosError } from "axios";
interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  register: (data: RegisterData) => Promise<User>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper to safely access sessionStorage (only in browser)
const safeSessionStorage = {
  getItem: (key: string) => {
    if (typeof window !== "undefined") return sessionStorage.getItem(key);
    return null;
  },
  setItem: (key: string, value: string) => {
    if (typeof window !== "undefined") sessionStorage.setItem(key, value);
  },
  removeItem: (key: string) => {
    if (typeof window !== "undefined") sessionStorage.removeItem(key);
  },
};
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
const updateUser = (data: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...data });
    }
  };
  useEffect(() => {
    const loadUser = async () => {
      // Check the sessionStorage flag (safe)
      const isLoggedIn = safeSessionStorage.getItem("isLoggedIn");
      if (!isLoggedIn) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const response = await api.get("/Auth/me");
        setUser(response.data);
      } catch (error: unknown) {
        // Only log error if it's not a 401 (unauthorized) which is expected for non-authenticated users
        if (
          error instanceof AxiosError &&
          error.response?.status !== 401 &&
          error.response?.status !== 500
        ) {
          console.error("Failed to load user:", error);
        }
        setUser(null);
        safeSessionStorage.removeItem("isLoggedIn");
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    try {
      const response = await api.post("/Auth/login", { email, password });
      setUser(response.data);
      safeSessionStorage.setItem("isLoggedIn", "true");
      return response.data;
    } catch (error: unknown) {
      console.error("Login error:", error);
      if (error instanceof AxiosError) {
        throw new Error(
          error.response?.data?.message || error.message || "Login failed",
        );
      } else {
        throw new Error("Login failed");
      }
    }
  };

  const register = async (data: RegisterData): Promise<User> => {
    try {
      const response = await api.post("/Auth/register", data);
      setUser(response.data);
      safeSessionStorage.setItem("isLoggedIn", "true");
      return response.data;
    } catch (error: unknown) {
      console.error("Register error:", error);
      if (error instanceof AxiosError) {
        throw new Error(
          error.response?.data?.message ||
            error.message ||
            "Registration failed",
        );
      } else {
        throw new Error("Registration failed");
      }
    }
  };

  const logout = async () => {
    try {
      await api.post("/Auth/logout");
      setUser(null);
    } catch (error: unknown) {
      console.error("Logout error:", error);
      // Even if logout fails on server, clear local state
      setUser(null);
    } finally {
      safeSessionStorage.removeItem("isLoggedIn");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        isAuthenticated: !!user,
        loading,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
