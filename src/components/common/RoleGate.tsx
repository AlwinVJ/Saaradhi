import type { ReactNode } from "react";
import { useSession } from "@/hooks/useSession";
import { Button } from "@/components/ui/button";
import type { UserRole } from "@/types";
/** Route-protection placeholder; replace the role check with FastAPI session validation. */
export function RoleGate({ role, children }: { role: UserRole; children: ReactNode }) {
  const { session, setRole } = useSession();
  if (session.role === role) return <>{children}</>;
  return (
    <div className="container-page py-20">
      <p className="section-label">Demo access</p>
      <h1 className="mt-3 text-3xl">Continue in {role} view</h1>
      <p className="mt-3 max-w-lg text-sm text-muted-foreground">
        Sign-in is a placeholder for now. Switch views to preview this part of the marketplace.
      </p>
      <Button className="mt-6" onClick={() => setRole(role)}>
        Switch to {role} view
      </Button>
    </div>
  );
}
