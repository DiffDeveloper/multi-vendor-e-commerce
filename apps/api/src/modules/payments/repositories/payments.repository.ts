import { Injectable, NotFoundException } from "@nestjs/common";
import {
  OrderPaymentStatus,
  PaymentIntentStatus,
  PaymentProvider,
  Prisma,
  WebhookProcessingStatus,
} from "@prisma/client";
import { PrismaService } from "../../../common/db/prisma.service";

@Injectable()
export class PaymentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOrderForUser(orderId: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    return order;
  }

  findOrderById(orderId: string) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
    });
  }

  createPayment(input: {
    orderId: string;
    providerPaymentIntentId: string;
    amountCents: bigint;
    status: PaymentIntentStatus;
  }) {
    return this.prisma.payment.create({
      data: {
        orderId: input.orderId,
        provider: PaymentProvider.STRIPE,
        providerPaymentIntentId: input.providerPaymentIntentId,
        amountCents: input.amountCents,
        currency: "THB",
        status: input.status,
      },
    });
  }

  upsertPaymentFromWebhook(input: {
    orderId: string;
    providerPaymentIntentId: string;
    amountCents: bigint;
    status: PaymentIntentStatus;
    lastError?: string;
  }) {
    return this.prisma.payment.upsert({
      where: {
        providerPaymentIntentId: input.providerPaymentIntentId,
      },
      create: {
        orderId: input.orderId,
        provider: PaymentProvider.STRIPE,
        providerPaymentIntentId: input.providerPaymentIntentId,
        amountCents: input.amountCents,
        currency: "THB",
        status: input.status,
        lastError: input.lastError,
      },
      update: {
        status: input.status,
        lastError: input.lastError,
        amountCents: input.amountCents,
      },
    });
  }

  findPaymentByIntentId(providerPaymentIntentId: string) {
    return this.prisma.payment.findUnique({
      where: {
        providerPaymentIntentId,
      },
    });
  }

  findLatestPaymentByOrderId(orderId: string) {
    return this.prisma.payment.findFirst({
      where: {
        orderId,
      },
      orderBy: {
        updatedAt: "desc",
      },
    });
  }

  async findOrCreateWebhookEvent(input: {
    stripeEventId: string;
    type: string;
    payload: Prisma.InputJsonValue;
    signatureVerified: boolean;
  }) {
    try {
      const event = await this.prisma.stripeWebhookEvent.create({
        data: {
          stripeEventId: input.stripeEventId,
          type: input.type,
          payload: input.payload,
          signatureVerified: input.signatureVerified,
          processingStatus: WebhookProcessingStatus.RECEIVED,
          receivedAt: new Date(),
        },
      });

      return {
        event,
        isNew: true,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const existingEvent = await this.prisma.stripeWebhookEvent.findUnique({
          where: {
            stripeEventId: input.stripeEventId,
          },
        });

        if (!existingEvent) {
          return null;
        }

        return {
          event: existingEvent,
          isNew: false,
        };
      }

      throw error;
    }
  }

  findFailedWebhookEvents(limit: number) {
    return this.prisma.stripeWebhookEvent.findMany({
      where: {
        processingStatus: WebhookProcessingStatus.FAILED,
      },
      orderBy: {
        receivedAt: "asc",
      },
      take: limit,
    });
  }

  markWebhookReceived(id: string) {
    return this.prisma.stripeWebhookEvent.update({
      where: { id },
      data: {
        processingStatus: WebhookProcessingStatus.RECEIVED,
        processingError: null,
        processedAt: null,
      },
    });
  }

  markWebhookProcessed(id: string) {
    return this.prisma.stripeWebhookEvent.update({
      where: { id },
      data: {
        processingStatus: WebhookProcessingStatus.PROCESSED,
        processedAt: new Date(),
        processingError: null,
      },
    });
  }

  markWebhookFailed(id: string, processingError: string) {
    return this.prisma.stripeWebhookEvent.update({
      where: { id },
      data: {
        processingStatus: WebhookProcessingStatus.FAILED,
        processingError,
        processedAt: null,
      },
    });
  }

  async markOrderPendingPaymentFailed(orderId: string) {
    await this.prisma.order.updateMany({
      where: {
        id: orderId,
        paymentStatus: OrderPaymentStatus.PENDING_PAYMENT,
      },
      data: {
        paymentStatus: OrderPaymentStatus.FAILED,
      },
    });
  }
}
