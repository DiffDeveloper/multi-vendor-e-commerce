"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiGet, apiPatch } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { AdminVendorResponse } from "@/lib/store-types";

const vendorStatuses = ["PENDING_REVIEW", "ACTIVE", "REJECTED", "SUSPENDED"] as const;
const manualStatusOptions = ["PENDING_REVIEW", "ACTIVE", "SUSPENDED"] as const;
const rejectionReasons = [
  "INCOMPLETE_BUSINESS_INFORMATION",
  "POLICY_COMPLIANCE_MISMATCH",
  "INSUFFICIENT_STORE_DETAILS",
  "DUPLICATE_OR_EXISTING_APPLICATION",
  "OTHER",
] as const;

type ReviewInput = {
  primaryReason: (typeof rejectionReasons)[number];
  whatToFix: string;
  note: string;
};

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<AdminVendorResponse[]>([]);
  const [statusInputs, setStatusInputs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [busyVendorId, setBusyVendorId] = useState("");
  const [busyReviewVendorId, setBusyReviewVendorId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof vendorStatuses)[number] | "ALL">("ALL");
  const [reviewInputs, setReviewInputs] = useState<Record<string, ReviewInput>>({});

  useEffect(() => {
    let mounted = true;

    async function loadVendors() {
      try {
        setLoading(true);
        const response = await apiGet<AdminVendorResponse[]>("/api/admin/vendors", {
          auth: true,
        });

        if (!mounted) {
          return;
        }

        setVendors(response);
        setStatusInputs(
          Object.fromEntries(response.map((vendor) => [vendor.id, vendor.status]))
        );
        setReviewInputs(
          Object.fromEntries(
            response.map((vendor) => [
              vendor.id,
              {
                primaryReason: "INSUFFICIENT_STORE_DETAILS",
                whatToFix: "",
                note: "",
              },
            ])
          )
        );
        setError("");
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load vendors");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadVendors();

    return () => {
      mounted = false;
    };
  }, []);

  async function saveVendorStatus(vendorId: string) {
    const status = statusInputs[vendorId];
    if (!status || busyVendorId) {
      return;
    }

    try {
      setBusyVendorId(vendorId);
      const response = await apiPatch<{ id: string; status: string }, { status: string }>(
        `/api/admin/vendors/${vendorId}/status`,
        { status },
        { auth: true }
      );

      setVendors((previous) =>
        previous.map((vendor) =>
          vendor.id === vendorId ? { ...vendor, status: response.status } : vendor
        )
      );
      setStatusMessage(`Updated vendor ${vendorId.slice(0, 8)} to ${response.status}.`);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update vendor status");
    } finally {
      setBusyVendorId("");
    }
  }

  async function reviewVendor(vendorId: string, decision: "APPROVE" | "REJECT") {
    if (busyVendorId || busyReviewVendorId) {
      return;
    }

    const reviewInput = reviewInputs[vendorId] ?? {
      primaryReason: "INSUFFICIENT_STORE_DETAILS",
      whatToFix: "",
      note: "",
    };

    if (decision === "REJECT" && reviewInput.whatToFix.trim().length < 8) {
      setError("Reject requires a clear 'what to fix' message (min 8 characters).");
      return;
    }

    try {
      setBusyReviewVendorId(vendorId);
      const response = await apiPatch<
        {
          id: string;
          status: string;
          rejectionReason: string | null;
          reapplyAvailableAt: string | null;
        },
        {
          decision: "APPROVE" | "REJECT";
          primaryReason?: string;
          whatToFix?: string;
          note?: string;
        }
      >(
        `/api/admin/vendors/${vendorId}/review`,
        decision === "APPROVE"
          ? { decision }
          : {
              decision,
              primaryReason: reviewInput.primaryReason,
              whatToFix: reviewInput.whatToFix.trim(),
              note: reviewInput.note.trim() || undefined,
            },
        { auth: true }
      );

      setVendors((previous) =>
        previous.map((vendor) =>
          vendor.id === vendorId
            ? {
                ...vendor,
                status: response.status,
                rejectionReason: response.rejectionReason,
                reapplyAvailableAt: response.reapplyAvailableAt,
              }
            : vendor
        )
      );
      setStatusInputs((previous) => ({
        ...previous,
        [vendorId]: response.status,
      }));

      setStatusMessage(
        decision === "APPROVE"
          ? `Approved vendor ${vendorId.slice(0, 8)}.`
          : `Rejected vendor ${vendorId.slice(0, 8)} with feedback.`
      );
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to review vendor application");
    } finally {
      setBusyReviewVendorId("");
    }
  }

  const filteredVendors = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return vendors.filter((vendor) => {
      const statusMatch = statusFilter === "ALL" || vendor.status === statusFilter;
      if (!statusMatch) {
        return false;
      }

      if (!keyword) {
        return true;
      }

      return (
        vendor.name.toLowerCase().includes(keyword) ||
        vendor.slug.toLowerCase().includes(keyword) ||
        vendor.owner.email.toLowerCase().includes(keyword)
      );
    });
  }, [search, statusFilter, vendors]);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading vendors...</p>;
  }

  if (error && vendors.length === 0) {
    return <EmptyState title="Vendors unavailable" description={error} />;
  }

  return (
    <Card className="ops-surface">
      <CardHeader>
        <CardTitle>Vendor Management</CardTitle>
        <p className="text-sm text-muted-foreground">Review onboarding, approvals, and operating status.</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search vendor name, slug, owner email"
              className="pl-9"
            />
          </div>
          <select
            className="h-10 rounded-sm border border-input/75 bg-background/75 px-3 text-sm"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as (typeof vendorStatuses)[number] | "ALL")
            }
          >
            <option value="ALL">ALL</option>
            {vendorStatuses.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {statusMessage ? (
          <p className="rounded-md border border-emerald-300/50 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
            {statusMessage}
          </p>
        ) : null}

        {filteredVendors.length === 0 ? (
          <p className="text-sm text-muted-foreground">No vendors found.</p>
        ) : (
          <div className="rounded-lg border border-border/60 bg-background/55">
            <Table>
              <TableHeader className="bg-muted/25">
                <TableRow>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead>Orders</TableHead>
                  <TableHead>Timeline</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVendors.map((vendor) => (
                  <TableRow key={vendor.id} className="hover:bg-muted/35">
                    <TableCell>
                      <p className="font-medium">{vendor.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {vendor.slug} · {vendor.owner.email}
                      </p>
                      {vendor.rejectionReason ? (
                          <p className="mt-1 whitespace-pre-line text-xs text-amber-700">
                            {vendor.rejectionReason}
                          </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          vendor.status === "ACTIVE"
                            ? "success"
                            : vendor.status === "REJECTED"
                              ? "warning"
                              : "secondary"
                        }
                      >
                        {vendor.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{vendor.productCount}</TableCell>
                    <TableCell>{vendor.memberCount}</TableCell>
                    <TableCell>{vendor.orderGroupCount}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <p>Created {formatDateTime(vendor.createdAt)}</p>
                      {vendor.reapplyAvailableAt ? (
                        <p>Reapply {formatDateTime(vendor.reapplyAvailableAt)}</p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center justify-end gap-2">
                          <select
                            className="h-9 rounded-sm border border-input/75 bg-background/75 px-3 text-sm"
                            value={
                              statusInputs[vendor.id] ??
                              (vendor.status === "REJECTED" ? "PENDING_REVIEW" : vendor.status)
                            }
                            onChange={(event) =>
                              setStatusInputs((previous) => ({
                                ...previous,
                                [vendor.id]: event.target.value,
                              }))
                            }
                          >
                            {manualStatusOptions.map((statusOption) => (
                              <option key={statusOption} value={statusOption}>
                                {statusOption}
                              </option>
                            ))}
                          </select>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void saveVendorStatus(vendor.id)}
                            disabled={busyVendorId === vendor.id || !!busyReviewVendorId}
                          >
                            Save
                          </Button>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => void reviewVendor(vendor.id, "APPROVE")}
                            disabled={busyVendorId === vendor.id || busyReviewVendorId === vendor.id}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => void reviewVendor(vendor.id, "REJECT")}
                            disabled={busyVendorId === vendor.id || busyReviewVendorId === vendor.id}
                          >
                            Reject
                          </Button>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <select
                            className="h-8 rounded-sm border border-input/75 bg-background/75 px-2 text-xs"
                            value={
                              reviewInputs[vendor.id]?.primaryReason ??
                              "INSUFFICIENT_STORE_DETAILS"
                            }
                            onChange={(event) =>
                              setReviewInputs((previous) => ({
                                ...previous,
                                [vendor.id]: {
                                  ...(previous[vendor.id] ?? {
                                    primaryReason: "INSUFFICIENT_STORE_DETAILS",
                                    whatToFix: "",
                                    note: "",
                                  }),
                                  primaryReason: event.target.value as ReviewInput["primaryReason"],
                                },
                              }))
                            }
                          >
                            {rejectionReasons.map((reason) => (
                              <option key={reason} value={reason}>
                                {reason}
                              </option>
                            ))}
                          </select>
                          <Input
                            className="h-8 w-56 text-xs"
                            placeholder="What to fix (required for reject)"
                            value={reviewInputs[vendor.id]?.whatToFix ?? ""}
                            onChange={(event) =>
                              setReviewInputs((previous) => ({
                                ...previous,
                                [vendor.id]: {
                                  ...(previous[vendor.id] ?? {
                                    primaryReason: "INSUFFICIENT_STORE_DETAILS",
                                    whatToFix: "",
                                    note: "",
                                  }),
                                  whatToFix: event.target.value,
                                },
                              }))
                            }
                          />
                          <Input
                            className="h-8 w-56 text-xs"
                            placeholder="Optional note"
                            value={reviewInputs[vendor.id]?.note ?? ""}
                            onChange={(event) =>
                              setReviewInputs((previous) => ({
                                ...previous,
                                [vendor.id]: {
                                  ...(previous[vendor.id] ?? {
                                    primaryReason: "INSUFFICIENT_STORE_DETAILS",
                                    whatToFix: "",
                                    note: "",
                                  }),
                                  note: event.target.value,
                                },
                              }))
                            }
                          />
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
