import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../common/db/prisma.service";

@Injectable()
export class InventoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  findVariantWithInventory(variantId: string) {
    return this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: {
        inventory: true
      }
    });
  }

  async upsertInventory(variantId: string, stockOnHand: number, stockReserved: number) {
    return this.prisma.inventory.upsert({
      where: { variantId },
      update: {
        stockOnHand,
        stockReserved
      },
      create: {
        variantId,
        stockOnHand,
        stockReserved
      }
    });
  }
}
