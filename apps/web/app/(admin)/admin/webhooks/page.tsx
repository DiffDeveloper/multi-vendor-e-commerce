"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { Badge } from "@/components/ui/badge";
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
import { apiGet } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { AdminWebhookResponse } from "@/lib/store-types";

const statusFilters = ["ALL", "RECEIVED", "PROCESSED", "FAILED"] as const;

export default function AdminWebhooksPage() {
  const [events, setEvents] = useState<AdminWebhookResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilters)[number]>("ALL");

  useEffect(() => {
    let mounted = true;

    async function loadWebhookEvents() {
      try {
        setLoading(true);
        const response = await apiGet<AdminWebhookResponse[]>("/api/admin/webhooks", {
          auth: true,
        });

        if (mounted) {
          setEvents(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load webhook events");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadWebhookEvents();

    return () => {
      mounted = false;
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return events.filter((event) => {
      const statusMatch = statusFilter === "ALL" || event.processingStatus === statusFilter;
      if (!statusMatch) {
        return false;
      }

      if (!keyword) {
        return true;
      }

      return (
        event.type.toLowerCase().includes(keyword) ||
        event.stripeEventId.toLowerCase().includes(keyword) ||
        event.processingStatus.toLowerCase().includes(keyword)
      );
    });
  }, [events, search, statusFilter]);

  const failedCount = events.filter((event) => event.processingStatus === "FAILED").length;
  const processedCount = events.filter((event) => event.processingStatus === "PROCESSED").length;

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading webhook events...</p>;
  }

  if (error && events.length === 0) {
    return <EmptyState title="Webhook events unavailable" description={error} />;
  }

  return (
    <Card className="ops-surface">
      <CardHeader>
        <CardTitle>Webhook Health</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-md border border-border/70 bg-background/45 p-3">
            <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Total events</p>
            <p className="mt-1 text-2xl font-semibold leading-none">{events.length}</p>
          </div>
          <div className="rounded-md border border-border/70 bg-background/45 p-3">
            <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Processed</p>
            <p className="mt-1 text-2xl font-semibold leading-none text-emerald-600 dark:text-emerald-300">
              {processedCount}
            </p>
          </div>
          <div className="rounded-md border border-border/70 bg-background/45 p-3">
            <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Failed</p>
            <p className="mt-1 text-2xl font-semibold leading-none text-rose-600 dark:text-rose-300">
              {failedCount}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search event id, type, status"
              className="pl-9"
            />
          </div>
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as (typeof statusFilters)[number])
            }
          >
            {statusFilters.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {filteredEvents.length === 0 ? (
          <p className="text-sm text-muted-foreground">No webhook events received yet.</p>
        ) : (
          <div className="rounded-lg border border-border/70">
            <Table>
              <TableHeader className="bg-muted/25">
                <TableRow>
                  <TableHead>Stripe Event</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Signature</TableHead>
                  <TableHead>Received</TableHead>
                  <TableHead>Error</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEvents.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="font-mono text-xs">{event.stripeEventId}</TableCell>
                    <TableCell>{event.type}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          event.processingStatus === "FAILED"
                            ? "danger"
                            : event.processingStatus === "PROCESSED"
                              ? "success"
                              : "secondary"
                        }
                      >
                        {event.processingStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={event.signatureVerified ? "success" : "danger"}>
                        {event.signatureVerified ? "Verified" : "Invalid"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(event.receivedAt)}
                    </TableCell>
                    <TableCell className="max-w-[260px] text-xs text-muted-foreground">
                      {event.processingError ?? "-"}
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
