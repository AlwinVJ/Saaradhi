import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { RoleGate } from "@/components/common/RoleGate";
export const Route = createFileRoute("/customer")({ ssr: false, component: Layout });
function Layout() {
  return (
    <RoleGate role="customer">
      <div className="container-page py-9">
        <p className="section-label">Your account</p>
        <nav className="mt-5 flex gap-2 overflow-x-auto border-b pb-3 text-sm">
          {(
            [
              ["/customer/profile", "Profile"],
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
    </RoleGate>
  );
}
