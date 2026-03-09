import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { Roles } from "../../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { RbacGuard } from "../../../common/guards/rbac.guard";
import { AuthUser } from "../../../common/types/auth-user.type";
import { Role } from "../../../common/types/role.enum";
import { CheckoutDto } from "../dto/checkout.dto";
import { UpdateFulfillmentStatusDto } from "../dto/update-fulfillment-status.dto";
import { OrdersService } from "../services/orders.service";

@UseGuards(JwtAuthGuard, RbacGuard)
@Controller("orders")
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post("checkout")
  checkout(@CurrentUser() user: AuthUser, @Body() body: CheckoutDto) {
    return this.ordersService.checkout(user, body.shippingAddressId);
  }

  @Get("me")
  listMyOrders(@CurrentUser() user: AuthUser) {
    return this.ordersService.listMyOrders(user);
  }

  @Get("me/:orderId")
  getMyOrder(@CurrentUser() user: AuthUser, @Param("orderId") orderId: string) {
    return this.ordersService.getMyOrder(orderId, user);
  }

  @Get("vendors/:vendorId")
  listVendorOrders(
    @Param("vendorId") vendorId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.ordersService.listVendorOrders(vendorId, user);
  }

  @Get("vendors/:vendorId/groups/:orderGroupId")
  getVendorOrder(
    @Param("vendorId") vendorId: string,
    @Param("orderGroupId") orderGroupId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.ordersService.getVendorOrder(vendorId, orderGroupId, user);
  }

  @Patch("vendors/:vendorId/groups/:orderGroupId/fulfillment")
  updateVendorOrderFulfillment(
    @Param("vendorId") vendorId: string,
    @Param("orderGroupId") orderGroupId: string,
    @Body() body: UpdateFulfillmentStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.ordersService.updateVendorOrderFulfillment(
      vendorId,
      orderGroupId,
      body.fulfillmentStatus,
      user,
    );
  }

  @Roles(Role.ADMIN)
  @Post("jobs/release-expired-reservations")
  releaseExpiredReservations(@Query("limit") limit?: string) {
    const parsedLimit = limit ? Number(limit) : undefined;
    return this.ordersService.releaseExpiredReservations(
      parsedLimit && Number.isFinite(parsedLimit) ? parsedLimit : undefined,
    );
  }
}
