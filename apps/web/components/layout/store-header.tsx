"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  Settings,
  ShoppingBag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiPost, clearAccessToken } from "@/lib/api-client";
import { useSession } from "@/features/auth/use-session";

const navLinks = [
  { href: "/", label: "Home", match: ["/"] },
  { href: "/catalog", label: "Catalog", match: ["/catalog", "/product"] },
  { href: "/orders", label: "Orders", match: ["/orders"] },
  { href: "/sell", label: "Sell", match: ["/sell"] },
];

const utilityLinks = [
  { href: "/cart", label: "Cart" },
  { href: "/account", label: "Account" },
  { href: "/catalog", label: "Collections" },
];

export function StoreHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isAdmin = !!user?.roles.includes("ADMIN");
  const isVendor = !!user?.roles.includes("VENDOR") && !isAdmin;
  const profileSettingsHref = pathname.startsWith("/vendor/")
    ? "/vendor/account"
    : pathname.startsWith("/admin/")
      ? "/admin/account"
      : "/account";

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!menuRef.current) {
        return;
      }

      if (!menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    try {
      setLoggingOut(true);
      await apiPost<{ success: boolean }>("/api/auth/logout");
    } finally {
      clearAccessToken();
      setMenuOpen(false);
      setLoggingOut(false);
      router.push("/account");
      router.refresh();
    }
  }

  const initials =
    user?.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U";

  return (
    <header className="sticky top-0 z-50 border-b border-foreground/15 bg-background/72 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="hidden md:inline-flex">
              Bangkok Studio 2026
            </Badge>
            <span className="editorial-kicker hidden md:inline">
              Curated Multi Vendor Commerce
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="hidden md:inline-flex"
            >
              <Link
                href="/catalog"
                className="inline-flex items-center gap-1.5"
              >
                <Compass className="h-4 w-4" />
                Explore
              </Link>
            </Button>
            {loading ? (
              <Badge variant="outline">Session</Badge>
            ) : user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((previous) => !previous)}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-foreground/20 bg-background/74 px-3 text-sm transition hover:border-foreground/38"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background">
                    {initials}
                  </span>
                  <span className="hidden max-w-24 truncate text-xs font-medium sm:inline">
                    {user.name}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>

                {menuOpen ? (
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-foreground/12 bg-background/95 p-2 shadow-2xl">
                    <div className="px-2 py-1.5">
                      <p className="truncate text-sm font-medium">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                    <div className="my-1 h-px bg-border/70" />

                    <Link
                      href={profileSettingsHref}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-muted/62"
                    >
                      <Settings className="h-4 w-4" />
                      Profile Settings
                    </Link>
                    <Link
                      href="/orders"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-muted/62"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Orders
                    </Link>

                    {isVendor ? (
                      <Link
                        href="/vendor/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-muted/62"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Vendor Dashboard
                      </Link>
                    ) : null}

                    {isAdmin ? (
                      <Link
                        href="/admin/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-muted/62"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Admin Dashboard
                      </Link>
                    ) : null}

                    <div className="my-1 h-px bg-border/70" />
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      disabled={loggingOut}
                      className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm text-rose-700 transition-colors hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" />
                      {loggingOut ? "Logging out..." : "Logout"}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <Button asChild size="sm" variant="outline">
                <Link href="/account">Sign In</Link>
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-4 border border-foreground/12 bg-card/55 p-4 md:grid-cols-[auto_1fr_auto] md:items-end md:rounded-[1.6rem]">
          <Link
            href="/"
            className="store-title-shadow font-display text-4xl leading-none tracking-[0.24em] sm:text-5xl"
          >
            DIFF
          </Link>

          <nav className="flex flex-wrap items-center gap-1.5 text-xs uppercase tracking-[0.14em] md:justify-center">
            {navLinks.map((link) => {
              const active = link.match.some(
                (pattern) =>
                  pathname === pattern || pathname.startsWith(`${pattern}/`),
              );

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-full border px-3 py-2 transition-all",
                    active
                      ? "border-foreground/35 bg-foreground text-background"
                      : "border-foreground/14 text-muted-foreground hover:border-foreground/35 hover:text-foreground",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <nav className="flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-[0.16em]">
            {utilityLinks.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-full px-3 py-1.5 transition",
                    active
                      ? "bg-foreground/10 text-foreground"
                      : "text-muted-foreground hover:bg-foreground/8 hover:text-foreground",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
