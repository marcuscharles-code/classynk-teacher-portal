// ============================
// SHARED TYPES
// ============================

export interface ApiErrorResponse {
  message: string;
}

export type SchoolType = "primary" | "secondary" | "tertiary";

export type Country = "nigeria" | "america" | "india";

export interface User {
  id: string;
  email: string;
  role: string;
  schoolId: string;
  status?: string;
}

export interface School {
  id: string;
  schoolName: string;
  slug: string;
}

// ============================
// REQUEST TYPES
// ============================

export interface LoginPayload {
  email: string;
  password: string;
  schoolId?: string;
}

export interface InviteUserPayload {
  email: string;
  role: "teacher" | "student";
  firstName: string;
  lastName: string;
  gender?: string;
  [key: string]: unknown;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

// ============================
// RESPONSE TYPES
// ============================

export interface LoginResponse {
  token: string;
  user: User;
  profile: unknown | null;
  mustChangePassword?: boolean;
}

export interface InviteUserResponse {
  userId: string;
  email: string;
  role: string;
  status: string;
}

export interface AcceptInviteResponse {
  token: string;
  email: string;
  role: string;
  schoolId: string;
  mustChangePassword: boolean;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
}
