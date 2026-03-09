"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { CheckoutPaymentElement } from "@/components/checkout/checkout-payment-element";
import { CustomerAddressSection } from "@/features/address/customer-address-section";
import { GsapFadeUp } from "@/components/motion/gsap-fade-up";
import { GsapStaggerGrid } from "@/components/motion/gsap-stagger-grid";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet, apiPost } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { CartResponse, CheckoutResponse, PaymentIntentResponse } from "@/lib/store-types";

function toCountdownLabel(targetIso: string | null) {
  if (!targetIso) {
    return "--:--";
  }

  const diffMs = new Date(targetIso).getTime() - Date.now();
  if (diffMs <= 0) {
    return "Expired";
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function CheckoutPageContent() {
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [checkout, setCheckout] = useState<CheckoutResponse | null>(null);
  const [paymentIntent, setPaymentIntent] = useState<PaymentIntentResponse | null>(null);
  const [status, setStatus] = useState("Select your address to initialize secure checkout.");
  const [error, setError] = useState("");
  const [loadingCart, setLoadingCart] = useState(true);
  const [busy, setBusy] = useState(false);
  const [autoInitAttempted, setAutoInitAttempted] = useState(false);
  const [countdown, setCountdown] = useState("--:--");
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadCart() {
      try {
        setLoadingCart(true);
        const response = await apiGet<CartResponse>("/api/carts/me", { auth: true });
        if (mounted) {
          setCart(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load cart");
        }
      } finally {
        if (mounted) {
          setLoadingCart(false);
        }
      }
    }

    void loadCart();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!checkout?.reservationExpiresAt) {
      setCountdown("--:--");
      return;
    }

    setCountdown(toCountdownLabel(checkout.reservationExpiresAt));
    const interval = setInterval(() => {
      setCountdown(toCountdownLabel(checkout.reservationExpiresAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [checkout?.reservationExpiresAt]);

  const subtotal = useMemo(() => cart?.subtotalCents ?? "0", [cart?.subtotalCents]);

  async function createPaymentIntentForOrder(orderId: string) {
    if (busy) {
      return;
    }

    try {
      setBusy(true);
      const response = await apiPost<PaymentIntentResponse>(
        `/api/payments/orders/${orderId}/intent`,
        undefined,
        { auth: true }
      );
      setPaymentIntent(response);
      setStatus(
        `Payment setup ready. Complete payment to finish checkout.`
      );
      toast.success("Payment is ready. Complete Pay Now.");
      setError("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to create payment intent";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const initializeCheckoutFlow = useCallback(async () => {
    if (!cart || cart.items.length === 0 || busy || !selectedAddressId) {
      return;
    }

    try {
      setBusy(true);
      setError("");
      const checkoutResponse = await apiPost<CheckoutResponse>(
        "/api/orders/checkout",
        {
          shippingAddressId: selectedAddressId,
        },
        {
          auth: true,
        }
      );

      setCheckout(checkoutResponse);
      setStatus(
        "Order reserved. Initializing secure payment..."
      );

      const intentResponse = await apiPost<PaymentIntentResponse>(
        `/api/payments/orders/${checkoutResponse.order.id}/intent`,
        undefined,
        { auth: true }
      );

      setPaymentIntent(intentResponse);
      setStatus(
        "Checkout ready. Complete payment now."
      );
      toast.success("Checkout ready. Continue with Pay Now.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to initialize checkout";
      setError(message);
      setStatus("Checkout setup failed. Retry after checking address and stock.");
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }, [busy, cart, selectedAddressId]);

  useEffect(() => {
    if (
      loadingCart ||
      !cart ||
      cart.items.length === 0 ||
      autoInitAttempted ||
      !selectedAddressId
    ) {
      return;
    }

    setAutoInitAttempted(true);
    void initializeCheckoutFlow();
  }, [
    autoInitAttempted,
    cart,
    initializeCheckoutFlow,
    loadingCart,
    selectedAddressId,
  ]);

  if (loadingCart) {
    return <p className="text-sm text-muted-foreground">Loading checkout...</p>;
  }

  if (error && (!cart || cart.items.length === 0)) {
    return (
      <Card className="glass-panel">
        <CardHeader>
          <CardTitle>Checkout unavailable</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/account">Go To Account</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your cart is empty</CardTitle>
          <CardDescription>Add products before checkout.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/catalog">Browse Catalog</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="editorial-kicker">Reservation-aware Checkout</p>
        <h1 className="font-display text-5xl leading-[0.92] tracking-tight md:text-6xl">Secure Checkout</h1>
        <p className="text-sm text-muted-foreground">
          Confirm shipping, reserve stock, and complete payment in one sequence.
        </p>
      </div>

      <GsapFadeUp>
        <div className="grid gap-4 lg:grid-cols-[1fr,360px]">
          <Card className="glass-panel rounded-[1.7rem]">
          <CardHeader>
            <CardTitle className="font-display text-3xl">Checkout Flow</CardTitle>
            <CardDescription>
              Confirm delivery address, reserve inventory, then complete payment.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant={selectedAddressId ? "success" : "outline"}>1. Address</Badge>
              <Badge variant={checkout ? "success" : "outline"}>2. Reserve Order</Badge>
              <Badge variant={paymentIntent ? "success" : "outline"}>3. Pay Now</Badge>
            </div>

            <CustomerAddressSection
              title="Shipping Address"
              description="Select your delivery address in Thailand before payment."
              selectable
              selectedAddressId={selectedAddressId ?? undefined}
              onSelectedAddressChange={(addressId) => {
                if (checkout) {
                  return;
                }

                setSelectedAddressId(addressId);
              }}
            />

            {!selectedAddressId && !checkout ? (
              <Alert variant="warning">
                <AlertTitle>Address Required</AlertTitle>
                <AlertDescription>
                  Add or select a shipping address to start checkout.
                </AlertDescription>
              </Alert>
            ) : null}

            {busy && !paymentIntent ? (
              <Alert variant="warning">
                <AlertTitle>Preparing Payment</AlertTitle>
                <AlertDescription>
                  Creating your order reservation and initializing Stripe payment.
                </AlertDescription>
              </Alert>
            ) : null}

            {!busy && !checkout && autoInitAttempted && selectedAddressId ? (
              <Button
                variant="outline"
                onClick={() => {
                  setAutoInitAttempted(false);
                  setStatus("Select your address to initialize secure checkout.");
                }}
                disabled={busy}
              >
                Retry Checkout Setup
              </Button>
            ) : null}

            {error ? (
              <Alert variant="danger">
                <AlertTitle>Checkout Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <GsapStaggerGrid className="space-y-2">
              {cart.items.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-center justify-between rounded-2xl border border-border/70 p-4"
                  data-stagger-item
                >
                  <div>
                    <p className="text-sm font-medium">{item.productTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      SKU {item.sku} · Qty {item.qty}
                    </p>
                  </div>
                  <p className="text-sm font-medium">{formatCurrency(item.lineTotalCents, cart.currency)}</p>
                </div>
              ))}
            </GsapStaggerGrid>

            {!paymentIntent && checkout ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => void createPaymentIntentForOrder(checkout.order.id)}
                  disabled={busy}
                >
                  Retry Payment Setup
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setCheckout(null);
                    setPaymentIntent(null);
                    setAutoInitAttempted(false);
                    setStatus("Select your address to initialize secure checkout.");
                  }}
                  disabled={busy}
                >
                  Restart Checkout
                </Button>
              </div>
            ) : null}

            {checkout ? (
              <div className="space-y-2 rounded-2xl border border-border/70 bg-muted/40 p-4 text-sm">
                <p>
                  <span className="font-medium">Order:</span> {checkout.order.id.slice(0, 10)}...
                </p>
                <p>
                  <span className="font-medium">Reservation Expires:</span>{" "}
                  {formatDateTime(checkout.reservationExpiresAt)}
                </p>
                <Badge variant={countdown === "Expired" ? "danger" : "warning"}>
                  Reservation Timer: {countdown}
                </Badge>
              </div>
            ) : null}

            {paymentIntent ? (
              <div className="space-y-2 rounded-2xl border border-border/70 bg-card p-4 text-sm">
                <p>
                  <span className="font-medium">Payment Session:</span> {paymentIntent.paymentIntentId.slice(0, 12)}...
                </p>
                <p>
                  <span className="font-medium">Amount:</span>{" "}
                  {formatCurrency(paymentIntent.amountCents, paymentIntent.currency)}
                </p>
                {paymentIntent.clientSecret ? (
                  <CheckoutPaymentElement
                    clientSecret={paymentIntent.clientSecret}
                    orderId={paymentIntent.orderId}
                  />
                ) : null}
              </div>
            ) : null}

            <Alert
              variant={
                status.startsWith("Checkout ready") || status.startsWith("Payment setup ready")
                  ? "success"
                  : "default"
              }
            >
              <AlertTitle>Checkout Status</AlertTitle>
              <AlertDescription>{status}</AlertDescription>
            </Alert>
          </CardContent>
          </Card>

          <aside className="glass-panel sticky top-24 h-fit rounded-[1.7rem] p-5">
            <p className="editorial-kicker">Totals</p>
            <h2 className="mt-2 font-display text-4xl leading-[0.92]">Summary</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal, cart.currency)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Shipping</span>
                <span>{formatCurrency(0, cart.currency)}</span>
              </div>
              <div className="editorial-rule" />
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span>{formatCurrency(subtotal, cart.currency)}</span>
              </div>
              <Button asChild variant="outline" className="w-full">
                <Link href="/cart">Edit Cart</Link>
              </Button>
            </div>
          </aside>
        </div>
      </GsapFadeUp>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <ProtectedRoute unauthenticatedRedirectTo="/account">
      <CheckoutPageContent />
    </ProtectedRoute>
  );
}
