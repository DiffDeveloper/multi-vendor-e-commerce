"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Save, UserRound } from "lucide-react";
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
import { CustomerAddressSection } from "@/features/address/customer-address-section";
import { useSession } from "@/features/auth/use-session";
import { apiPatch, apiPost, clearAccessToken } from "@/lib/api-client";
import { AuthMeResponse } from "@/lib/store-types";

type ProfileSettingsContentProps = {
  dashboardHref?: string;
  dashboardLabel?: string;
};

export function ProfileSettingsContent({
  dashboardHref,
  dashboardLabel,
}: ProfileSettingsContentProps) {
  const router = useRouter();
  const { user, loading, setUser } = useSession();
  const [profileName, setProfileName] = useState("");
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
    }
  }, [user]);

  const roleBadges = useMemo(() => {
    if (!user) {
      return [] as string[];
    }

    return user.roles;
  }, [user]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!user || saving) {
      return;
    }

    const trimmedName = profileName.trim();
    if (trimmedName.length < 2) {
      const message = "Name must be at least 2 characters.";
      setStatus(message);
      toast.error(message);
      return;
    }

    try {
      setSaving(true);
      const response = await apiPatch<AuthMeResponse, { name: string }>(
        "/api/auth/me",
        { name: trimmedName },
        { auth: true },
      );
      setUser(response);
      setStatus("Profile updated.");
      toast.success("Profile updated.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to update profile";
      setStatus(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    try {
      setLoggingOut(true);
      await apiPost<{ success: boolean }>("/api/auth/logout");
    } finally {
      clearAccessToken();
      setUser(null);
      setStatus("Logged out.");
      toast.success("Logged out.");
      setLoggingOut(false);
      router.replace("/account");
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading profile...</p>;
  }

  if (!user) {
    return (
      <Card className="glass-panel">
        <CardHeader>
          <CardTitle>Authentication Required</CardTitle>
          <CardDescription>
            Please sign in to manage your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/account">Go To Account</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="glass-panel">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="h-5 w-5" />
            Profile Settings
          </CardTitle>
          <CardDescription>
            Update your display name now. Email and password updates can follow
            next.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {roleBadges.map((role) => (
              <Badge key={role} variant="secondary">
                {role}
              </Badge>
            ))}
          </div>

          <form className="grid gap-4" onSubmit={handleSave}>
            <div className="grid gap-2">
              <Label htmlFor="profileName">Name</Label>
              <Input
                id="profileName"
                value={profileName}
                onChange={(event) => setProfileName(event.target.value)}
                disabled={saving}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="profileEmail">Email</Label>
              <Input id="profileEmail" value={user.email} readOnly disabled />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Profile"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                className="inline-flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Logging out..." : "Logout"}
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap gap-2 border-t border-border/70 pt-3">
            <Button asChild size="sm" variant="outline">
              <Link href="/">Back to Storefront</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/orders">My Orders</Link>
            </Button>
            {dashboardHref ? (
              <Button asChild size="sm" variant="outline">
                <Link
                  href={dashboardHref}
                  className="inline-flex items-center gap-1.5"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {dashboardLabel ?? "Back to Dashboard"}
                </Link>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <CustomerAddressSection
        title="Saved Addresses"
        description="Save up to 3 shipping addresses and set one default."
      />

      {status ? (
        <p className="rounded-lg border border-border/70 bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          {status}
        </p>
      ) : null}
    </div>
  );
}
