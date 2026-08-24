// services/api.ts
import axios from "axios";

const api = axios.create({
  baseURL: "/api", // Use relative path to leverage Vite proxy
  headers: {
    "Content-Type": "application/json", // Set default content type for requests
  },
  withCredentials: true, // Include cookies in requests for authentication
});
// Response interceptor: on 401, try to refresh token
// Flag to prevent multiple refresh attempts
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(null);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Prevent infinite loop: do NOT retry the refresh endpoint
    if (originalRequest.url?.includes("/Auth/refresh")) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue the request while refresh is in progress
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => api(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await api.post("/Auth/refresh");
        processQueue();
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        window.location.href = "/login";
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);
export const fetchAdmin = async () => {
  const response = await api.get(`/Auth`);
  return response.data;
};

export const createUser = async (userData: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: "admin" | "cashier";
}) => {
  const response = await api.post(`/Auth`, userData);
  return response.data;
};

export const updateUser = async (
  id: number,
  userData: {
    name?: string;
    email?: string;
    phone?: string;
    role?: "admin" | "cashier";
    isActive?: boolean;
  },
) => {
  const response = await api.put(`/Auth/${id}`, userData);
  return response.data;
};

export const resetUserPassword = async (id: number, newPassword: string) => {
  const response = await api.put(`/Auth/${id}/reset-password`, {
    newPassword,
  });
  return response.data;
};

export const changePassword = async (
  oldpassword: string,
  newpassword: string,
) => {
  const response = await api.post(`/Auth/change-password`, {
    oldpassword,
    newpassword,
  });
  return response.data;
};

export const updateProfile = async (profileData: {
  name: string;
  email: string;
  phone: string;
}) => {
  const response = await api.put(`/Auth/profile`, profileData);
  return response.data;
};

export const deleteUser = async (id: number) => {
  const response = await api.delete(`/Auth/${id}`);
  return response.data;
};
export default api;
