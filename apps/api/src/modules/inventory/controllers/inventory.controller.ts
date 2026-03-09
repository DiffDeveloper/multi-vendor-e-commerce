import { Body, Controller, Param, Put, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { AuthUser } from "../../../common/types/auth-user.type";
import { UpdateInventoryDto } from "../dto/update-inventory.dto";
import { InventoryService } from "../services/inventory.service";

@UseGuards(JwtAuthGuard)
@Controller("inventory")
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Put("variants/:variantId")
  updateVariantInventory(
    @Param("variantId") variantId: string,
    @Body() body: UpdateInventoryDto,
    @CurrentUser() user: AuthUser
  ) {
    return this.inventoryService.updateVariantInventory(variantId, body, user);
  }
}
