import axios, { type AxiosInstance } from "axios";

// export const BASE_URL = "http://localhost:8080/api";
export const BASE_URL_PROD = "https://classynk-backend-1.onrender.com/";

const axiosClient: AxiosInstance = axios.create({
  baseURL: BASE_URL_PROD,
  withCredentials: true,
});

// Request interceptor
axiosClient.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");

      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor
axiosClient.interceptors.response.use(
  (response) => response,
  (error) =>
    Promise.reject({
      message: error?.response?.data?.message || error.message || "Something went wrong",
      status: error?.response?.status,
    }),
);

export default axiosClient;
