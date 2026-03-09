"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, Store } from "lucide-react";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/auth/protected-route";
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
import { apiGet, apiPost } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { VendorApplicationResponse } from "@/lib/store-types";

type ApplicationStatus = "PENDING_REVIEW" | "REJECTED" | "ACTIVE" | "SUSPENDED";

type ApplyVendorPayload = {
  storeName: string;
  storeSlug: string;
  policyAccepted: boolean;
};

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatCooldown(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }

  return `${minutes}m ${seconds}s`;
}

export default function SellApplyPage() {
  const [application, setApplication] = useState<VendorApplicationResponse | null>(null);
  const [storeName, setStoreName] = useState("");
  const [storeSlug, setStoreSlug] = useState("");
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    let mounted = true;

    async function loadApplication() {
      try {
        setLoading(true);
        const response = await apiGet<VendorApplicationResponse | null>(
          "/api/vendors/application/me",
          { auth: true },
        );

        if (!mounted) {
          return;
        }

        const currentApplication = response ?? null;
        setApplication(currentApplication);
        if (currentApplication) {
          setStoreName(currentApplication.name);
          setStoreSlug(currentApplication.slug);
          setPolicyAccepted(true);
        }
        setError("");
      } catch (err) {
        if (mounted) {
          const message =
            err instanceof Error ? err.message : "Unable to load application";
          setError(message);
          toast.error(message);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadApplication();

    return () => {
      mounted = false;
    };
  }, []);

  const parsedReapplyAtMs = useMemo(() => {
    if (!application?.reapplyAvailableAt) {
      return null;
    }

    const parsed = Date.parse(application.reapplyAvailableAt);
    return Number.isFinite(parsed) ? parsed : null;
  }, [application?.reapplyAvailableAt]);

  const isRejected = application?.status === "REJECTED";
  const cooldownRemainingMs =
    isRejected && parsedReapplyAtMs ? Math.max(0, parsedReapplyAtMs - nowMs) : 0;
  const canReapply = isRejected && cooldownRemainingMs <= 0;
  const showApplyForm = !application || canReapply;

  useEffect(() => {
    if (!isRejected || cooldownRemainingMs <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [cooldownRemainingMs, isRejected]);

  async function submitApplication(mode: "apply" | "reapply") {
    if (submitting) {
      return;
    }

    const trimmedName = storeName.trim();
    const normalizedSlug = normalizeSlug(storeSlug);

    if (trimmedName.length < 2) {
      const message = "Store name must be at least 2 characters.";
      setError(message);
      toast.error(message);
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
      const message =
        "Store slug must use lowercase letters, numbers, and single hyphens between words.";
      setError(message);
      toast.error(message);
      return;
    }

    if (!policyAccepted) {
      const message = "You must accept seller policy and standards to continue.";
      setError(message);
      toast.error(message);
      return;
    }

    try {
      setSubmitting(true);
      const payload: ApplyVendorPayload = {
        storeName: trimmedName,
        storeSlug: normalizedSlug,
        policyAccepted,
      };

      const response = await apiPost<VendorApplicationResponse, ApplyVendorPayload>(
        mode === "apply" ? "/api/vendors/apply" : "/api/vendors/reapply",
        payload,
        { auth: true },
      );

      setApplication(response);
      setStoreName(response.name);
      setStoreSlug(response.slug);
      setPolicyAccepted(true);
      setError("");
      const message =
        mode === "apply"
          ? "Application submitted. Your store is now pending review."
          : "Reapplication submitted. Your store is now pending review.";
      setStatusMessage(message);
      toast.success(message);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to submit application";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  const status = (application?.status ?? "") as ApplicationStatus;

  return (
    <ProtectedRoute unauthenticatedRedirectTo="/account">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <Card className="glass-panel overflow-hidden">
          <CardContent className="space-y-4 p-6 md:p-8">
            <Badge>Diff Vendor Application</Badge>
            <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Apply to sell on Diff.
            </h1>
            <p className="text-sm text-muted-foreground md:text-base">
              Vendor access is activated only after admin approval. Typically reviewed within 24-48
              hours (up to 3 business days during high volume).
            </p>
          </CardContent>
        </Card>

        {loading ? <p className="text-sm text-muted-foreground">Loading application...</p> : null}

        {!loading && error ? (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {!loading && statusMessage ? (
          <p className="rounded-lg border border-emerald-300/50 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
            {statusMessage}
          </p>
        ) : null}

        {!loading && status === "PENDING_REVIEW" ? (
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock3 className="h-5 w-5" />
                Application Under Review
              </CardTitle>
              <CardDescription>
                Store: {application?.name} ({application?.slug})
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                Your application is in review. We will notify you once the decision is finalized.
              </p>
              <div className="rounded-lg border border-border/70 bg-background/45 p-3 text-xs">
                Submitted {application ? formatDateTime(application.updatedAt) : "-"}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {!loading && status === "ACTIVE" ? (
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="h-5 w-5" />
                Vendor Access Active
              </CardTitle>
              <CardDescription>Your seller account is approved and ready.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>
                Continue in Diff Vendor Console to manage products, inventory, and order flow.
              </p>
              <Button asChild>
                <Link href="/vendor/dashboard" className="inline-flex items-center gap-2">
                  Open Vendor Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {!loading && status === "SUSPENDED" ? (
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>Vendor Account Suspended</CardTitle>
              <CardDescription>
                Your vendor profile is currently suspended and cannot access vendor operations.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Please contact support or an administrator for next steps.
            </CardContent>
          </Card>
        ) : null}

        {!loading && isRejected ? (
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>Application Rejected</CardTitle>
              <CardDescription>
                Review feedback and reapply when cooldown ends.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              {application?.rejectionReason ? (
                <div className="rounded-lg border border-amber-400/50 bg-amber-500/10 p-3 text-amber-800 dark:text-amber-300">
                  <p className="whitespace-pre-line text-xs leading-6">{application.rejectionReason}</p>
                </div>
              ) : null}

              {parsedReapplyAtMs && cooldownRemainingMs > 0 ? (
                <div className="rounded-lg border border-border/70 bg-background/45 p-3 text-xs">
                  <p className="font-medium text-foreground">
                    Reapply opens in {formatCooldown(cooldownRemainingMs)}
                  </p>
                  <p>Available on {formatDateTime(new Date(parsedReapplyAtMs).toISOString())}</p>
                </div>
              ) : (
                <div className="rounded-lg border border-emerald-300/50 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  Cooldown completed. You can submit your reapplication now.
                </div>
              )}
            </CardContent>
          </Card>
        ) : null}

        {!loading && showApplyForm ? (
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>
                {!application ? "Submit Vendor Application" : "Submit Reapplication"}
              </CardTitle>
              <CardDescription>
                Use a clear store identity and confirm policy compliance before submitting.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="storeName">Store Name</Label>
                <Input
                  id="storeName"
                  value={storeName}
                  onChange={(event) => setStoreName(event.target.value)}
                  placeholder="Example: Northline Outfitters"
                  disabled={submitting}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="storeSlug">Store Slug</Label>
                <Input
                  id="storeSlug"
                  value={storeSlug}
                  onChange={(event) => setStoreSlug(event.target.value)}
                  onBlur={(event) => setStoreSlug(normalizeSlug(event.target.value))}
                  placeholder="northline-outfitters"
                  disabled={submitting}
                />
                <p className="text-xs text-muted-foreground">
                  Lowercase letters, numbers, and hyphens only.
                </p>
              </div>

              <label className="flex items-start gap-2 rounded-lg border border-border/70 bg-background/45 p-3 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-input"
                  checked={policyAccepted}
                  onChange={(event) => setPolicyAccepted(event.target.checked)}
                  disabled={submitting}
                />
                <span>
                  I confirm this store follows marketplace policies, product standards, and
                  compliance requirements.
                </span>
              </label>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => void submitApplication(application ? "reapply" : "apply")}
                  disabled={submitting}
                >
                  {submitting
                    ? "Submitting..."
                    : application
                      ? "Submit Reapplication"
                      : "Submit Application"}
                </Button>
                <Button asChild type="button" variant="outline">
                  <Link href="/sell">Back to Seller Info</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </ProtectedRoute>
  );
}
