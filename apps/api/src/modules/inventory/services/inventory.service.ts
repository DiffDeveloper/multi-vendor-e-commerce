import {
  BadRequestException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { AuthUser } from "../../../common/types/auth-user.type";
import { VendorAccessService } from "../../vendors/services/vendor-access.service";
import { UpdateInventoryDto } from "../dto/update-inventory.dto";
import { InventoryRepository } from "../repositories/inventory.repository";

@Injectable()
export class InventoryService {
  constructor(
    private readonly repository: InventoryRepository,
    private readonly vendorAccessService: VendorAccessService
  ) {}

  async updateVariantInventory(variantId: string, input: UpdateInventoryDto, user: AuthUser) {
    const variant = await this.repository.findVariantWithInventory(variantId);
    if (!variant) {
      throw new NotFoundException("Variant not found");
    }

    await this.vendorAccessService.assertCanManageVendor(variant.vendorId, user);

    const currentReserved = variant.inventory?.stockReserved ?? 0;
    if (input.stockOnHand < currentReserved) {
      throw new BadRequestException(
        "stockOnHand cannot be less than currently reserved stock"
      );
    }

    return this.repository.upsertInventory(variant.id, input.stockOnHand, currentReserved);
  }
}
