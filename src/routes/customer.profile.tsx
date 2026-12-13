import { useState } from "react";
import { customerProfileSchema } from "@/auth/authSchemas";
import { useAuth } from "@/auth/AuthContext";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { customerQuery, pageHead } from "@/lib/marketplace";
import { boundaries } from "@/components/common/States";
import { authService } from "@/services/api/authService";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/customer/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(customerQuery),
  ...boundaries,
  head: () => pageHead("Your profile", "Manage your traveller profile."),
  component: Profile,
});
function Profile() {
  const { data } = useSuspenseQuery(customerQuery);
  const q = useQueryClient();
  const p = data.profile;
  const auth = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid gap-8 py-8 md:grid-cols-[1fr_2fr]">
      <div>
        <h1 className="text-3xl">Hello, {p.full_name.split(" ")[0]}</h1>
        <div className="mt-6 grid grid-cols-3 gap-3 text-center text-xs">
          {[
            ["Saved", data.buses.length],
            ["Inquiries", data.inquiries.length],
            ["Bookings", data.bookings.length],
          ].map(([l, v]) => (
            <div key={l} className="rounded-lg bg-primary-soft p-3">
              <b className="block text-xl text-primary">{v}</b>
              {l}
            </div>
          ))}
        </div>
      </div>
      <form
        className="grid max-w-xl gap-4 rounded-lg border bg-card p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          const f = new FormData(e.currentTarget);
          const result = customerProfileSchema.safeParse({
            full_name: f.get("name"),
            email: f.get("email"),
            phone: f.get("phone"),
          });
          if (!result.success) {
            setError(result.error.issues[0]?.message ?? "Check your profile information.");
            return;
          }
          setBusy(true);
          try {
            await authService.updateProfile({
              full_name: String(f.get("name")),
              email: String(f.get("email")),
              phone: String(f.get("phone")),
            });
            await q.invalidateQueries({ queryKey: ["customer"] });
            await auth.refreshUser();
            toast.success("Profile updated");
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not update profile.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2 className="font-sans font-bold">Profile information</h2>
        <label className="field">
          Full name
          <input name="name" required defaultValue={p.full_name} />
        </label>
        <label className="field">
          Email
          <input type="email" name="email" required defaultValue={p.email} />
        </label>
        <label className="field">
          Phone
          <input name="phone" required defaultValue={p.phone} />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button disabled={busy} className="justify-self-start">
          {busy ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </div>
  );
}
