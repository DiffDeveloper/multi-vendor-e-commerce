"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { UserAddressResponse } from "@/lib/store-types";

type AddressPayload = {
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  district?: string;
  city: string;
  province?: string;
  postalCode: string;
  countryCode: string;
  formattedAddress: string;
  setAsDefault?: boolean;
};

type AddressEditorProps = {
  initial?: UserAddressResponse | null;
  submitting: boolean;
  canSetDefault: boolean;
  onSubmit: (payload: AddressPayload) => Promise<void>;
  onCancel: () => void;
};

function AddressEditor({
  initial,
  submitting,
  canSetDefault,
  onSubmit,
  onCancel,
}: AddressEditorProps) {
  const [label, setLabel] = useState(initial?.label ?? "Home");
  const [recipientName, setRecipientName] = useState(
    initial?.recipientName ?? "",
  );
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [line1, setLine1] = useState(initial?.line1 ?? "");
  const [line2, setLine2] = useState(initial?.line2 ?? "");
  const [district, setDistrict] = useState(initial?.district ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [province, setProvince] = useState(initial?.province ?? "");
  const [postalCode, setPostalCode] = useState(initial?.postalCode ?? "");
  const [countryCode, setCountryCode] = useState(initial?.countryCode ?? "TH");
  const [setAsDefault, setSetAsDefault] = useState(initial?.isDefault ?? false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const derivedFormattedAddress = [
      line1.trim(),
      line2.trim(),
      district.trim(),
      city.trim(),
      province.trim(),
      postalCode.trim(),
      countryCode.trim().toUpperCase() || "TH",
    ]
      .filter(Boolean)
      .join(", ");

    const payload: AddressPayload = {
      label: label.trim(),
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      line1: line1.trim(),
      line2: line2.trim() || undefined,
      district: district.trim() || undefined,
      city: city.trim(),
      province: province.trim() || undefined,
      postalCode: postalCode.trim(),
      countryCode: countryCode.trim().toUpperCase() || "TH",
      formattedAddress: derivedFormattedAddress || line1.trim(),
      setAsDefault: canSetDefault ? setAsDefault : undefined,
    };

    await onSubmit(payload);
  }

  return (
    <form
      className="space-y-4 rounded-lg border border-border/70 bg-background/45 p-4"
      onSubmit={handleSubmit}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="address-label">Label</Label>
          <Input
            id="address-label"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="address-recipient">Recipient Name</Label>
          <Input
            id="address-recipient"
            value={recipientName}
            onChange={(event) => setRecipientName(event.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="address-phone">Phone</Label>
          <Input
            id="address-phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="address-postal">Postal Code</Label>
          <Input
            id="address-postal"
            value={postalCode}
            onChange={(event) => setPostalCode(event.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="address-line1">Address Line 1</Label>
          <Input
            id="address-line1"
            value={line1}
            onChange={(event) => setLine1(event.target.value)}
          />
        </div>
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="address-line2">Address Line 2 (optional)</Label>
          <Input
            id="address-line2"
            value={line2}
            onChange={(event) => setLine2(event.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="address-district">District</Label>
          <Input
            id="address-district"
            value={district}
            onChange={(event) => setDistrict(event.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="address-city">City</Label>
          <Input
            id="address-city"
            value={city}
            onChange={(event) => setCity(event.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="address-province">Province</Label>
          <Input
            id="address-province"
            value={province}
            onChange={(event) => setProvince(event.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="address-country">Country Code</Label>
          <Input
            id="address-country"
            value={countryCode}
            onChange={(event) => setCountryCode(event.target.value)}
          />
        </div>
      </div>

      {canSetDefault ? (
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={setAsDefault}
            onChange={(event) => setSetAsDefault(event.target.checked)}
          />
          Set as default address
        </label>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : initial ? "Save Address" : "Add Address"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

type CustomerAddressSectionProps = {
  title: string;
  description: string;
  selectable?: boolean;
  selectedAddressId?: string;
  onSelectedAddressChange?: (addressId: string | null) => void;
};

export function CustomerAddressSection({
  title,
  description,
  selectable = false,
  selectedAddressId,
  onSelectedAddressChange,
}: CustomerAddressSectionProps) {
  const [addresses, setAddresses] = useState<UserAddressResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingAddress, setEditingAddress] =
    useState<UserAddressResponse | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const hasCapacity = addresses.length < 3;

  async function loadAddresses() {
    try {
      setLoading(true);
      const response = await apiGet<UserAddressResponse[]>(
        "/api/auth/me/addresses",
        {
          auth: true,
        },
      );
      setAddresses(response);
      setError("");

      if (onSelectedAddressChange) {
        const defaultAddress = response.find((address) => address.isDefault);
        if (selectedAddressId) {
          const stillExists = response.some(
            (address) => address.id === selectedAddressId,
          );
          if (!stillExists) {
            onSelectedAddressChange(
              defaultAddress?.id ?? response[0]?.id ?? null,
            );
          }
        } else {
          onSelectedAddressChange(
            defaultAddress?.id ?? response[0]?.id ?? null,
          );
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load addresses";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAddresses();
  }, []);

  const emptyMessage = useMemo(() => {
    if (selectable) {
      return "No saved addresses yet. Add one to continue checkout.";
    }

    return "No saved addresses yet. Add your first address.";
  }, [selectable]);

  async function handleCreate(payload: AddressPayload) {
    try {
      setSubmitting(true);
      const created = await apiPost<UserAddressResponse, AddressPayload>(
        "/api/auth/me/addresses",
        payload,
        { auth: true },
      );

      toast.success("Address added.");
      setShowCreate(false);
      setEditingAddress(null);
      await loadAddresses();

      if (onSelectedAddressChange) {
        onSelectedAddressChange(created.id);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to add address";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(payload: AddressPayload) {
    if (!editingAddress) {
      return;
    }

    try {
      setSubmitting(true);
      await apiPatch<UserAddressResponse, AddressPayload>(
        `/api/auth/me/addresses/${editingAddress.id}`,
        payload,
        { auth: true },
      );
      toast.success("Address updated.");
      setShowCreate(false);
      setEditingAddress(null);
      await loadAddresses();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to update address";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSetDefault(addressId: string) {
    try {
      await apiPost<UserAddressResponse>(
        `/api/auth/me/addresses/${addressId}/default`,
        undefined,
        {
          auth: true,
        },
      );
      toast.success("Default address updated.");
      await loadAddresses();
      if (onSelectedAddressChange) {
        onSelectedAddressChange(addressId);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to set default address";
      toast.error(message);
    }
  }

  async function handleDelete(addressId: string) {
    try {
      await apiDelete<{ success: boolean }>(
        `/api/auth/me/addresses/${addressId}`,
        {
          auth: true,
        },
      );
      toast.success("Address removed.");
      await loadAddresses();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to delete address";
      toast.error(message);
    }
  }

  return (
    <Card className="glass-panel">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          {title}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline">{addresses.length}/3 saved</Badge>
          <Button
            size="sm"
            onClick={() => {
              setEditingAddress(null);
              setShowCreate((previous) => !previous);
            }}
            disabled={!hasCapacity && !showCreate}
          >
            <Plus className="mr-1 h-4 w-4" />
            Add Address
          </Button>
        </div>

        {!hasCapacity && !showCreate ? (
          <Alert variant="warning">
            <AlertTitle>Address Limit Reached</AlertTitle>
            <AlertDescription>You can keep up to 3 addresses.</AlertDescription>
          </Alert>
        ) : null}

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading addresses...</p>
        ) : null}

        {error ? (
          <Alert variant="danger">
            <AlertTitle>Address Load Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {showCreate ? (
          <AddressEditor
            submitting={submitting}
            canSetDefault
            onSubmit={handleCreate}
            onCancel={() => {
              setShowCreate(false);
              setEditingAddress(null);
            }}
          />
        ) : null}

        {editingAddress ? (
          <AddressEditor
            initial={editingAddress}
            submitting={submitting}
            canSetDefault
            onSubmit={handleUpdate}
            onCancel={() => setEditingAddress(null)}
          />
        ) : null}

        {addresses.length === 0 && !loading ? (
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          <div className="space-y-2">
            {addresses.map((address) => {
              const selected = selectedAddressId === address.id;
              return (
                <div
                  key={address.id}
                  className="rounded-lg border border-border/70 bg-background/45 p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {selectable ? (
                          <input
                            type="radio"
                            name="checkoutAddress"
                            checked={selected}
                            onChange={() =>
                              onSelectedAddressChange?.(address.id)
                            }
                          />
                        ) : null}
                        <p className="text-sm font-medium">{address.label}</p>
                        {address.isDefault ? (
                          <Badge variant="secondary">Default</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {address.recipientName} · {address.phone}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {address.formattedAddress}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {!address.isDefault ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleSetDefault(address.id)}
                        >
                          <Star className="mr-1 h-3.5 w-3.5" />
                          Default
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setShowCreate(false);
                          setEditingAddress(address);
                        }}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void handleDelete(address.id)}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
