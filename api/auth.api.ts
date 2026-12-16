import axiosClient from "../api/axiosInstance";
import {
  LoginPayload,
  LoginResponse,
  AcceptInviteResponse,
  ChangePasswordPayload,
  ChangePasswordResponse,
} from "../src/types/auth";
import type { SchoolBrand } from "../src/lib/schools";

const authRoute = "/v1/auth";

export const loginUser = async (payload: LoginPayload): Promise<LoginResponse> => {
  try {
    const response = await axiosClient.post(`${authRoute}/login`, payload);
    return response.data.data;
  } catch (error) {
    throw error;
  }
};

export const acceptInvite = async (token: string): Promise<AcceptInviteResponse> => {
  try {
    const response = await axiosClient.get(`${authRoute}/accept-invite`, {
      params: { token },
    });
    return response.data.data;
  } catch (error) {
    console.error("Accept invite error:", error);
    throw error;
  }
};

// export const changePassword = async (payload: ChangePasswordPayload): Promise<ChangePasswordResponse> => {
//   try {
//     const response = await axiosClient.patch(`${authRoute}/change-password`, payload);
//     return response.data;
//   } catch (error) {
//     console.error("Change password error:", error);
//     throw error;
//   }
// };

export const getMe = async () => {
  try {
    const response = await axiosClient.get(`${authRoute}/me`);
    return response.data.data;
  } catch (error) {
    console.error("Get me error:", error);
    throw error;
  }
};

export const getSchoolBySlug = async (slug: string): Promise<SchoolBrand> => {
  try {
    const response = await axiosClient.get(`/${slug}`);
    return response.data.data;
  } catch (error) {
    console.error("Slug error:", error);
    throw error;
  }
};
