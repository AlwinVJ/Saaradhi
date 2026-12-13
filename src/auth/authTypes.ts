import type { ID, ISODateTime } from "@/types";

// Auth contracts mirror the planned FastAPI schemas (snake_case on purpose).
export type AuthRole = "customer" | "operator";

interface AuthUserBase {
  id: ID;
  full_name: string;
  email: string;
  phone: string;
  created_at: ISODateTime;
}
export interface CustomerUser extends AuthUserBase {
  role: "customer";
}
export interface OperatorUser extends AuthUserBase {
  role: "operator";
  operator_id: ID;
  business_name: string;
  district: string;
}
export type AuthUser = CustomerUser | OperatorUser;
export type UserFor<R extends AuthRole> = Extract<AuthUser, { role: R }>;

export interface LoginRequest {
  email: string;
  password: string;
}
export interface CustomerRegisterRequest {
  full_name: string;
  email: string;
  phone: string;
  password: string;
}
export interface OperatorRegisterRequest {
  business_name: string;
  contact_name: string;
  email: string;
  phone: string;
  district: string;
  password: string;
}
/** Response of the FastAPI login and register endpoints. */
export interface AuthResponse<U extends AuthUser = AuthUser> {
  access_token: string;
  token_type: "bearer";
  user: U;
}

export type AuthErrorCode = "invalid_credentials" | "wrong_role" | "email_taken" | "unknown";
export class AuthError extends Error {
  constructor(
    public code: AuthErrorCode,
    message: string,
  ) {
    super(message);
  }
}
