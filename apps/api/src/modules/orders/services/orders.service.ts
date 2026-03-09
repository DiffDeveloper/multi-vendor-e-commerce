import { BadRequestException, Injectable } from "@nestjs/common";
import { FulfillmentStatus } from "@prisma/client";
import { AuthUser } from "../../../common/types/auth-user.type";
import { UsersService } from "../../users/users.service";
import { VendorAccessService } from "../../vendors/services/vendor-access.service";
import { OrdersRepository } from "../repositories/orders.repository";

type OrderWithGroups = Awaited<
  ReturnType<OrdersRepository["findOrdersByUserId"]>
>[number];

@Injectable()
export class OrdersService {
  private static readonly RESERVATION_MINUTES = 15;

  constructor(
    private readonly repository: OrdersRepository,
    private readonly vendorAccessService: VendorAccessService,
    private readonly usersService: UsersService,
  ) {}

  async checkout(user: AuthUser, shippingAddressId?: string) {
    const shippingAddress = await this.resolveShippingAddress(
      user.id,
      shippingAddressId,
    );

    const result = await this.repository.checkoutFromActiveCart(
      user.id,
      OrdersService.RESERVATION_MINUTES,
      shippingAddress,
    );

    const order = await this.repository.findOrderByIdForUser(
      result.orderId,
      user.id,
    );

    return {
      order: this.toOrderResponse(order),
      reservationExpiresAt: result.reservationExpiresAt.toISOString(),
    };
  }

  async listMyOrders(user: AuthUser) {
    const orders = await this.repository.findOrdersByUserId(user.id);
    return orders.map((order) => this.toOrderResponse(order));
  }

  async getMyOrder(orderId: string, user: AuthUser) {
    const order = await this.repository.findOrderByIdForUser(orderId, user.id);
    return this.toOrderResponse(order);
  }

  async listVendorOrders(vendorId: string, user: AuthUser) {
    await this.vendorAccessService.assertCanManageVendor(vendorId, user);
    const groups = await this.repository.findOrderGroupsByVendorId(vendorId);

    return groups.map((group) => this.toVendorOrderGroupResponse(group));
  }

  async getVendorOrder(vendorId: string, orderGroupId: string, user: AuthUser) {
    await this.vendorAccessService.assertCanManageVendor(vendorId, user);
    const orderGroup = await this.repository.findOrderGroupByIdForVendor(
      orderGroupId,
      vendorId,
    );
    return this.toVendorOrderGroupResponse(orderGroup);
  }

  async updateVendorOrderFulfillment(
    vendorId: string,
    orderGroupId: string,
    status: FulfillmentStatus,
    user: AuthUser,
  ) {
    await this.vendorAccessService.assertCanManageVendor(vendorId, user);
    const orderGroup = await this.repository.updateOrderGroupFulfillment(
      vendorId,
      orderGroupId,
      status,
    );
    return this.toVendorOrderGroupResponse(orderGroup);
  }

  markOrderPaidAndConsumeReservations(orderId: string) {
    return this.repository.markOrderPaidAndConsumeReservations(orderId);
  }

  markOrderFailedAndReleaseReservations(orderId: string) {
    return this.repository.markOrderFailedAndReleaseReservations(orderId);
  }

  releaseExpiredReservations(limit?: number) {
    return this.repository.releaseExpiredReservations(limit);
  }

  private toOrderResponse(order: OrderWithGroups) {
    const groups = order.groups.map((group) => ({
      id: group.id,
      vendorId: group.vendorId,
      fulfillmentStatus: group.fulfillmentStatus,
      shippingMethod: group.shippingMethod,
      shippingAddress: group.shippingAddress,
      subtotalCents: group.groupSubtotalCents.toString(),
      totalCents: group.groupTotalCents.toString(),
      items: group.items.map((item) => ({
        id: item.id,
        variantId: item.variantId,
        productTitle: item.productTitleSnapshot,
        sku: item.skuSnapshot,
        qty: item.qty,
        unitPriceCents: item.unitPriceCents.toString(),
        lineTotalCents: item.lineTotalCents.toString(),
      })),
    }));

    return {
      id: order.id,
      userId: order.userId,
      paymentStatus: order.paymentStatus,
      placedAt: order.placedAt.toISOString(),
      paidAt: order.paidAt?.toISOString() ?? null,
      subtotalCents: order.subtotalCents.toString(),
      shippingCents: order.shippingCents.toString(),
      discountCents: order.discountCents.toString(),
      totalCents: order.totalCents.toString(),
      currency: order.currency,
      groups,
    };
  }

  private toVendorOrderGroupResponse(
    orderGroup: Awaited<
      ReturnType<OrdersRepository["findOrderGroupsByVendorId"]>
    >[number],
  ) {
    return {
      id: orderGroup.id,
      orderId: orderGroup.orderId,
      vendorId: orderGroup.vendorId,
      fulfillmentStatus: orderGroup.fulfillmentStatus,
      paymentStatus: orderGroup.order.paymentStatus,
      placedAt: orderGroup.order.placedAt.toISOString(),
      shippingMethod: orderGroup.shippingMethod,
      shippingAddress: orderGroup.shippingAddress,
      subtotalCents: orderGroup.groupSubtotalCents.toString(),
      totalCents: orderGroup.groupTotalCents.toString(),
      currency: "THB",
      items: orderGroup.items.map((item) => ({
        id: item.id,
        variantId: item.variantId,
        productTitle: item.productTitleSnapshot,
        sku: item.skuSnapshot,
        qty: item.qty,
        unitPriceCents: item.unitPriceCents.toString(),
        lineTotalCents: item.lineTotalCents.toString(),
      })),
    };
  }

  private async resolveShippingAddress(
    userId: string,
    shippingAddressId?: string,
  ) {
    const address = shippingAddressId
      ? await this.usersService.findAddressByIdForUserOrThrow(
          userId,
          shippingAddressId,
        )
      : await this.usersService.findDefaultAddressByUserId(userId);

    if (!address) {
      throw new BadRequestException(
        "Shipping address is required before checkout",
      );
    }

    return {
      addressId: address.id,
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2,
      district: address.district,
      city: address.city,
      province: address.province,
      postalCode: address.postalCode,
      countryCode: address.countryCode,
      formattedAddress: address.formattedAddress,
      latitude: address.latitude,
      longitude: address.longitude,
      placeId: address.placeId,
      mapProvider: address.mapProvider,
      selectedAt: new Date().toISOString(),
    };
  }
}
