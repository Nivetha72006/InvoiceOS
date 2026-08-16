import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
  timeout: 10000,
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

// Processing & Analytics APIs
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

export const getAnalytics = async () => {
  const response = await API.get("/analytics");
  return response.data;
};

export const dispatchEmailApi = async (dispatchData) => {
  const response = await API.post("/dispatch/email", dispatchData);
  return response.data;
};

export default API;