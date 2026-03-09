"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ChartNoAxesColumn,
  ChevronLeft,
  Files,
  ShieldAlert,
  Store,
  UserCircle2,
  Webhook,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin/dashboard", label: "Dashboard", icon: ChartNoAxesColumn },
  { href: "/admin/vendors", label: "Vendors", icon: Building2 },
  { href: "/admin/products", label: "Products", icon: Store },
  { href: "/admin/moderation", label: "Moderation", icon: ShieldAlert },
  { href: "/admin/webhooks", label: "Webhooks", icon: Webhook },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: Files },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="ops-surface w-full rounded-[1.6rem] p-4 lg:sticky lg:top-24 lg:h-fit lg:w-72">
      <div className="mb-4 border-b border-foreground/12 pb-4">
        <p className="editorial-kicker">Administration</p>
        <p className="mt-2 font-display text-4xl leading-[0.92] tracking-tight">
          Diff Ops
        </p>
      </div>

      <nav className="space-y-2">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="block">
            <span
              className={cn(
                "flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-medium transition-all",
                pathname === link.href || pathname.startsWith(`${link.href}/`)
                  ? "border-foreground/30 bg-foreground text-background"
                  : "border-transparent text-muted-foreground hover:border-foreground/20 hover:bg-foreground/10 hover:text-foreground",
              )}
            >
              <link.icon className="h-4 w-4" />
              {link.label}
            </span>
          </Link>
        ))}
      </nav>

      <div className="my-4 h-px bg-border/70" />
      <nav className="space-y-2">
        <Link href="/" className="block">
          <span className="flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:bg-foreground/10 hover:text-foreground">
            <ChevronLeft className="h-4 w-4" />
            Back to Storefront
          </span>
        </Link>
        <Link href="/admin/account" className="block">
          <span className="flex items-center gap-2 rounded-2xl border border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition-all hover:border-foreground/20 hover:bg-foreground/10 hover:text-foreground">
            <UserCircle2 className="h-4 w-4" />
            Account
          </span>
        </Link>
      </nav>
    </aside>
  );
}
