import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/auth/AuthForm";
import { redirectIfAuthenticated } from "@/auth/guards";
import { pageHead } from "@/lib/marketplace";
export const Route = createFileRoute("/login/operator")({
  ssr: false,
  beforeLoad: redirectIfAuthenticated,
  head: () => pageHead("Bus operator login", "Login for your Saaradhi operator account."),
  component: () => <AuthForm role="operator" />,
});
