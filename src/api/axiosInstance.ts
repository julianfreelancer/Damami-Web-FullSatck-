import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import Swal from "sweetalert2";

const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api",

  timeout: 30000,

  withCredentials: true,

  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// Prevent multiple 401 redirects
let isHandlingUnauthorized = false;

// Prevent multiple network-error popups
let isShowingNetworkError = false;

// Prevent multiple server-error popups
let isShowingServerError = false;

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retried?: boolean;
};

/**
 * Request Interceptor
 * Attach token to every request
 */
axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem("auth_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);


 //------------------- Response Interceptor------------------//
 //-------------------- Handle global API errors-------------//
 
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },

  async (error: AxiosError<{ message?: string }>) => {
    const status = error.response?.status;
    const originalConfig = error.config as RetryableRequestConfig | undefined;

    // Retry once on transient network/timeout or gateway errors for idempotent GET requests
    const isTransientGatewayError = status === 502 || status === 503 || status === 504;
    if (
      originalConfig &&
      !originalConfig._retried &&
      originalConfig.method?.toLowerCase() === "get" &&
      (!error.response || isTransientGatewayError)
    ) {
      originalConfig._retried = true;
      await new Promise((resolve) => setTimeout(resolve, 600));
      return axiosInstance(originalConfig);
    }

//---------------- 1. Server unavailable / Network Error-------------------
    
    if (!error.response) {
      if (!isShowingNetworkError) {
        isShowingNetworkError = true;

        await Swal.fire({
          icon: "error",
          title: "Server Unavailable",
          text: "Unable to connect to the server. Please try again later.",
          confirmButtonText: "OK",
        });

        isShowingNetworkError = false;
      }

      return Promise.reject(error);
    }

 
     //----------------------- 2. Unauthorized----------------------
  
    if (status === 401) {
      if (!isHandlingUnauthorized) {
        isHandlingUnauthorized = true;

        // Clear authentication data
        localStorage.removeItem("auth_token");
        localStorage.removeItem("user");

        // Optional
        // localStorage.removeItem("refresh_token");

        await Swal.fire({
          icon: "warning",
          title: "Session Expired",
          text: "Your session has expired. Please login again.",
          confirmButtonText: "Login",
        });

        // Redirect to login
        window.location.href = "/login";
      }

      return Promise.reject(error);
    }

    
    //--------------------- * 3. Forbidden-------------------------
   
    if (status === 403) {
      await Swal.fire({
        icon: "warning",
        title: "Access Denied",
        text: error.response.data?.message || "You don't have permission to perform this action.",
        confirmButtonText: "OK",
      });

      return Promise.reject(error);
    }

   
     //------------------------------ 4. Not Found-----------------------
    
    if (status === 404) {
      await Swal.fire({
        icon: "error",
        title: "Not Found",
        text: error.response.data?.message || "The requested resource was not found.",
        confirmButtonText: "OK",
      });

      return Promise.reject(error);
    }

    
     //----------------- 5. Bad Request----------------------------
    
    if (status === 400) {
      await Swal.fire({
        icon: "warning",
        title: "Invalid Request",
        text: error.response.data?.message || "Please check your request and try again.",
        confirmButtonText: "OK",
      });

      return Promise.reject(error);
    }

  
     //------------------------6. Server Error----------------------
     
    if (status !== undefined && status >= 500) {
      if (!isShowingServerError) {
        isShowingServerError = true;

        await Swal.fire({
          icon: "error",
          title: "Server Error",
          text: error.response.data?.message || "Something went wrong on the server.",
          confirmButtonText: "OK",
        });

        isShowingServerError = false;
      }

      return Promise.reject(error);
    }

    
    //--------------------------------- * Other errors------------------------
    
    return Promise.reject(error);
  }
);

export default axiosInstance;
