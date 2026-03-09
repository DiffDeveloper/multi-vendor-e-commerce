"use client";

import Link from "next/link";
import { LayoutDashboard, Sparkles } from "lucide-react";
import { useSession } from "@/features/auth/use-session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function HomeSessionWelcome() {
  const { user, loading } = useSession();

  if (loading || !user) {
    return null;
  }

  const isAdmin = user.roles.includes("ADMIN");
  const isVendor = user.roles.includes("VENDOR") && !isAdmin;

  return (
    <section className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-[1.6rem] px-5 py-4 md:px-7">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Signed In</Badge>
          <Badge variant="secondary" className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            {user.name}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground md:text-base">
          Welcome back. Continue your edit or jump to your workspace.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link href="/catalog">Continue Shopping</Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href="/orders">Orders</Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href="/account">Profile</Link>
        </Button>
        {isVendor ? (
          <Button asChild size="sm" variant="outline">
            <Link
              href="/vendor/dashboard"
              className="inline-flex items-center gap-1.5"
            >
              <LayoutDashboard className="h-4 w-4" />
              Vendor
            </Link>
          </Button>
        ) : null}
        {isAdmin ? (
          <Button asChild size="sm" variant="outline">
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-1.5"
            >
              <LayoutDashboard className="h-4 w-4" />
              Admin
            </Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}
