import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { requireRole } from "@/auth/guards";
export const Route = createFileRoute("/customer")({
  ssr: false,
  beforeLoad: () => requireRole("customer"),
  component: Layout,
});
function Layout() {
  return (
    <div className="container-page py-9">
      <p className="section-label">Your account</p>
      <nav className="mt-5 flex gap-2 overflow-x-auto border-b pb-3 text-sm">
        {(
          [
            ["/customer/profile", "Profile"],
            ["/my-trips", "My Trips"],
            ["/find-my-trip", "Find My Trip"],
            ["/customer/saved-buses", "Saved buses"],
            ["/customer/inquiries", "Inquiries & bookings"],
            ["/messages", "Conversations"],
          ] as const
        ).map(([to, label]) => (
          <Link
            key={to}
            to={to}
            className="whitespace-nowrap rounded px-3 py-2 text-muted-foreground"
            activeProps={{ className: "bg-primary-soft text-primary" }}
          >
            {label}
          </Link>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
