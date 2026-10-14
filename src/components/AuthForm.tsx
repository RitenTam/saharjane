import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AuthError } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth, useSession } from "@/hooks/use-data";
import type { Role } from "@/data/mock";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import { cn } from "@/lib/utils";

export function AuthForm({ mode, initialRole }: { mode: "login" | "register"; initialRole: Role }) {
  const [role, setRole] = useState<Role>(initialRole);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signIn, signUp } = useAuth();
  const { login } = useSession();
  const navigate = useNavigate();

  const destination = role === "worker" ? "/jobs" : "/agency";

  const finishDemoLogin = (displayName?: string) => {
    login(role, displayName);
    navigate({ to: destination });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (
      !email.trim() ||
      (mode === "register"
        ? !isValidRegistrationEmail(email.trim())
        : !/^\S+@\S+\.\S+$/.test(email.trim()))
    )
      return setError(
        mode === "register"
          ? "Enter a Gmail address containing both letters and numbers."
          : "Enter a valid email address.",
      );
    if (password.length < 6) return setError("Password must be at least 6 characters.");

    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (mode === "register" && (!isValidName(firstName) || !isValidName(lastName))) {
      return setError("First name and last name must contain alphabets only.");
    }

    if (!isSupabaseConfigured()) {
      finishDemoLogin(mode === "register" ? fullName : undefined);
      return;
    }

    setIsSubmitting(true);

    try {
      if (mode === "register") {
        const result = await signUp({
          email: email.trim(),
          password,
          fullName,
          phone: "",
          role,
        });

        if (!result.hasSession) {
          setMessage(
            "Registration successful. Check your email to confirm your account, then log in.",
          );
          return;
        }
      } else {
        const authenticatedRole = await signIn(email.trim(), password);
        await navigate({ to: authenticatedRole === "worker" ? "/jobs" : "/agency" });
        return;
      }

      await navigate({ to: role === "worker" ? "/jobs" : "/agency" });
    } catch (submitError) {
      setError(getAuthErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");

    if (!isSupabaseConfigured()) {
      finishDemoLogin();
      return;
    }

    setIsSubmitting(true);

    try {
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", destination);
      if (mode === "register") callbackUrl.searchParams.set("role", role);

      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl.toString() },
      });
      if (signInError) throw signInError;
    } catch (signInError) {
      setError(getAuthErrorMessage(signInError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-lg border-2 border-foreground bg-card p-6"
      >
        <Link to="/" className="font-display text-lg">
          Sahar Jaane
        </Link>
        <h1 className="mt-4 font-display text-3xl">
          {mode === "login" ? "Log in" : "Create account"}
        </h1>
        {mode === "register" && (
          <div className="mt-5 grid grid-cols-2 rounded-md border-2 border-foreground p-0.5 text-sm font-bold">
            {(["worker", "agency_staff"] as Role[]).map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => setRole(r)}
                className={cn("rounded py-2", role === r && "bg-foreground text-background")}
              >
                {r === "worker" ? "Worker" : "Agency staff"}
              </button>
            ))}
          </div>
        )}
        <div className="mt-5 space-y-4">
          {mode === "register" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="first-name">First name</Label>
                <Input
                  id="first-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value.replace(/[^A-Za-z]/g, ""))}
                  className="h-12"
                  autoComplete="given-name"
                  pattern="[A-Za-z]+"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="last-name">Last name</Label>
                <Input
                  id="last-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value.replace(/[^A-Za-z]/g, ""))}
                  className="h-12"
                  autoComplete="family-name"
                  pattern="[A-Za-z]+"
                  required
                />
              </div>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12"
              autoComplete="email"
              pattern={mode === "register" ? "[A-Za-z0-9._%+-]+@gmail\\.com" : undefined}
              title={
                mode === "register"
                  ? "Use a Gmail address containing at least one letter and one number."
                  : undefined
              }
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pw">Password</Label>
            <Input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              minLength={6}
              required
            />
          </div>
          {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
          {message && (
            <p role="status" className="text-sm font-semibold text-success">
              {message}
            </p>
          )}
          <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={isSubmitting}>
            {isSubmitting ? "Please wait..." : mode === "login" ? "Log in" : "Register"}
          </Button>
          {mode === "login" && (
            <Button
              asChild
              type="button"
              size="lg"
              variant="outline"
              className="h-12 w-full text-base"
            >
              <Link to="/">Back to homepage</Link>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-12 w-full text-base"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
          >
            Continue with Google
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {mode === "login" ? (
              <>
                No account?{" "}
                <Link
                  to="/register"
                  search={{ role }}
                  className="font-semibold text-foreground underline"
                >
                  Register
                </Link>
              </>
            ) : (
              <>
                Have an account?{" "}
                <Link
                  to="/login"
                  search={{ role }}
                  className="font-semibold text-foreground underline"
                >
                  Log in
                </Link>
              </>
            )}
          </p>
          <p className="text-center text-xs text-muted-foreground">
            Demo mode fallback is enabled when live Supabase auth is not configured.
          </p>
        </div>
      </form>
    </div>
  );
}

function isValidName(value: string) {
  return /^[A-Za-z]+$/.test(value.trim());
}

function isValidRegistrationEmail(value: string) {
  return /^(?=[A-Za-z0-9._%+-]*[A-Za-z])(?=[A-Za-z0-9._%+-]*\d)[A-Za-z0-9._%+-]+@gmail\.com$/i.test(
    value,
  );
}

function getAuthErrorMessage(error: unknown) {
  if (error instanceof AuthError) {
    if (
      error.code === "validation_failed" &&
      error.message.toLowerCase().includes("unsupported provider")
    ) {
      return "Google sign-in is not enabled yet. Enable Google under Supabase Authentication > Providers, then try again.";
    }
    if (error.code === "invalid_credentials") return "Email or password is incorrect.";
    if (error.code === "email_not_confirmed")
      return "Please confirm your email address before logging in.";
    if (error.code === "user_already_exists" || error.code === "email_exists")
      return "An account with this email already exists. Try logging in.";
    if (error.code === "weak_password") return error.message;
    if (error.code === "invalid_email" || error.code === "email_address_invalid")
      return "Enter a valid email address.";
    if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") {
      return "Too many attempts. Please wait and try again.";
    }
  }

  return error instanceof Error ? error.message : "Authentication failed. Please try again.";
}
