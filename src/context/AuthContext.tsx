/* eslint-disable react-refresh/only-export-components */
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

// Helper for sessionStorage
const storage = {
  getUser: (): User | null => {
    try {
      const data = sessionStorage.getItem("auth_user");
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },
  setUser: (user: User | null) => {
    if (user) sessionStorage.setItem("auth_user", JSON.stringify(user));
    else sessionStorage.removeItem("auth_user");
  },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(storage.getUser()); // restore from storage
  const [loading, setLoading] = useState(false); // no initial loading call

  // Make sure axios sends cookies with every request
  useEffect(() => {
    api.defaults.withCredentials = true;
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    setLoading(true);
    try {
      const response = await api.post("/Auth/login", { email, password });
      const userData = response.data;
      setUser(userData);
      storage.setUser(userData);
      return userData;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(
          error.response?.data?.message || error.message || "Login failed",
        );
      }
      throw new Error("Login failed");
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: RegisterData): Promise<User> => {
    setLoading(true);
    try {
      const response = await api.post("/Auth/register", data);
      const userData = response.data;
      setUser(userData);
      storage.setUser(userData);
      return userData;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(
          error.response?.data?.message ||
            error.message ||
            "Registration failed",
        );
      }
      throw new Error("Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await api.post("/Auth/logout");
    } catch (error) {
      console.error("Logout error", error);
    } finally {
      setUser(null);
      storage.setUser(null);
      setLoading(false);
    }
  };

  const updateUser = (data: Partial<User>) => {
    if (user) {
      const updated = { ...user, ...data };
      setUser(updated);
      storage.setUser(updated);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        updateUser,
        isAuthenticated: !!user,
        loading,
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
