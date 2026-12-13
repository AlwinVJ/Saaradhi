import { redirect } from "@tanstack/react-router";
import { authService } from "@/services/api/authService";
import type { AuthRole, UserFor } from "./authTypes";
import { ROLE_HOME, ROLE_LOGIN } from "./roleConfig";

/**
 * Route guards for `beforeLoad` on browser-only (ssr: false) routes.
 * Demo convenience only: the FastAPI backend must enforce access on every request.
 */
export async function requireRole<R extends AuthRole>(role: R): Promise<{ user: UserFor<R> }> {
  const user = await authService.getCurrentUser();
  if (!user) throw redirect({ to: ROLE_LOGIN[role] });
  if (user.role !== role) throw redirect({ to: ROLE_HOME[user.role] });
  return { user: user as UserFor<R> };
}

/** Keeps signed-in users away from the login and registration pages. */
export async function redirectIfAuthenticated(): Promise<void> {
  const user = await authService.getCurrentUser();
  if (user) throw redirect({ to: ROLE_HOME[user.role] });
}
