import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/auth/AuthForm";
import { redirectIfAuthenticated } from "@/auth/guards";
import { pageHead } from "@/lib/marketplace";
export const Route = createFileRoute("/login/customer")({
  ssr: false,
  beforeLoad: redirectIfAuthenticated,
  head: () => pageHead("Customer login", "Login for your Saaradhi customer account."),
  component: () => <AuthForm role="customer" />,
});
