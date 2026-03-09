"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Sparkles, Truck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProfileSettingsContent } from "@/features/auth/profile-settings-content";
import { useSession } from "@/features/auth/use-session";
import { apiPost, setAccessToken } from "@/lib/api-client";

type AuthResponse = {
  accessToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    roles: string[];
  };
};

const demoProfiles = [
  { label: "Customer", email: "customer@demo.local", name: "Demo Customer" },
  { label: "Vendor", email: "vendor@demo.local", name: "Demo Vendor" },
  { label: "Admin", email: "admin@demo.local", name: "Demo Admin" },
] as const;

export default function AccountPage() {
  const router = useRouter();
  const { user, loading: sessionLoading, setUser } = useSession();

  const [email, setEmail] = useState("customer@demo.local");
  const [name, setName] = useState("Demo Customer");
  const [password, setPassword] = useState("Password123!");
  const [status, setStatus] = useState("Use a demo profile to login quickly.");
  const [busy, setBusy] = useState(false);

  async function handleRegister(event: FormEvent) {
    event.preventDefault();
    if (busy) {
      return;
    }

    try {
      setBusy(true);
      const response = await apiPost<AuthResponse, { email: string; name: string; password: string }>(
        "/api/auth/register",
        { email, name, password },
      );
      setAccessToken(response.accessToken);
      setUser(response.user);
      toast.success("Successfully Logged-In");
      router.replace("/");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Register failed";
      setStatus(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin() {
    if (busy) {
      return;
    }

    try {
      setBusy(true);
      const response = await apiPost<AuthResponse, { email: string; password: string }>(
        "/api/auth/login",
        { email, password },
      );
      setAccessToken(response.accessToken);
      setUser(response.user);
      toast.success("Successfully Logged-In");
      router.replace("/");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed";
      setStatus(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  function applyDemoProfile(profile: (typeof demoProfiles)[number]) {
    setEmail(profile.email);
    setName(profile.name);
    setPassword("Password123!");
    setStatus(`Loaded ${profile.label.toLowerCase()} demo profile.`);
  }

  if (sessionLoading) {
    return <p className="text-sm text-muted-foreground">Loading account...</p>;
  }

  if (user) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-6 py-2">
        <ProfileSettingsContent />
      </div>
    );
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-13rem)] items-center gap-6 py-4 lg:grid-cols-[1.05fr_0.95fr]">
      <Card className="glass-panel order-2 overflow-hidden lg:order-1">
        <CardContent className="space-y-6 p-6 md:p-8">
          <div className="space-y-3">
            <Badge>Welcome Back</Badge>
            <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
              Shop confidently across trusted vendors.
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground md:text-base">
              One account for seamless checkout, order tracking, and curated products.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-lg border border-border/70 bg-background/45 p-3">
              <ShieldCheck className="mt-0.5 h-4 w-4" />
              <div>
                <p className="text-sm font-medium">Secure Checkout</p>
                <p className="text-xs text-muted-foreground">
                  Stripe-backed payments with resilient webhook handling.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-border/70 bg-background/45 p-3">
              <Truck className="mt-0.5 h-4 w-4" />
              <div>
                <p className="text-sm font-medium">Fast Fulfillment</p>
                <p className="text-xs text-muted-foreground">
                  Multi-vendor orders grouped cleanly for quicker delivery flow.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-border/70 bg-background/45 p-3">
              <Sparkles className="mt-0.5 h-4 w-4" />
              <div>
                <p className="text-sm font-medium">Curated Experience</p>
                <p className="text-xs text-muted-foreground">
                  Premium monochrome storefront built for focused product discovery.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border/70 bg-background/45 p-4">
            <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Demo profiles</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {demoProfiles.map((profile) => (
                <Button
                  key={profile.label}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => applyDemoProfile(profile)}
                  disabled={busy}
                >
                  {profile.label}
                </Button>
              ))}
            </div>
            <div className="mt-3 border-t border-border/70 pt-3">
              <Button asChild variant="ghost" size="sm">
                <Link href="/sell">Want to sell on Diff? Apply as vendor</Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-panel order-1 w-full max-w-xl justify-self-center lg:order-2 lg:w-[28rem]">
        <CardHeader>
          <CardTitle>Account Access</CardTitle>
          <CardDescription>
            Sign in to continue shopping, checkout, and track orders.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form className="grid gap-4" onSubmit={handleRegister}>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void handleLogin()} disabled={busy}>
                Login
              </Button>
              <Button type="submit" variant="outline" disabled={busy}>
                Register
              </Button>
            </div>
          </form>

          <div className="rounded-lg border border-border/70 bg-muted/40 p-3 text-sm text-muted-foreground">
            {status}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
