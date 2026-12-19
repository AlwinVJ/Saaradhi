import { Link, useNavigate, useLocation } from "@tanstack/react-router";
import { BusFront, Menu, X, MessageCircle, UserRound, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import {
  ROLE_NAV,
  PUBLIC_NAV,
  ACCOUNT_NAV,
  ROLE_MESSAGES,
  ROLE_LOGIN,
  ROLE_REGISTER,
  ROLES,
  ROLE_LABEL,
} from "@/auth/roleConfig";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export function Header() {
  const [open, setOpen] = useState(false);
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const nav = auth.role ? ROLE_NAV[auth.role] : PUBLIC_NAV;
  return (
    <header className="border-b border-border bg-card">
      <div className="container-page flex h-20 items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BusFront className="size-6" />
          </span>
          <span className="text-xl font-bold">
            Saar<span className="text-primary">adhi</span>
            <span className="block text-[9px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              The Right Ride for Every Journey.
            </span>
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-semibold lg:flex">
          {nav.map((item) => (
            <Link key={item.to} to={item.to} activeProps={{ className: "text-primary" }}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          {auth.status === "ready" &&
            (auth.role ? (
              <>
                <Button variant="ghost" size="icon" asChild aria-label="Messages">
                  <Link to={ROLE_MESSAGES[auth.role]}>
                    <MessageCircle />
                  </Link>
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="My account">
                      <UserRound />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>{auth.user?.full_name}</DropdownMenuLabel>
                    {ACCOUNT_NAV[auth.role].map((item) => (
                      <DropdownMenuItem key={item.to} asChild>
                        <Link to={item.to}>{item.label}</Link>
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={async () => {
                        await auth.logout();
                        await navigate({ to: "/", replace: true });
                      }}
                    >
                      <LogOut />
                      Log out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <AuthChoice label="Login" />
                <span className="hidden sm:inline-flex">
                  <AuthChoice label="Register" register />
                </span>
              </>
            ))}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Toggle navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav
          key={location.pathname}
          className="container-page flex flex-col gap-4 border-t py-5 text-sm"
          onClick={() => setOpen(false)}
        >
          {nav.map((item) => (
            <Link key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}
          {!auth.role &&
            ROLES.map((role) => (
              <Link key={role} to={ROLE_REGISTER[role]}>
                Register as {ROLE_LABEL[role]}
              </Link>
            ))}
        </nav>
      )}
    </header>
  );
}
function AuthChoice({ label, register = false }: { label: string; register?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={register ? "outline" : "ghost"}>{label}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {ROLES.map((role) => (
          <DropdownMenuItem key={role} asChild>
            <Link to={register ? ROLE_REGISTER[role] : ROLE_LOGIN[role]}>{ROLE_LABEL[role]}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export function Footer() {
  const { role } = useAuth();
  return (
    <footer className="mt-16 bg-primary py-12 text-primary-foreground">
      <div className="container-page grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Link to="/" className="flex items-center gap-2 text-2xl font-bold">
            <BusFront />
            Saaradhi
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-7 opacity-75">
            The Right Ride for Every Journey.
            <br />
            Your next Kerala journey starts with the right bus.
          </p>
          <p className="mt-6 text-xs opacity-60">Kerala, India · All 14 districts</p>
        </div>
        <div>
          <p className="mb-5 font-semibold">Explore</p>
          <div className="flex flex-col gap-3 text-sm opacity-80">
            <Link to="/buses">Find tourist buses</Link>
            <Link to="/find-my-trip">Find My Trip</Link>
            <Link to="/operators">Meet our operators</Link>
            {role !== "operator" && <Link to="/customer/saved-buses">Your saved buses</Link>}
            {role && <Link to={ROLE_MESSAGES[role]}>Messages</Link>}
          </div>
        </div>
        <div>
          <p className="mb-5 font-semibold">For operators</p>
          <div className="flex flex-col gap-3 text-sm opacity-80">
            {role !== "customer" && <Link to="/operator/dashboard">Operator dashboard</Link>}
            {role !== "customer" && <Link to="/operator/buses/new">List your bus</Link>}
            {role !== "customer" && <Link to="/operator/availability">Manage availability</Link>}
          </div>
          <p className="mt-5 text-xs opacity-60">Demo marketplace · No payments collected</p>
        </div>
      </div>
      <div className="container-page mt-10 border-t border-primary-foreground/20 pt-6 text-xs opacity-65">
        © {new Date().getFullYear()} Saaradhi. Made for journeys together.
      </div>
    </footer>
  );
}
