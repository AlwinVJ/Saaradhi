import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/auth/AuthContext";
import { ROLE_HOME, ROLE_LOGIN, ROLE_REGISTER, ROLE_LABEL } from "@/auth/roleConfig";
import type { AuthRole } from "@/auth/authTypes";
import { loginSchema, customerRegisterSchema, operatorRegisterSchema } from "@/auth/authSchemas";
import { KERALA_DISTRICTS } from "@/services/mock/locations";
import { authService } from "@/services/api/authService";

export function AuthForm({ role, register = false }: { role: AuthRole; register?: boolean }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const other = role === "customer" ? "operator" : "customer";
  const demo = authService.demoCredentials(role);
  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-lg">
        <p className="section-label">Saaradhi · {ROLE_LABEL[role]}</p>
        <h1 className="mt-3 text-3xl">{register ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {register ? "Register" : "Log in"} as a {ROLE_LABEL[role].toLowerCase()}.
        </p>
        <div className="mt-7 flex gap-2 border-b pb-3">
          <Button variant="outline" asChild>
            <Link to={register ? ROLE_REGISTER[role] : ROLE_LOGIN[role]}>{ROLE_LABEL[role]}</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to={register ? ROLE_REGISTER[other] : ROLE_LOGIN[other]}>
              {ROLE_LABEL[other]}
            </Link>
          </Button>
        </div>
        {done ? (
          <div className="mt-7 space-y-4" role="status">
            <h2 className="text-2xl">Account created</h2>
            <p className="text-sm text-muted-foreground">
              You can now log in with your email and password.
            </p>
            <Button asChild>
              <Link to={ROLE_LOGIN[role]}>
                Continue to login
                <ArrowRight />
              </Link>
            </Button>
          </div>
        ) : (
          <form
            className="mt-7 grid gap-5 rounded-lg border bg-card p-6"
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              setErrors({});
              const raw = Object.fromEntries(new FormData(e.currentTarget));
              const result = (
                register
                  ? role === "customer"
                    ? customerRegisterSchema
                    : operatorRegisterSchema
                  : loginSchema
              ).safeParse(raw);
              if (!result.success) {
                const fields: Record<string, string> = {};
                for (const issue of result.error.issues) {
                  const key = String(issue.path[0]);
                  fields[key] ??= issue.message;
                }
                setErrors(fields);
                return;
              }
              setBusy(true);
              try {
                if (register) {
                  if (role === "customer")
                    await authService.registerCustomer(customerRegisterSchema.parse(raw));
                  else await authService.registerOperator(operatorRegisterSchema.parse(raw));
                  setDone(true);
                } else {
                  const user = await auth.login(role, loginSchema.parse(raw));
                  await navigate({ to: ROLE_HOME[user.role], replace: true });
                }
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : "Could not sign in. Please try again.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {register &&
              (role === "operator" ? (
                <>
                  <Field name="business_name" label="Business / operator name" errors={errors} />
                  <Field name="contact_name" label="Contact person's name" errors={errors} />
                </>
              ) : (
                <Field name="full_name" label="Full name" errors={errors} />
              ))}
            <Field name="email" label="Email address" type="email" errors={errors} />
            {register && <Field name="phone" label="Phone number" type="tel" errors={errors} />}
            {register && role === "operator" && (
              <label className="field">
                Business district
                <select
                  aria-label="Business district"
                  name="district"
                  defaultValue=""
                  aria-invalid={!!errors["district"]}
                >
                  <option value="">Select a district</option>
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
                {errors["district"] && (
                  <span className="text-destructive">{errors["district"]}</span>
                )}
              </label>
            )}
            <Password name="password" label="Password" errors={errors} register={register} />
            {register && (
              <Password name="confirm_password" label="Confirm password" errors={errors} register />
            )}
            {register && (
              <p className="text-xs text-muted-foreground">
                Use 8–72 characters for your password.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {Object.keys(errors).length > 0 && (
              <p role="alert" className="sr-only">
                Please correct the highlighted fields.
              </p>
            )}
            <Button type="submit" disabled={busy}>
              {busy ? "Please wait…" : register ? "Create account" : "Log in"}
              <ArrowRight />
            </Button>
          </form>
        )}
        <p className="mt-6 text-center text-sm">
          {register ? "Already have an account?" : "New to Saaradhi?"}{" "}
          <Link
            className="font-semibold text-primary"
            to={register ? ROLE_LOGIN[role] : ROLE_REGISTER[role]}
          >
            {register ? "Log in" : "Register"}
          </Link>
        </p>
        <p className="mt-6 text-xs leading-6 text-muted-foreground">
          Demonstration-only sign-in. Accounts are stored in this browser, not securely on a server.
          Use a test password, not a real one.
        </p>
        {!register && demo && (
          <details className="mt-3 text-xs text-muted-foreground">
            <summary className="cursor-pointer">Sample account</summary>
            <p className="mt-2 break-all">
              {demo.email} · {demo.password}
            </p>
          </details>
        )}
      </div>
    </div>
  );
}
function Field({
  name,
  label,
  type = "text",
  errors,
}: {
  name: string;
  label: string;
  type?: string;
  errors: Record<string, string>;
}) {
  return (
    <label className="field">
      {label}
      <input
        aria-label={label}
        name={name}
        type={type}
        maxLength={type === "email" ? 255 : 100}
        autoComplete={type === "email" ? "email" : type === "tel" ? "tel" : "name"}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
      />
      {errors[name] && (
        <span id={`${name}-error`} className="text-destructive">
          {errors[name]}
        </span>
      )}
    </label>
  );
}
function Password({
  name,
  label,
  errors,
  register,
}: {
  name: string;
  label: string;
  errors: Record<string, string>;
  register: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <label className="field">
      {label}
      <span className="relative">
        <input
          aria-label={label}
          name={name}
          type={show ? "text" : "password"}
          maxLength={72}
          autoComplete={register ? "new-password" : "current-password"}
          className="pr-12"
          aria-invalid={!!errors[name]}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-1 top-1"
          aria-label={`${show ? "Hide" : "Show"} ${label.toLowerCase()}`}
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </Button>
      </span>
      {errors[name] && <span className="text-destructive">{errors[name]}</span>}
    </label>
  );
}
