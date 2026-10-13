import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box } from "@/components/Bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth, useNeighborhoods, useProfile } from "@/hooks/use-data";
import { isValidNepalMobile, NEPAL_MOBILE_HINT } from "@/lib/phone";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/profile")({
  head: () => seo("My profile", "Update your contact details, neighborhood and password on Sahar Jaane."),
  component: Profile,
});

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Profile() {
  const { user, save } = useProfile();
  const { changePassword } = useAuth();
  const { neighborhoods } = useNeighborhoods();
  const [form, setForm] = useState({ name: "", email: "", phone: "", neighborhoodId: "", landmark: "" });
  const [saved, setSaved] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (user)
      setForm({
        name: user.name,
        email: user.email ?? "",
        phone: user.phone ?? "",
        neighborhoodId: user.neighborhoodId ?? "",
        landmark: user.landmark ?? "",
      });
  }, [user]);

  if (!user)
    return (
      <AppShell>
        <PageHeader title="My profile" sub="Please log in to see your profile." />
      </AppShell>
    );

  const set = (k: keyof typeof form) => (v: string) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  };

  const submitPw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw.current || !pw.next) return setPwMsg({ ok: false, text: "Fill in all password fields." });
    if (pw.next !== pw.confirm) return setPwMsg({ ok: false, text: "New password and confirm do not match." });
    if (pw.next.length < 6) return setPwMsg({ ok: false, text: "New password must be at least 6 characters." });

    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: "", next: "", confirm: "" });
      setPwMsg({ ok: true, text: "Password changed." });
    } catch (error) {
      setPwMsg({ ok: false, text: error instanceof Error ? error.message : "Could not change your password. Please try again." });
    }
  };

  return (
    <AppShell>
      <PageHeader title="My profile" sub="Keep your details up to date so the agency can reach you." />
      <div className="grid gap-4 md:grid-cols-2">
        <Box>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (form.phone.trim() && !isValidNepalMobile(form.phone)) {
                setProfileError(NEPAL_MOBILE_HINT);
                return;
              }
              void save({
                name: form.name.trim() || user.name,
                phone: form.phone.trim(),
                neighborhoodId: form.neighborhoodId,
                landmark: form.landmark,
              }).then(() => {
                setProfileError("");
                setSaved(true);
              }).catch((error: unknown) => {
                setProfileError(error instanceof Error ? error.message : "Could not save your profile. Please try again.");
              });
            }}
          >
            <h2 className="font-display text-xl">Your details</h2>
            <Field id="name" label="Full name">
              <Input id="name" value={form.name} onChange={(e) => set("name")(e.target.value)} required />
            </Field>
            <Field id="email" label="Email" hint="Your email is managed by Supabase Auth.">
              <Input id="email" type="email" value={form.email} readOnly />
            </Field>
            <Field id="phone" label="Phone number" hint={NEPAL_MOBILE_HINT}>
              <Input id="phone" type="tel" inputMode="tel" value={form.phone} onChange={(e) => set("phone")(e.target.value)} />
            </Field>
            <Field id="hood" label="Neighborhood" hint="Used for your living-cost estimates.">
              <Select value={form.neighborhoodId} onValueChange={set("neighborhoodId")}>
                <SelectTrigger id="hood" className="h-12"><SelectValue placeholder="Choose a neighborhood" /></SelectTrigger>
                <SelectContent>
                  {neighborhoods.map((n) => <SelectItem key={n.id} value={n.id}>{n.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field id="landmark" label="Specific area / landmark (optional)" hint="Extra detail for the agency only. Not used in any cost calculation.">
              <Input id="landmark" placeholder="e.g. Near Gwarko chowk" value={form.landmark} onChange={(e) => set("landmark")(e.target.value)} />
            </Field>
            <Button type="submit" size="lg" className="w-full">Save profile</Button>
            {saved && <p role="status" className="font-semibold text-success">Profile saved.</p>}
            {profileError && <p role="alert" className="font-semibold text-destructive">{profileError}</p>}
          </form>
        </Box>
        <Box>
          <form className="space-y-4" onSubmit={submitPw}>
            <h2 className="font-display text-xl">Change password</h2>
            <Field id="cur" label="Current password">
              <Input id="cur" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required />
            </Field>
            <Field id="new" label="New password">
              <Input id="new" type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} minLength={6} required />
            </Field>
            <Field id="conf" label="Confirm new password">
              <Input id="conf" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} minLength={6} required />
            </Field>
            <Button type="submit" size="lg" variant="outline" className="w-full">Change password</Button>
            {pwMsg && <p role="status" className={pwMsg.ok ? "font-semibold text-success" : "font-semibold text-destructive"}>{pwMsg.text}</p>}
          </form>
        </Box>
      </div>
    </AppShell>
  );
}
