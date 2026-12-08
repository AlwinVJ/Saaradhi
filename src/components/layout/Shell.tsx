import { Link, useLocation } from "@tanstack/react-router";
import { BusFront, ArrowUpRight, Menu, X, Heart, MessageCircle, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useSession } from "@/hooks/useSession";
export function Header() {
  const [open, setOpen] = useState(false);
  const { setRole } = useSession();
  const location = useLocation();
  return (
    <header className="border-b border-border bg-card">
      <div className="container-page flex h-20 items-center justify-between gap-5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BusFront className="size-6" />
          </span>
          <span className="text-xl font-bold">
            Saar<span className="text-primary">adhi</span>
            <span className="block text-[9px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              The Right Ride for Every Journey.
            </span>
          </span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-semibold lg:flex">
          <Link to="/buses" activeProps={{ className: "text-primary" }}>
            Find a bus
          </Link>
          <Link to="/operators" activeProps={{ className: "text-primary" }}>
            Our operators
          </Link>
          <Link to="/customer/saved-buses" className="flex gap-2">
            <Heart className="size-4" />
            Saved buses
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild aria-label="Messages">
            <Link to="/messages">
              <MessageCircle />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" asChild aria-label="My account">
            <Link to="/customer/profile">
              <UserRound />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="hidden border-primary text-primary sm:inline-flex"
          >
            <Link to="/operator/dashboard" onClick={() => setRole("operator")}>
              List your bus
              <ArrowUpRight />
            </Link>
          </Button>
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
          <Link to="/buses">Find a bus</Link>
          <Link to="/operators">Our operators</Link>
          <Link to="/customer/saved-buses">Saved buses</Link>
          <Link to="/operator/dashboard" onClick={() => setRole("operator")}>
            List your bus
          </Link>
        </nav>
      )}
    </header>
  );
}
export function Footer() {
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
            <Link to="/operators">Meet our operators</Link>
            <Link to="/customer/saved-buses">Your saved buses</Link>
            <Link to="/messages">Messages</Link>
          </div>
        </div>
        <div>
          <p className="mb-5 font-semibold">For operators</p>
          <div className="flex flex-col gap-3 text-sm opacity-80">
            <Link to="/operator/dashboard">Operator dashboard</Link>
            <Link to="/operator/buses/new">List your bus</Link>
            <Link to="/operator/availability">Manage availability</Link>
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
