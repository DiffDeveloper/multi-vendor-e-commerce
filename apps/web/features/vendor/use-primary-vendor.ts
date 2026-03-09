"use client";

import { useEffect, useMemo, useState } from "react";
import { apiGet } from "@/lib/api-client";

export type ManagedVendor = {
  id: string;
  name: string;
  slug: string;
  status: string;
  createdAt: string;
};

export function usePrimaryVendor() {
  const [vendors, setVendors] = useState<ManagedVendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadVendors() {
      try {
        setLoading(true);
        const response = await apiGet<ManagedVendor[]>("/api/vendors/me", {
          auth: true,
        });
        if (mounted) {
          setVendors(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : "Unable to load vendor access",
          );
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

  const primaryVendor = useMemo(() => vendors[0] ?? null, [vendors]);

  return {
    vendors,
    primaryVendor,
    loading,
    error,
  };
}
