import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("saheli_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      if (path !== "/login" && path !== "/register" && path !== "/") {
        localStorage.removeItem("saheli_token");
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post("/api/auth/register", data),
  login: (data) => api.post("/api/auth/login", data),
  me: () => api.get("/api/auth/me"),
  getProfile: () => api.get("/api/profile"),
  updateProfile: (data) => api.put("/api/profile", data),
};

export const dashboardAPI = {
  summary: (params) => api.get("/api/dashboard/summary", { params }),
  charts: (params) => api.get("/api/dashboard/charts", { params }),
};

export const transactionsAPI = {
  list: (params) => api.get("/api/transactions", { params }),
  create: (data) => api.post("/api/transactions", data),
  update: (id, data) => api.put(`/api/transactions/${id}`, data),
  remove: (id) => api.delete(`/api/transactions/${id}`),
};

export const aiAPI = {
  chat: (data) => api.post("/api/ai/chat", data),
  summary: (language) => api.post(`/api/ai/financial-summary?language=${language}`),
  history: () => api.get("/api/ai/history"),
};

export const fraudAPI = {
  alerts: () => api.get("/api/fraud/alerts"),
  analyze: (language) => api.post(`/api/fraud/analyze?language=${language}`),
  report: (data) => api.post("/api/fraud/report", data),
  disclaimer: (language) => api.get(`/api/fraud/disclaimer?language=${language}`),
};

export const savingsAPI = {
  recommendation: (language) => api.get(`/api/savings/recommendation?language=${language}`),
  goals: () => api.get("/api/savings/goals"),
  createGoal: (data) => api.post("/api/savings/goals", data),
  updateGoal: (id, data) => api.put(`/api/savings/goals/${id}`, data),
  deleteGoal: (id) => api.delete(`/api/savings/goals/${id}`),
};

export const creditAPI = {
  readiness: (language) => api.get(`/api/credit/readiness?language=${language}`),
};

export const insuranceAPI = {
  products: (category) => api.get("/api/insurance/products", { params: category && category !== "All" ? { category } : {} }),
};

export const complaintsAPI = {
  list: () => api.get("/api/complaints"),
  create: (data) => api.post("/api/complaints", data),
  get: (id) => api.get(`/api/complaints/${id}`),
  updateStatus: (id, data) => api.put(`/api/complaints/${id}/status`, data),
};

export const notificationsAPI = {
  list: () => api.get("/api/notifications"),
  markRead: (id) => api.put(`/api/notifications/${id}/read`),
  markAllRead: () => api.put("/api/notifications/read-all"),
};

export default api;
