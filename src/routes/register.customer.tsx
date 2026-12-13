import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/auth/AuthForm";
import { redirectIfAuthenticated } from "@/auth/guards";
import { pageHead } from "@/lib/marketplace";
export const Route = createFileRoute("/register/customer")({
  ssr: false,
  beforeLoad: redirectIfAuthenticated,
  head: () => pageHead("Customer register", "Register for your Saaradhi customer account."),
  component: () => <AuthForm role="customer" register />,
});
