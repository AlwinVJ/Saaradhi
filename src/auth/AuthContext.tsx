import { createContext, useContext } from "react";
import type {
  AuthRole,
  AuthUser,
  CustomerRegisterRequest,
  CustomerUser,
  LoginRequest,
  OperatorRegisterRequest,
  OperatorUser,
} from "./authTypes";

export interface AuthContextValue {
  /** "loading" until the stored session has been read in the browser. */
  status: "loading" | "ready";
  isAuthenticated: boolean;
  user: AuthUser | null;
  role: AuthRole | null;
  hasRole: (role: AuthRole) => boolean;
  login: (role: AuthRole, req: LoginRequest) => Promise<AuthUser>;
  registerCustomer: (req: CustomerRegisterRequest) => Promise<CustomerUser>;
  registerOperator: (req: OperatorRegisterRequest) => Promise<OperatorUser>;
  logout: () => Promise<void>;
  /** Re-reads the signed-in user after a profile change. */
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
