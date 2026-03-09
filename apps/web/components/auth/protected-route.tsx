"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/features/auth/use-session";

type ProtectedRouteProps = {
  children: React.ReactNode;
  requiredRoles?: string[];
  unauthenticatedRedirectTo?: string;
  forbiddenRedirectTo?: string;
};

export function ProtectedRoute({
  children,
  requiredRoles,
  unauthenticatedRedirectTo,
  forbiddenRedirectTo,
}: ProtectedRouteProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useSession();

  const nextPath = useMemo(() => {
    if (!pathname) {
      return "";
    }

    return encodeURIComponent(pathname);
  }, [pathname]);

  const roleList = requiredRoles ?? [];
  const userRoles = user?.roles ?? [];
  const isAuthorized =
    !!user &&
    (roleList.length === 0 ||
      roleList.some((role) => userRoles.includes(role)));

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user && unauthenticatedRedirectTo) {
      const target = nextPath
        ? `${unauthenticatedRedirectTo}?next=${nextPath}`
        : unauthenticatedRedirectTo;
      router.replace(target);
    }

    if (user && !isAuthorized && forbiddenRedirectTo) {
      router.replace(forbiddenRedirectTo);
    }
  }, [
    forbiddenRedirectTo,
    isAuthorized,
    loading,
    nextPath,
    router,
    unauthenticatedRedirectTo,
    user,
  ]);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Checking access...</p>;
  }

  if (isAuthorized) {
    return <>{children}</>;
  }

  if (!user) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Authentication Required</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>Please sign in to continue.</p>
          <div className="flex gap-2">
            <Button asChild>
              <Link href={nextPath ? `/account?next=${nextPath}` : "/account"}>
                Go To Account
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/catalog">Back To Catalog</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Access Restricted</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        <p>
          You do not have permission to view this page. Your current roles:{" "}
          {userRoles.join(", ") || "none"}.
        </p>
        <Button asChild>
          <Link href="/">Go To Storefront</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
