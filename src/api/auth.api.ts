import axiosInstance from "./axiosInstance";
import type {
  UserRole,
  AdminPermissions,
} from "../permissions/permissions.constants";

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    assignedDistrict?: string;
    assignedTehsil?: string;
    permissions?: AdminPermissions;
  };
}

export const authApi = {
  login: async (
    identifier: string,
    role: UserRole,
    password?: string,
  ): Promise<LoginResponse> => {
    try {
      const pwd =
        password && password !== "••••••••"
          ? password
          : role === "SUPERADMIN"
            ? "SuperAdmin@123456"
            : "Password123!";

      const response = await axiosInstance.post("/auth/login", {
        identifier: identifier.trim(),
        email: identifier.trim(),
        password: pwd,
      });

      if (response.data && response.data.data) {
        const { accessToken, user } = response.data.data;
        const normalizedRole = (user.role?.toUpperCase() || role) as UserRole;
        localStorage.setItem("auth_token", accessToken);
        localStorage.setItem("app_user_role", normalizedRole);
        localStorage.setItem("app_user_name", user.name || "");
        localStorage.setItem("app_user_email", user.email || "");
        localStorage.setItem("app_user_district", user.assignedDistrict || "");
        localStorage.setItem("app_user_tehsil", user.assignedTehsil || "");

        if (user.permissions) {
          localStorage.setItem(
            "app_admin_permissions",
            JSON.stringify(user.permissions),
          );
        }

        return {
          token: accessToken,
          user: {
            id: user.id || user._id,
            name: user.name,
            email: user.email,
            role: normalizedRole,
            assignedDistrict: user.assignedDistrict || "",
            assignedTehsil: user.assignedTehsil || "",
            permissions: user.permissions,
          },
        };
      }

      throw new Error(response.data?.message || "लॉगिन विफल (Login failed)");
    } catch (apiError: any) {
      const errorMsg =
        apiError.response?.data?.message ||
        apiError.message ||
        "लॉगिन विफल (Login failed. Please check credentials.)";
      throw new Error(errorMsg);
    }
  },

  requestPasswordResetOtp: async (
    identifier: string,
  ): Promise<{ message: string; targetMasked?: string; devOtp?: string }> => {
    const res = await axiosInstance.post("/auth/forgot-password-otp", {
      identifier,
    });
    return res.data?.data || { message: res.data?.message };
  },

  verifyOtpAndResetPassword: async (data: {
    identifier: string;
    otp: string;
    newPassword: string;
  }): Promise<{ message: string }> => {
    const res = await axiosInstance.post("/auth/reset-password-otp", data);
    return res.data;
  },

  logout: async (): Promise<void> => {
    try {
      await axiosInstance.post("/auth/logout", {});
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("app_user_role");
      localStorage.removeItem("app_user_name");
      localStorage.removeItem("app_user_email");
      localStorage.removeItem("app_user_district");
      localStorage.removeItem("app_user_tehsil");
    }
  },
};
