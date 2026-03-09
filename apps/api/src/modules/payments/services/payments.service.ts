import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  PaymentIntentStatus,
  Prisma,
  WebhookProcessingStatus,
} from "@prisma/client";
import Stripe from "stripe";
import { AuthUser } from "../../../common/types/auth-user.type";
import { OrdersService } from "../../orders/services/orders.service";
import { PaymentsRepository } from "../repositories/payments.repository";

@Injectable()
export class PaymentsService {
  private readonly stripe: Stripe;
  private readonly webhookSecret: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly repository: PaymentsRepository,
    private readonly ordersService: OrdersService,
  ) {
    const stripeSecretKey = this.configService.get<string>(
      "STRIPE_SECRET_KEY",
      "",
    );
    this.webhookSecret = this.configService.get<string>(
      "STRIPE_WEBHOOK_SECRET",
      "",
    );

    this.stripe = new Stripe(stripeSecretKey, {
      apiVersion: "2025-08-27.basil",
    });
  }

  async createPaymentIntent(orderId: string, user: AuthUser) {
    const order = await this.repository.findOrderForUser(orderId, user.id);
    if (order.paymentStatus !== "PENDING_PAYMENT") {
      throw new BadRequestException("Order is not pending payment");
    }

    const amount = Number(order.totalCents);
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new BadRequestException("Invalid payment amount");
    }

    if (!this.configService.get<string>("STRIPE_SECRET_KEY")) {
      throw new InternalServerErrorException(
        "STRIPE_SECRET_KEY is not configured",
      );
    }

    const paymentIntent = await this.stripe.paymentIntents.create({
      amount,
      currency: "thb",
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: "never",
      },
      metadata: {
        orderId: order.id,
        userId: user.id,
      },
    });

    await this.repository.upsertPaymentFromWebhook({
      orderId: order.id,
      providerPaymentIntentId: paymentIntent.id,
      amountCents: BigInt(paymentIntent.amount),
      status: this.mapStripeIntentStatus(paymentIntent.status),
      lastError: paymentIntent.last_payment_error?.message,
    });

    return {
      orderId: order.id,
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
      amountCents: paymentIntent.amount.toString(),
      currency: paymentIntent.currency.toUpperCase(),
    };
  }

  async reconcileOrderPayment(orderId: string, user: AuthUser) {
    if (!this.configService.get<string>("STRIPE_SECRET_KEY")) {
      throw new InternalServerErrorException(
        "STRIPE_SECRET_KEY is not configured",
      );
    }

    await this.repository.findOrderForUser(orderId, user.id);

    const latestPayment =
      await this.repository.findLatestPaymentByOrderId(orderId);
    if (!latestPayment) {
      throw new NotFoundException("No payment intent found for this order");
    }

    const paymentIntent = await this.stripe.paymentIntents.retrieve(
      latestPayment.providerPaymentIntentId,
    );

    const mappedStatus = this.mapStripeIntentStatus(paymentIntent.status);

    await this.repository.upsertPaymentFromWebhook({
      orderId,
      providerPaymentIntentId: paymentIntent.id,
      amountCents: BigInt(paymentIntent.amount),
      status: mappedStatus,
      lastError: paymentIntent.last_payment_error?.message,
    });

    if (paymentIntent.status === "succeeded") {
      await this.ordersService.markOrderPaidAndConsumeReservations(orderId);
    } else if (paymentIntent.status === "canceled") {
      await this.ordersService.markOrderFailedAndReleaseReservations(orderId);
    } else if (
      paymentIntent.status === "requires_payment_method" &&
      paymentIntent.last_payment_error
    ) {
      await this.ordersService.markOrderFailedAndReleaseReservations(orderId);
    }

    const order = await this.repository.findOrderById(orderId);
    if (!order) {
      throw new NotFoundException("Order not found");
    }

    return {
      orderId,
      paymentIntentId: paymentIntent.id,
      paymentIntentStatus: paymentIntent.status,
      paymentStatus: mappedStatus,
      orderPaymentStatus: order.paymentStatus,
    };
  }

  async handleStripeWebhook(payload: unknown, signatureHeader?: string) {
    const { event, signatureVerified } = this.parseStripeEvent(
      payload,
      signatureHeader,
    );

    const webhookRecord = await this.repository.findOrCreateWebhookEvent({
      stripeEventId: event.id,
      type: event.type,
      payload: event as unknown as Prisma.InputJsonValue,
      signatureVerified,
    });

    if (!webhookRecord) {
      throw new NotFoundException("Unable to persist webhook event");
    }

    if (
      !webhookRecord.isNew &&
      webhookRecord.event.processingStatus === WebhookProcessingStatus.PROCESSED
    ) {
      return {
        received: true,
        duplicate: true,
      };
    }

    if (!webhookRecord.isNew) {
      await this.repository.markWebhookReceived(webhookRecord.event.id);
    }

    try {
      await this.processStripeEvent(event);
      await this.repository.markWebhookProcessed(webhookRecord.event.id);

      return {
        received: true,
        duplicate: false,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown webhook failure";
      await this.repository.markWebhookFailed(webhookRecord.event.id, message);
      throw error;
    }
  }

  async retryFailedWebhooks(limit = 25) {
    const failedEvents = await this.repository.findFailedWebhookEvents(limit);
    let processed = 0;
    let failed = 0;

    for (const failedEvent of failedEvents) {
      try {
        await this.handleStripeWebhook(failedEvent.payload);
        processed += 1;
      } catch {
        failed += 1;
      }
    }

    return {
      attempted: failedEvents.length,
      processed,
      failed,
    };
  }

  private parseStripeEvent(payload: unknown, signatureHeader?: string) {
    if (this.webhookSecret && signatureHeader && Buffer.isBuffer(payload)) {
      const event = this.stripe.webhooks.constructEvent(
        payload,
        signatureHeader,
        this.webhookSecret,
      );

      return {
        event,
        signatureVerified: true,
      };
    }

    if (!payload || typeof payload !== "object") {
      throw new BadRequestException("Invalid webhook payload");
    }

    if (Buffer.isBuffer(payload)) {
      try {
        const parsed = JSON.parse(payload.toString("utf8")) as Stripe.Event;
        if (!parsed.id || !parsed.type) {
          throw new BadRequestException("Invalid webhook payload shape");
        }

        return {
          event: parsed,
          signatureVerified: false,
        };
      } catch {
        throw new BadRequestException("Invalid webhook payload");
      }
    }

    const event = payload as Stripe.Event;
    if (!event.id || !event.type) {
      throw new BadRequestException("Invalid webhook payload shape");
    }

    return {
      event,
      signatureVerified: false,
    };
  }

  private async processStripeEvent(event: Stripe.Event) {
    switch (event.type) {
      case "payment_intent.succeeded":
        await this.handlePaymentIntentSucceeded(event);
        return;
      case "payment_intent.payment_failed":
      case "payment_intent.canceled":
        await this.handlePaymentIntentFailed(event);
        return;
      default:
        return;
    }
  }

  private async handlePaymentIntentSucceeded(event: Stripe.Event) {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const orderId = await this.getOrderIdForPaymentIntent(paymentIntent);

    await this.repository.upsertPaymentFromWebhook({
      orderId,
      providerPaymentIntentId: paymentIntent.id,
      amountCents: BigInt(paymentIntent.amount),
      status: this.mapStripeIntentStatus(paymentIntent.status),
      lastError: paymentIntent.last_payment_error?.message,
    });

    await this.ordersService.markOrderPaidAndConsumeReservations(orderId);
  }

  private async handlePaymentIntentFailed(event: Stripe.Event) {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const orderId = await this.getOrderIdForPaymentIntent(paymentIntent);

    await this.repository.upsertPaymentFromWebhook({
      orderId,
      providerPaymentIntentId: paymentIntent.id,
      amountCents: BigInt(paymentIntent.amount),
      status: this.mapStripeIntentStatus(paymentIntent.status),
      lastError: paymentIntent.last_payment_error?.message,
    });

    await this.ordersService.markOrderFailedAndReleaseReservations(orderId);
  }

  private async getOrderIdForPaymentIntent(
    paymentIntent: Stripe.PaymentIntent,
  ) {
    const metadataOrderId = paymentIntent.metadata?.orderId;
    if (metadataOrderId) {
      return metadataOrderId;
    }

    const payment = await this.repository.findPaymentByIntentId(
      paymentIntent.id,
    );
    if (!payment) {
      throw new NotFoundException("Order mapping not found for payment intent");
    }

    return payment.orderId;
  }

  private mapStripeIntentStatus(
    status: Stripe.PaymentIntent.Status,
  ): PaymentIntentStatus {
    switch (status) {
      case "requires_payment_method":
        return PaymentIntentStatus.REQUIRES_PAYMENT_METHOD;
      case "requires_confirmation":
        return PaymentIntentStatus.REQUIRES_CONFIRMATION;
      case "requires_action":
        return PaymentIntentStatus.REQUIRES_ACTION;
      case "processing":
        return PaymentIntentStatus.PROCESSING;
      case "succeeded":
        return PaymentIntentStatus.SUCCEEDED;
      case "canceled":
        return PaymentIntentStatus.CANCELED;
      default:
        return PaymentIntentStatus.FAILED;
    }
  }
}
