import { Injectable } from "@nestjs/common";
import { CartStatus, ProductStatus, VariantStatus } from "@prisma/client";
import { PrismaService } from "../../../common/db/prisma.service";

@Injectable()
export class CartsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveCart(userId: string) {
    return this.prisma.cart.findFirst({
      where: {
        userId,
        status: CartStatus.ACTIVE
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  select: {
                    title: true,
                    vendorId: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  }

  async getOrCreateActiveCart(userId: string) {
    const existing = await this.findActiveCart(userId);
    if (existing) {
      return existing;
    }

    return this.prisma.cart.create({
      data: {
        userId,
        status: CartStatus.ACTIVE
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  select: {
                    title: true,
                    vendorId: true
                  }
                }
              }
            }
          }
        }
      }
    });
  }

  findActiveSellableVariant(variantId: string) {
    return this.prisma.productVariant.findFirst({
      where: {
        id: variantId,
        status: VariantStatus.ACTIVE,
        product: {
          status: ProductStatus.ACTIVE
        }
      },
      include: {
        product: {
          select: {
            title: true,
            vendorId: true
          }
        }
      }
    });
  }

  upsertCartItem(input: {
    cartId: string;
    variantId: string;
    qty: number;
    unitPriceCents: bigint;
  }) {
    return this.prisma.cartItem.upsert({
      where: {
        cartId_variantId: {
          cartId: input.cartId,
          variantId: input.variantId
        }
      },
      create: {
        cartId: input.cartId,
        variantId: input.variantId,
        qty: input.qty,
        unitPriceCents: input.unitPriceCents
      },
      update: {
        qty: input.qty,
        unitPriceCents: input.unitPriceCents
      }
    });
  }

  removeCartItem(cartId: string, variantId: string) {
    return this.prisma.cartItem.deleteMany({
      where: {
        cartId,
        variantId
      }
    });
  }
}
