import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/use-data";
import type { Role } from "@/data/mock";
import { cn } from "@/lib/utils";

export function AuthForm({ mode, initialRole }: { mode: "login" | "register"; initialRole: Role }) {
  const [role, setRole] = useState<Role>(initialRole);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useSession();
  const navigate = useNavigate();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "register" && !name.trim()) return setError("Please enter your name.");
    if (!phone.trim() || password.length < 4) return setError("Enter a phone number and a password of at least 4 characters.");
    login(role, mode === "register" ? name.trim() : undefined);
    navigate({ to: role === "worker" ? "/jobs" : "/agency" });
  };

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-sm rounded-lg border-2 border-foreground bg-card p-6">
        <Link to="/" className="font-display text-lg">Sahar Jaane</Link>
        <h1 className="mt-4 font-display text-3xl">{mode === "login" ? "Log in" : "Create account"}</h1>
        <div className="mt-5 grid grid-cols-2 rounded-md border-2 border-foreground p-0.5 text-sm font-bold">
          {(["worker", "agency_staff"] as Role[]).map((r) => (
            <button type="button" key={r} onClick={() => setRole(r)} className={cn("rounded py-2", role === r && "bg-foreground text-background")}>
              {r === "worker" ? "Worker" : "Agency staff"}
            </button>
          ))}
        </div>
        <div className="mt-5 space-y-4">
          {mode === "register" && (
            <div className="space-y-1.5"><Label htmlFor="name">Full name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="h-12" /></div>
          )}
          <div className="space-y-1.5"><Label htmlFor="phone">Phone number</Label><Input id="phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12" placeholder="98XXXXXXXX" /></div>
          <div className="space-y-1.5"><Label htmlFor="pw">Password</Label><Input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12" /></div>
          {error && <p className="text-sm font-semibold text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="h-12 w-full text-base">{mode === "login" ? "Log in" : "Register"}</Button>
          <p className="text-center text-sm text-muted-foreground">
            {mode === "login" ? (
              <>No account? <Link to="/register" search={{ role }} className="font-semibold text-foreground underline">Register</Link></>
            ) : (
              <>Have an account? <Link to="/login" search={{ role }} className="font-semibold text-foreground underline">Log in</Link></>
            )}
          </p>
          <p className="text-center text-xs text-muted-foreground">Demo only — any details work.</p>
        </div>
      </form>
    </div>
  );
}
