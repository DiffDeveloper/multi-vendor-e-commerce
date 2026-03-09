import { Injectable, NotFoundException } from "@nestjs/common";
import { AuthUser } from "../../../common/types/auth-user.type";
import { UpsertCartItemDto } from "../dto/upsert-cart-item.dto";
import { CartsRepository } from "../repositories/carts.repository";

@Injectable()
export class CartsService {
  constructor(private readonly repository: CartsRepository) {}

  async getMyCart(user: AuthUser) {
    const cart = await this.repository.getOrCreateActiveCart(user.id);
    return this.toCartResponse(cart);
  }

  async upsertItem(user: AuthUser, variantId: string, input: UpsertCartItemDto) {
    const variant = await this.repository.findActiveSellableVariant(variantId);
    if (!variant) {
      throw new NotFoundException("Variant not found or unavailable");
    }

    const cart = await this.repository.getOrCreateActiveCart(user.id);
    await this.repository.upsertCartItem({
      cartId: cart.id,
      variantId: variant.id,
      qty: input.qty,
      unitPriceCents: variant.priceCents
    });

    const updatedCart = await this.repository.findActiveCart(user.id);
    if (!updatedCart) {
      throw new NotFoundException("Active cart not found");
    }

    return this.toCartResponse(updatedCart);
  }

  async removeItem(user: AuthUser, variantId: string) {
    const cart = await this.repository.getOrCreateActiveCart(user.id);
    await this.repository.removeCartItem(cart.id, variantId);
    const updatedCart = await this.repository.findActiveCart(user.id);
    if (!updatedCart) {
      throw new NotFoundException("Active cart not found");
    }
    return this.toCartResponse(updatedCart);
  }

  private toCartResponse(cart: Awaited<ReturnType<CartsRepository["getOrCreateActiveCart"]>>) {
    const items = cart.items.map((item) => {
      const lineTotalCents = item.unitPriceCents * BigInt(item.qty);

      return {
        variantId: item.variantId,
        productTitle: item.variant.product.title,
        vendorId: item.variant.product.vendorId,
        sku: item.variant.sku,
        qty: item.qty,
        unitPriceCents: item.unitPriceCents.toString(),
        lineTotalCents: lineTotalCents.toString()
      };
    });

    const subtotal = items.reduce((acc, item) => acc + BigInt(item.lineTotalCents), 0n);

    return {
      id: cart.id,
      status: cart.status,
      items,
      subtotalCents: subtotal.toString(),
      currency: "THB"
    };
  }
}
