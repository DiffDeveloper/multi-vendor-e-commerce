import { Body, Controller, Delete, Get, Param, Put, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { AuthUser } from "../../../common/types/auth-user.type";
import { UpsertCartItemDto } from "../dto/upsert-cart-item.dto";
import { CartsService } from "../services/carts.service";

@UseGuards(JwtAuthGuard)
@Controller("carts")
export class CartsController {
  constructor(private readonly cartsService: CartsService) {}

  @Get("me")
  getMyCart(@CurrentUser() user: AuthUser) {
    return this.cartsService.getMyCart(user);
  }

  @Put("items/:variantId")
  upsertItem(
    @CurrentUser() user: AuthUser,
    @Param("variantId") variantId: string,
    @Body() body: UpsertCartItemDto
  ) {
    return this.cartsService.upsertItem(user, variantId, body);
  }

  @Delete("items/:variantId")
  removeItem(@CurrentUser() user: AuthUser, @Param("variantId") variantId: string) {
    return this.cartsService.removeItem(user, variantId);
  }
}
