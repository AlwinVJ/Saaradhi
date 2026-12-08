import { createContext, useContext, useState, type ReactNode } from "react";
import { authService, type Session } from "@/services/api/authService";
import type { UserRole } from "@/types";

// Placeholder session until FastAPI auth exists; role is switched in the UI.
const Ctx = createContext<{ session: Session; setRole: (r: UserRole) => void } | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(authService.mockSession("customer"));
  return (
    <Ctx.Provider value={{ session, setRole: (r) => setSession(authService.mockSession(r)) }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession must be used inside SessionProvider");
  return v;
}
