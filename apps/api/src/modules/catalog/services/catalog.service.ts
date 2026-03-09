import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AuthUser } from "../../../common/types/auth-user.type";
import { VendorAccessService } from "../../vendors/services/vendor-access.service";
import { CreateProductDto } from "../dto/create-product.dto";
import { CreateProductImageDto } from "../dto/create-product-image.dto";
import { CreateVariantDto } from "../dto/create-variant.dto";
import { ReorderProductImagesDto } from "../dto/reorder-product-images.dto";
import { UpdateProductDto } from "../dto/update-product.dto";
import { UpdateVariantDto } from "../dto/update-variant.dto";
import { CatalogRepository } from "../repositories/catalog.repository";

@Injectable()
export class CatalogService {
  constructor(
    private readonly repository: CatalogRepository,
    private readonly vendorAccessService: VendorAccessService,
  ) {}

  async createProduct(input: CreateProductDto, user: AuthUser) {
    await this.vendorAccessService.assertCanManageVendor(input.vendorId, user);

    const product = await this.repository.createProduct({
      vendorId: input.vendorId,
      title: input.title.trim(),
      description: input.description?.trim(),
    });

    return product;
  }

  async listPublicProducts() {
    const products = await this.repository.listPublicProducts();
    return products.map((product) => this.toPublicProductResponse(product));
  }

  async getPublicProductById(productId: string) {
    const product = await this.repository.findPublicProductById(productId);
    if (!product) {
      throw new NotFoundException("Product not found");
    }

    return this.toPublicProductResponse(product);
  }

  async listVendorProducts(vendorId: string, user: AuthUser) {
    await this.vendorAccessService.assertCanManageVendor(vendorId, user);
    const products = await this.repository.listVendorProducts(vendorId);
    return products.map((product) => this.toVendorProductResponse(product));
  }

  async getVendorProductById(
    vendorId: string,
    productId: string,
    user: AuthUser,
  ) {
    await this.vendorAccessService.assertCanManageVendor(vendorId, user);
    const product = await this.repository.findVendorProductById(
      vendorId,
      productId,
    );
    if (!product) {
      throw new NotFoundException("Product not found");
    }

    return this.toVendorProductResponse(product);
  }

  async updateProduct(
    productId: string,
    input: UpdateProductDto,
    user: AuthUser,
  ) {
    const product = await this.repository.findProductById(productId);
    if (!product) {
      throw new NotFoundException("Product not found");
    }

    await this.vendorAccessService.assertCanManageVendor(
      product.vendorId,
      user,
    );

    return this.repository.updateProduct(product.id, {
      title: input.title?.trim(),
      description: input.description?.trim(),
      status: input.status,
    });
  }

  async createProductImage(
    productId: string,
    input: CreateProductImageDto,
    user: AuthUser,
  ) {
    const product = await this.repository.findProductById(productId);
    if (!product) {
      throw new NotFoundException("Product not found");
    }

    await this.vendorAccessService.assertCanManageVendor(
      product.vendorId,
      user,
    );

    const sortOrder =
      input.sortOrder ??
      (await this.repository.getNextProductImageSortOrder(product.id));

    const image = await this.repository.createProductImage({
      productId: product.id,
      url: input.url.trim(),
      sortOrder,
    });

    return {
      id: image.id,
      url: image.url,
      sortOrder: image.sortOrder,
      createdAt: image.createdAt.toISOString(),
    };
  }

  async reorderProductImages(
    productId: string,
    input: ReorderProductImagesDto,
    user: AuthUser,
  ) {
    const product = await this.repository.findProductById(productId);
    if (!product) {
      throw new NotFoundException("Product not found");
    }

    await this.vendorAccessService.assertCanManageVendor(
      product.vendorId,
      user,
    );

    const uniqueImageIds = Array.from(new Set(input.imageIds));
    if (uniqueImageIds.length !== input.imageIds.length) {
      throw new BadRequestException("Image list must not contain duplicates");
    }

    const images = await this.repository.listProductImagesByIds(
      product.id,
      uniqueImageIds,
    );
    if (images.length !== uniqueImageIds.length) {
      throw new NotFoundException(
        "One or more images not found on this product",
      );
    }

    await this.repository.reorderProductImages(product.id, uniqueImageIds);
    return {
      productId: product.id,
      imageIds: uniqueImageIds,
    };
  }

  async deleteProductImage(productId: string, imageId: string, user: AuthUser) {
    const product = await this.repository.findProductById(productId);
    if (!product) {
      throw new NotFoundException("Product not found");
    }

    await this.vendorAccessService.assertCanManageVendor(
      product.vendorId,
      user,
    );

    const image = await this.repository.findProductImageById(imageId);
    if (!image || image.productId !== product.id) {
      throw new NotFoundException("Image not found");
    }

    await this.repository.deleteProductImage(image.id);
    return {
      id: image.id,
      deleted: true,
    };
  }

  async createVariant(
    productId: string,
    input: CreateVariantDto,
    user: AuthUser,
  ) {
    const product = await this.repository.findProductById(productId);
    if (!product) {
      throw new NotFoundException("Product not found");
    }

    await this.vendorAccessService.assertCanManageVendor(
      product.vendorId,
      user,
    );

    try {
      const variant = await this.repository.createVariant({
        productId: product.id,
        vendorId: product.vendorId,
        sku: input.sku.trim(),
        priceCents: BigInt(input.priceCents),
        attributes: input.attributes as Prisma.InputJsonValue | undefined,
        status: input.status,
      });

      return {
        ...variant,
        priceCents: variant.priceCents.toString(),
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException("Variant SKU must be unique per vendor");
      }

      throw error;
    }
  }

  async updateVariant(
    variantId: string,
    input: UpdateVariantDto,
    user: AuthUser,
  ) {
    const variant = await this.repository.findVariantById(variantId);
    if (!variant) {
      throw new NotFoundException("Variant not found");
    }

    await this.vendorAccessService.assertCanManageVendor(
      variant.vendorId,
      user,
    );

    try {
      const updatedVariant = await this.repository.updateVariant(variant.id, {
        sku: input.sku?.trim(),
        priceCents:
          input.priceCents === undefined ? undefined : BigInt(input.priceCents),
        attributes: input.attributes as Prisma.InputJsonValue | undefined,
        status: input.status,
      });

      return {
        ...updatedVariant,
        priceCents: updatedVariant.priceCents.toString(),
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException("Variant SKU must be unique per vendor");
      }

      throw error;
    }
  }

  private toPublicProductResponse(
    product: Awaited<
      ReturnType<CatalogRepository["listPublicProducts"]>
    >[number],
  ) {
    return {
      id: product.id,
      vendorId: product.vendorId,
      title: product.title,
      description: product.description,
      createdAt: product.createdAt.toISOString(),
      images: product.images.map((image) => ({
        id: image.id,
        url: image.url,
        sortOrder: image.sortOrder,
        createdAt: image.createdAt.toISOString(),
      })),
      variants: product.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        priceCents: variant.priceCents.toString(),
        currency: variant.currency,
        status: variant.status,
        inventory: variant.inventory
          ? {
              stockOnHand: variant.inventory.stockOnHand,
              stockReserved: variant.inventory.stockReserved,
              stockAvailable: Math.max(
                variant.inventory.stockOnHand - variant.inventory.stockReserved,
                0,
              ),
            }
          : {
              stockOnHand: 0,
              stockReserved: 0,
              stockAvailable: 0,
            },
      })),
    };
  }

  private toVendorProductResponse(
    product: Awaited<
      ReturnType<CatalogRepository["listVendorProducts"]>
    >[number],
  ) {
    return {
      id: product.id,
      vendorId: product.vendorId,
      title: product.title,
      description: product.description,
      status: product.status,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      variants: product.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        priceCents: variant.priceCents.toString(),
        currency: variant.currency,
        status: variant.status,
        attributes: variant.attributes ?? null,
        inventory: variant.inventory
          ? {
              stockOnHand: variant.inventory.stockOnHand,
              stockReserved: variant.inventory.stockReserved,
              stockAvailable: Math.max(
                variant.inventory.stockOnHand - variant.inventory.stockReserved,
                0,
              ),
            }
          : {
              stockOnHand: 0,
              stockReserved: 0,
              stockAvailable: 0,
            },
      })),
      images: product.images.map((image) => ({
        id: image.id,
        url: image.url,
        sortOrder: image.sortOrder,
        createdAt: image.createdAt.toISOString(),
      })),
    };
  }
}
