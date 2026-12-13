import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authService } from "@/services/api/authService";
import { AuthContext, type AuthContextValue } from "./AuthContext";
import type { AuthUser } from "./authTypes";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // The server never knows the session, so the first render is always "loading".
  const [state, setState] = useState<Pick<AuthContextValue, "status" | "user">>({
    status: "loading",
    user: null,
  });

  const apply = useCallback(
    async <U extends AuthUser | null>(user: U): Promise<U> => {
      setState({ status: "ready", user });
      // Saved buses and inquiries belong to whoever is signed in.
      await queryClient.invalidateQueries({ queryKey: ["customer"], refetchType: "all" });
      return user;
    },
    [queryClient],
  );

  useEffect(() => {
    let active = true;
    authService
      .getCurrentUser()
      .catch(() => null)
      .then((user) => {
        if (active) void apply(user);
      });
    return () => {
      active = false;
    };
  }, [apply]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      isAuthenticated: state.user !== null,
      role: state.user?.role ?? null,
      hasRole: (role) => state.user?.role === role,
      login: async (role, req) =>
        apply(
          await (role === "customer"
            ? authService.loginCustomer(req)
            : authService.loginOperator(req)),
        ),
      registerCustomer: (req) => authService.registerCustomer(req),
      registerOperator: (req) => authService.registerOperator(req),
      logout: async () => {
        await queryClient.cancelQueries();
        await authService.logout();
        queryClient.removeQueries({ queryKey: ["portal"] });
        queryClient.removeQueries({ queryKey: ["conversations"] });
        queryClient.removeQueries({ queryKey: ["messages"] });
        await apply(null);
      },
      refreshUser: async () => {
        await apply(await authService.getCurrentUser());
      },
    }),
    [state, apply, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
