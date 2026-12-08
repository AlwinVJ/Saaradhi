import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import {
  LayoutDashboard,
  BusFront,
  MessageCircle,
  CalendarDays,
  Inbox,
  ArrowLeft,
} from "lucide-react";
import { RoleGate } from "@/components/common/RoleGate";
import { useSession } from "@/hooks/useSession";
export const Route = createFileRoute("/operator")({ ssr: false, component: OperatorLayout });
function OperatorLayout() {
  const { setRole } = useSession();
  return (
    <RoleGate role="operator">
      <div className="border-b bg-primary-soft">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="section-label">Operator workspace</p>
            <p className="mt-1 text-sm font-bold">Green Valley Holidays</p>
          </div>
          <Link
            to="/"
            onClick={() => setRole("customer")}
            className="flex items-center gap-2 text-xs text-primary"
          >
            <ArrowLeft className="size-3" />
            Customer view
          </Link>
        </div>
      </div>
      <div className="container-page grid gap-7 py-8 lg:grid-cols-[200px_1fr]">
        <nav className="flex gap-2 overflow-x-auto lg:flex-col">
          {[
            { to: "/operator/dashboard", label: "Overview", icon: LayoutDashboard },
            { to: "/operator/buses", label: "My fleet", icon: BusFront },
            { to: "/operator/inquiries", label: "Inquiries", icon: Inbox },
            { to: "/operator/availability", label: "Availability", icon: CalendarDays },
            { to: "/operator/messages", label: "Messages", icon: MessageCircle },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center gap-2 whitespace-nowrap rounded px-4 py-3 text-xs font-semibold text-muted-foreground"
              activeProps={{ className: "bg-primary text-primary-foreground" }}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </RoleGate>
  );
}
