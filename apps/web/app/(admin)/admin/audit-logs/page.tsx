"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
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
import { AdminAuditLogResponse } from "@/lib/store-types";

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AdminAuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadAuditLogs() {
      try {
        setLoading(true);
        const response = await apiGet<AdminAuditLogResponse[]>("/api/admin/audit-logs", {
          auth: true,
        });

        if (mounted) {
          setLogs(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load audit logs");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadAuditLogs();

    return () => {
      mounted = false;
    };
  }, []);

  const filteredLogs = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) {
      return logs;
    }

    return logs.filter((log) => {
      return (
        log.action.toLowerCase().includes(keyword) ||
        log.entityType.toLowerCase().includes(keyword) ||
        log.entityId.toLowerCase().includes(keyword) ||
        (log.actor?.email.toLowerCase().includes(keyword) ?? false)
      );
    });
  }, [logs, search]);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading audit logs...</p>;
  }

  if (error && logs.length === 0) {
    return <EmptyState title="Audit logs unavailable" description={error} />;
  }

  return (
    <Card className="ops-surface">
      <CardHeader>
        <CardTitle>Audit Logs</CardTitle>
        <p className="text-sm text-muted-foreground">Trace administrative actions and compliance events.</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search action, entity, actor"
            className="pl-9"
          />
        </div>

        {error ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {filteredLogs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No audit logs yet.</p>
        ) : (
          <div className="rounded-lg border border-border/60 bg-background/55">
            <Table>
              <TableHeader className="bg-muted/25">
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Entity ID</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id} className="hover:bg-muted/35">
                    <TableCell className="font-medium">{log.action}</TableCell>
                    <TableCell>{log.entityType}</TableCell>
                    <TableCell className="font-mono text-xs">{log.entityId}</TableCell>
                    <TableCell>{log.actor?.email ?? "System"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(log.createdAt)}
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
