import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  CartStatus,
  FulfillmentStatus,
  OrderEventType,
  OrderPaymentStatus,
  Prisma,
  ReservationStatus,
} from "@prisma/client";
import { PrismaService } from "../../../common/db/prisma.service";

type CheckoutResult = {
  orderId: string;
  reservationExpiresAt: Date;
};

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async checkoutFromActiveCart(
    userId: string,
    reservationMinutes: number,
    shippingAddress: Prisma.InputJsonValue,
  ): Promise<CheckoutResult> {
    return this.prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findFirst({
        where: {
          userId,
          status: CartStatus.ACTIVE,
        },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: {
                    select: {
                      title: true,
                      vendorId: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      if (!cart || cart.items.length === 0) {
        throw new BadRequestException("Cart is empty");
      }

      const now = new Date();
      const reservationExpiresAt = new Date(
        now.getTime() + reservationMinutes * 60 * 1000,
      );

      const groups = new Map<
        string,
        {
          vendorId: string;
          subtotal: bigint;
          items: {
            variantId: string;
            productTitle: string;
            sku: string;
            qty: number;
            unitPriceCents: bigint;
            lineTotalCents: bigint;
          }[];
        }
      >();

      let subtotal = 0n;
      for (const item of cart.items) {
        const lineTotalCents = item.unitPriceCents * BigInt(item.qty);
        subtotal += lineTotalCents;
        const vendorId = item.variant.vendorId;
        const group = groups.get(vendorId) ?? {
          vendorId,
          subtotal: 0n,
          items: [],
        };

        group.subtotal += lineTotalCents;
        group.items.push({
          variantId: item.variantId,
          productTitle: item.variant.product.title,
          sku: item.variant.sku,
          qty: item.qty,
          unitPriceCents: item.unitPriceCents,
          lineTotalCents,
        });

        groups.set(vendorId, group);
      }

      const shippingCents = 0n;
      const discountCents = 0n;
      const totalCents = subtotal + shippingCents - discountCents;

      const order = await tx.order.create({
        data: {
          userId,
          currency: "THB",
          subtotalCents: subtotal,
          shippingCents,
          discountCents,
          totalCents,
          paymentStatus: OrderPaymentStatus.PENDING_PAYMENT,
          placedAt: now,
        },
      });

      for (const item of cart.items) {
        const reservedRows = await tx.$executeRaw`
          UPDATE inventory
          SET stock_reserved = stock_reserved + ${item.qty}, updated_at = NOW()
          WHERE variant_id = ${item.variantId}::uuid
            AND stock_on_hand - stock_reserved >= ${item.qty}
        `;

        if (reservedRows === 0) {
          throw new BadRequestException(
            `Out of stock for SKU ${item.variant.sku}`,
          );
        }

        await tx.inventoryReservation.create({
          data: {
            userId,
            orderId: order.id,
            vendorId: item.variant.vendorId,
            variantId: item.variantId,
            qty: item.qty,
            status: ReservationStatus.ACTIVE,
            expiresAt: reservationExpiresAt,
          },
        });
      }

      for (const group of groups.values()) {
        const createdGroup = await tx.orderGroup.create({
          data: {
            orderId: order.id,
            vendorId: group.vendorId,
            fulfillmentStatus: FulfillmentStatus.UNFULFILLED,
            shippingMethod: "STANDARD",
            shippingAddress,
            groupSubtotalCents: group.subtotal,
            groupShippingCents: 0n,
            groupDiscountCents: 0n,
            groupTotalCents: group.subtotal,
          },
        });

        await tx.orderItem.createMany({
          data: group.items.map((item) => ({
            orderGroupId: createdGroup.id,
            variantId: item.variantId,
            productTitleSnapshot: item.productTitle,
            skuSnapshot: item.sku,
            unitPriceCents: item.unitPriceCents,
            qty: item.qty,
            lineTotalCents: item.lineTotalCents,
          })),
        });
      }

      await tx.orderStatusEvent.create({
        data: {
          orderId: order.id,
          eventType: OrderEventType.PLACED,
          data: {
            source: "checkout",
          },
        },
      });

      await tx.cart.update({
        where: { id: cart.id },
        data: {
          status: CartStatus.CHECKED_OUT,
        },
      });

      await tx.cart.create({
        data: {
          userId,
          status: CartStatus.ACTIVE,
        },
      });

      return {
        orderId: order.id,
        reservationExpiresAt,
      };
    });
  }

  findOrdersByUserId(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: {
        groups: {
          include: {
            items: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  findOrderGroupsByVendorId(vendorId: string) {
    return this.prisma.orderGroup.findMany({
      where: {
        vendorId,
      },
      include: {
        order: {
          select: {
            id: true,
            userId: true,
            paymentStatus: true,
            placedAt: true,
          },
        },
        items: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async findOrderGroupByIdForVendor(orderGroupId: string, vendorId: string) {
    const orderGroup = await this.prisma.orderGroup.findFirst({
      where: {
        id: orderGroupId,
        vendorId,
      },
      include: {
        order: {
          select: {
            id: true,
            userId: true,
            paymentStatus: true,
            placedAt: true,
            createdAt: true,
          },
        },
        items: true,
      },
    });

    if (!orderGroup) {
      throw new NotFoundException("Vendor order group not found");
    }

    return orderGroup;
  }

  async updateOrderGroupFulfillment(
    vendorId: string,
    orderGroupId: string,
    status: FulfillmentStatus,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const orderGroup = await tx.orderGroup.findFirst({
        where: {
          id: orderGroupId,
          vendorId,
        },
        include: {
          order: {
            select: {
              paymentStatus: true,
            },
          },
        },
      });

      if (!orderGroup) {
        throw new NotFoundException("Vendor order group not found");
      }

      if (orderGroup.order.paymentStatus !== OrderPaymentStatus.PAID) {
        throw new BadRequestException(
          "Fulfillment updates are allowed only for paid orders",
        );
      }

      if (
        !this.isValidFulfillmentTransition(orderGroup.fulfillmentStatus, status)
      ) {
        throw new BadRequestException("Invalid fulfillment status transition");
      }

      const updated = await tx.orderGroup.update({
        where: { id: orderGroup.id },
        data: {
          fulfillmentStatus: status,
        },
        include: {
          order: {
            select: {
              id: true,
              userId: true,
              paymentStatus: true,
              placedAt: true,
            },
          },
          items: true,
        },
      });

      const eventType = this.mapFulfillmentStatusToEvent(status);
      if (eventType) {
        await tx.orderStatusEvent.create({
          data: {
            orderId: updated.orderId,
            orderGroupId: updated.id,
            eventType,
            data: {
              source: "vendor_console",
            },
          },
        });
      }

      return updated;
    });
  }

  private isValidFulfillmentTransition(
    currentStatus: FulfillmentStatus,
    nextStatus: FulfillmentStatus,
  ) {
    if (currentStatus === nextStatus) {
      return true;
    }

    if (nextStatus === FulfillmentStatus.CANCELLED) {
      return currentStatus !== FulfillmentStatus.DELIVERED;
    }

    const forwardFlow: FulfillmentStatus[] = [
      FulfillmentStatus.UNFULFILLED,
      FulfillmentStatus.PACKED,
      FulfillmentStatus.SHIPPED,
      FulfillmentStatus.DELIVERED,
    ];

    const currentIndex = forwardFlow.indexOf(currentStatus);
    const nextIndex = forwardFlow.indexOf(nextStatus);

    if (currentIndex < 0 || nextIndex < 0) {
      return false;
    }

    return nextIndex === currentIndex + 1;
  }

  async findOrderByIdForUser(orderId: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        groups: {
          include: {
            items: true,
          },
        },
        statusEvents: {
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    return order;
  }

  async markOrderPaidAndConsumeReservations(orderId: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        throw new NotFoundException("Order not found");
      }

      if (order.paymentStatus === OrderPaymentStatus.PAID) {
        return order;
      }

      const activeReservations = await tx.inventoryReservation.findMany({
        where: {
          orderId,
          status: ReservationStatus.ACTIVE,
        },
      });

      for (const reservation of activeReservations) {
        const affectedRows = await tx.$executeRaw`
          UPDATE inventory
          SET stock_on_hand = stock_on_hand - ${reservation.qty},
              stock_reserved = stock_reserved - ${reservation.qty},
              updated_at = NOW()
          WHERE variant_id = ${reservation.variantId}::uuid
            AND stock_on_hand >= ${reservation.qty}
            AND stock_reserved >= ${reservation.qty}
        `;

        if (affectedRows === 0) {
          throw new BadRequestException(
            "Unable to consume reservation due to inconsistent inventory",
          );
        }
      }

      await tx.inventoryReservation.updateMany({
        where: {
          orderId,
          status: ReservationStatus.ACTIVE,
        },
        data: {
          status: ReservationStatus.CONSUMED,
          consumedAt: new Date(),
        },
      });

      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: OrderPaymentStatus.PAID,
          paidAt: new Date(),
        },
      });

      await tx.orderStatusEvent.create({
        data: {
          orderId,
          eventType: OrderEventType.PAID,
          data: {
            source: "stripe_webhook",
          },
        },
      });

      return updatedOrder;
    });
  }

  private mapFulfillmentStatusToEvent(
    status: FulfillmentStatus,
  ): OrderEventType | null {
    switch (status) {
      case FulfillmentStatus.PACKED:
        return OrderEventType.PACKED;
      case FulfillmentStatus.SHIPPED:
        return OrderEventType.SHIPPED;
      case FulfillmentStatus.DELIVERED:
        return OrderEventType.DELIVERED;
      case FulfillmentStatus.CANCELLED:
        return OrderEventType.CANCELLED;
      default:
        return null;
    }
  }

  async markOrderFailedAndReleaseReservations(orderId: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        throw new NotFoundException("Order not found");
      }

      if (order.paymentStatus === OrderPaymentStatus.PAID) {
        return order;
      }

      const activeReservations = await tx.inventoryReservation.findMany({
        where: {
          orderId,
          status: ReservationStatus.ACTIVE,
        },
      });

      for (const reservation of activeReservations) {
        await tx.$executeRaw`
          UPDATE inventory
          SET stock_reserved = GREATEST(stock_reserved - ${reservation.qty}, 0),
              updated_at = NOW()
          WHERE variant_id = ${reservation.variantId}::uuid
        `;
      }

      await tx.inventoryReservation.updateMany({
        where: {
          orderId,
          status: ReservationStatus.ACTIVE,
        },
        data: {
          status: ReservationStatus.CANCELLED,
          cancelledAt: new Date(),
        },
      });

      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: OrderPaymentStatus.FAILED,
        },
      });

      await tx.orderStatusEvent.create({
        data: {
          orderId,
          eventType: OrderEventType.CANCELLED,
          data: {
            source: "payment_failure",
          },
        },
      });

      return updatedOrder;
    });
  }

  async releaseExpiredReservations(limit = 200) {
    const reservations = await this.prisma.inventoryReservation.findMany({
      where: {
        status: ReservationStatus.ACTIVE,
        expiresAt: {
          lte: new Date(),
        },
      },
      take: limit,
      orderBy: {
        expiresAt: "asc",
      },
    });

    if (reservations.length === 0) {
      return { released: 0, failedOrders: 0 };
    }

    const orderIds = new Set<string>();

    await this.prisma.$transaction(async (tx) => {
      for (const reservation of reservations) {
        await tx.$executeRaw`
          UPDATE inventory
          SET stock_reserved = GREATEST(stock_reserved - ${reservation.qty}, 0),
              updated_at = NOW()
          WHERE variant_id = ${reservation.variantId}::uuid
        `;

        if (reservation.orderId) {
          orderIds.add(reservation.orderId);
        }
      }

      await tx.inventoryReservation.updateMany({
        where: {
          id: {
            in: reservations.map((reservation) => reservation.id),
          },
        },
        data: {
          status: ReservationStatus.EXPIRED,
          cancelledAt: new Date(),
        },
      });

      for (const orderId of orderIds) {
        const order = await tx.order.findUnique({ where: { id: orderId } });
        if (
          !order ||
          order.paymentStatus !== OrderPaymentStatus.PENDING_PAYMENT
        ) {
          continue;
        }

        await tx.order.update({
          where: { id: orderId },
          data: { paymentStatus: OrderPaymentStatus.FAILED },
        });

        await tx.orderStatusEvent.create({
          data: {
            orderId,
            eventType: OrderEventType.CANCELLED,
            data: {
              source: "reservation_expiry",
            },
          },
        });
      }
    });

    return {
      released: reservations.length,
      failedOrders: orderIds.size,
    };
  }
}
