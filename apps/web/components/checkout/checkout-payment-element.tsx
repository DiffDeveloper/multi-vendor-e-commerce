"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiPost } from "@/lib/api-client";
import { env } from "@/lib/env";
import { PaymentReconcileResponse } from "@/lib/store-types";

const stripePromise = env.stripePublishableKey
  ? loadStripe(env.stripePublishableKey)
  : Promise.resolve(null);

type CheckoutPaymentElementProps = {
  clientSecret: string;
  orderId: string;
};

function PaymentForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();
  const [status, setStatus] = useState(
    "Enter test card details to confirm payment.",
  );
  const [submitting, setSubmitting] = useState(false);
  const [locked, setLocked] = useState(false);

  async function reconcileAndRoute() {
    const reconciliation = await apiPost<PaymentReconcileResponse>(
      `/api/payments/orders/${orderId}/reconcile`,
      undefined,
      { auth: true },
    );

    if (reconciliation.orderPaymentStatus === "PAID") {
      setStatus("Payment succeeded. Redirecting to your order...");
      toast.success("Payment succeeded.");
      setLocked(true);
      router.replace(`/orders/${orderId}`);
      return;
    }

    if (reconciliation.orderPaymentStatus === "FAILED") {
      setStatus("Payment failed. Please retry checkout.");
      toast.error("Payment failed.");
      return;
    }

    setStatus("Payment submitted. Syncing order status...");
    toast("Payment submitted. Checking status...");
    setLocked(true);
    router.replace(`/orders/${orderId}`);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!stripe || !elements || submitting || locked) {
      return;
    }

    try {
      setSubmitting(true);
      setStatus("Confirming payment...");

      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/orders/${orderId}`,
        },
        redirect: "if_required",
      });

      if (result.error) {
        const code = (result.error as { code?: string }).code;
        if (code === "payment_intent_unexpected_state") {
          setStatus(
            "Payment was already confirmed. Syncing latest order status...",
          );
          await reconcileAndRoute();
          return;
        }

        const message = result.error.message ?? "Payment failed.";
        setStatus(message);
        toast.error(message);
        return;
      }

      const paymentIntent = result.paymentIntent;
      if (!paymentIntent) {
        setStatus("Payment submitted. Waiting for status update.");
        return;
      }

      if (paymentIntent.status === "succeeded") {
        await reconcileAndRoute();
        return;
      }

      if (paymentIntent.status === "processing") {
        await reconcileAndRoute();
        return;
      }

      setStatus(`Payment status: ${paymentIntent.status}`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unexpected payment error";
      setStatus(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement options={{ layout: "tabs" }} />
      <div className="flex items-center gap-2">
        <Button
          type="submit"
          disabled={!stripe || !elements || submitting || locked}
        >
          {submitting ? "Processing..." : "Pay Now"}
        </Button>
        <Badge variant="secondary">Stripe Test Mode</Badge>
      </div>
      <p className="text-sm text-muted-foreground">{status}</p>
    </form>
  );
}

export function CheckoutPaymentElement({
  clientSecret,
  orderId,
}: CheckoutPaymentElementProps) {
  const options = useMemo(
    () => ({
      clientSecret,
      appearance: {
        theme: "stripe" as const,
        variables: {
          colorPrimary: "#0f766e",
          borderRadius: "12px",
        },
      },
    }),
    [clientSecret],
  );

  if (!env.stripePublishableKey) {
    return (
      <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is missing.
      </p>
    );
  }

  return (
    <Elements key={clientSecret} stripe={stripePromise} options={options}>
      <PaymentForm orderId={orderId} />
    </Elements>
  );
}
