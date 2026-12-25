import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.trim()
    ? import.meta.env.VITE_API_URL.trim().replace(/\/+$/, "")
    : import.meta.env.DEV
    ? "http://127.0.0.1:8000"
    : "";

const API = axios.create({
  baseURL: API_BASE_URL || "/",
  timeout: 30000,
});

// Attach token to outgoing requests if available
API.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem("invoiceos_auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore storage read errors
  }
  return config;
});

// Authentication APIs
export const loginUser = async (credentials) => {
  const response = await API.post("/auth/login", credentials);
  return response.data;
};

export const registerUser = async (userData) => {
  const response = await API.post("/auth/register", userData);
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await API.get("/auth/me");
  return response.data;
};

export const updateUserProfileApi = async (updates) => {
  const response = await API.put("/auth/profile", updates);
  return response.data;
};

// Processing & Pipeline APIs
export const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await API.post("/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const processInvoice = async (filename, file_path) => {
  const response = await API.post("/process", {
    filename,
    file_path,
  });

  return response.data;
};

// Persisted Invoices CRUD
export const getInvoices = async () => {
  const response = await API.get("/invoices");
  return response.data;
};

export const updateInvoiceApi = async (invoiceId, updates) => {
  const response = await API.patch(`/invoices/${encodeURIComponent(invoiceId)}`, updates);
  return response.data;
};

export const deleteInvoiceApi = async (invoiceId) => {
  const response = await API.delete(`/invoices/${encodeURIComponent(invoiceId)}`);
  return response.data;
};

export const clearInvoicesApi = async () => {
  const response = await API.delete("/invoices");
  return response.data;
};

// Analytics, Activities & Assistant
export const getAnalytics = async () => {
  const response = await API.get("/analytics");
  return response.data;
};

export const getActivitiesApi = async () => {
  const response = await API.get("/activities");
  return response.data;
};

export const clearActivitiesApi = async () => {
  const response = await API.delete("/activities");
  return response.data;
};

export const queryAssistantApi = async (query, invoice_id = null) => {
  const response = await API.post("/assistant", { query, invoice_id });
  return response.data;
};

export const dispatchEmailApi = async (dispatchData) => {
  const response = await API.post("/dispatch/email", dispatchData);
  return response.data;
};

export const testSmtpApi = async (smtpData) => {
  const response = await API.post("/dispatch/smtp-test", smtpData);
  return response.data;
};

export const confirmWebmailDispatchApi = async (confirmData) => {
  const response = await API.post("/dispatch/email/confirm", confirmData);
  return response.data;
};

export const dispatchPortalApi = async (portalData) => {
  const response = await API.post("/dispatch/portal", portalData);
  return response.data;
};

export const dispatchErpApi = async (erpData) => {
  const response = await API.post("/dispatch/erp", erpData);
  return response.data;
};

export default API;