import { Injectable } from "@nestjs/common";
import {
  Prisma,
  ProductStatus,
  VariantStatus,
  VendorStatus,
} from "@prisma/client";
import { PrismaService } from "../../../common/db/prisma.service";

@Injectable()
export class CatalogRepository {
  constructor(private readonly prisma: PrismaService) {}

  createProduct(input: {
    vendorId: string;
    title: string;
    description?: string;
    status?: ProductStatus;
  }) {
    return this.prisma.product.create({
      data: {
        vendorId: input.vendorId,
        title: input.title,
        description: input.description,
        status: input.status,
      },
    });
  }

  findProductById(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
    });
  }

  listVendorProducts(vendorId: string) {
    return this.prisma.product.findMany({
      where: {
        vendorId,
      },
      select: {
        id: true,
        vendorId: true,
        title: true,
        description: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        variants: {
          select: {
            id: true,
            sku: true,
            priceCents: true,
            currency: true,
            status: true,
            attributes: true,
            inventory: {
              select: {
                stockOnHand: true,
                stockReserved: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
        images: {
          select: {
            id: true,
            url: true,
            sortOrder: true,
            createdAt: true,
          },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  findVendorProductById(vendorId: string, productId: string) {
    return this.prisma.product.findFirst({
      where: {
        id: productId,
        vendorId,
      },
      select: {
        id: true,
        vendorId: true,
        title: true,
        description: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        variants: {
          select: {
            id: true,
            sku: true,
            priceCents: true,
            currency: true,
            status: true,
            attributes: true,
            inventory: {
              select: {
                stockOnHand: true,
                stockReserved: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
        images: {
          select: {
            id: true,
            url: true,
            sortOrder: true,
            createdAt: true,
          },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
      },
    });
  }

  listPublicProducts(limit = 40) {
    return this.prisma.product.findMany({
      where: {
        status: ProductStatus.ACTIVE,
        vendor: {
          status: VendorStatus.ACTIVE,
        },
      },
      select: {
        id: true,
        vendorId: true,
        title: true,
        description: true,
        createdAt: true,
        images: {
          select: {
            id: true,
            url: true,
            sortOrder: true,
            createdAt: true,
          },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
        variants: {
          where: {
            status: VariantStatus.ACTIVE,
          },
          select: {
            id: true,
            sku: true,
            priceCents: true,
            currency: true,
            status: true,
            inventory: {
              select: {
                stockOnHand: true,
                stockReserved: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
    });
  }

  findPublicProductById(productId: string) {
    return this.prisma.product.findFirst({
      where: {
        id: productId,
        status: ProductStatus.ACTIVE,
        vendor: {
          status: VendorStatus.ACTIVE,
        },
      },
      select: {
        id: true,
        vendorId: true,
        title: true,
        description: true,
        createdAt: true,
        images: {
          select: {
            id: true,
            url: true,
            sortOrder: true,
            createdAt: true,
          },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
        variants: {
          where: {
            status: VariantStatus.ACTIVE,
          },
          select: {
            id: true,
            sku: true,
            priceCents: true,
            currency: true,
            status: true,
            inventory: {
              select: {
                stockOnHand: true,
                stockReserved: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });
  }

  updateProduct(id: string, data: Prisma.ProductUpdateInput) {
    return this.prisma.product.update({
      where: { id },
      data,
    });
  }

  getNextProductImageSortOrder(productId: string) {
    return this.prisma.productImage
      .aggregate({
        where: { productId },
        _max: { sortOrder: true },
      })
      .then((result) => (result._max.sortOrder ?? -1) + 1);
  }

  createProductImage(input: {
    productId: string;
    url: string;
    sortOrder: number;
  }) {
    return this.prisma.productImage.create({
      data: {
        productId: input.productId,
        url: input.url,
        sortOrder: input.sortOrder,
      },
    });
  }

  findProductImageById(imageId: string) {
    return this.prisma.productImage.findUnique({
      where: { id: imageId },
    });
  }

  deleteProductImage(imageId: string) {
    return this.prisma.productImage.delete({
      where: { id: imageId },
    });
  }

  listProductImagesByIds(productId: string, imageIds: string[]) {
    return this.prisma.productImage.findMany({
      where: {
        productId,
        id: { in: imageIds },
      },
      select: { id: true },
    });
  }

  reorderProductImages(productId: string, imageIds: string[]) {
    return this.prisma.$transaction(
      imageIds.map((imageId, index) =>
        this.prisma.productImage.updateMany({
          where: {
            id: imageId,
            productId,
          },
          data: {
            sortOrder: index,
          },
        }),
      ),
    );
  }

  createVariant(input: {
    productId: string;
    vendorId: string;
    sku: string;
    priceCents: bigint;
    attributes?: Prisma.InputJsonValue;
    status?: VariantStatus;
  }) {
    return this.prisma.productVariant.create({
      data: {
        productId: input.productId,
        vendorId: input.vendorId,
        sku: input.sku,
        priceCents: input.priceCents,
        currency: "THB",
        attributes: input.attributes,
        status: input.status,
      },
    });
  }

  findVariantById(id: string) {
    return this.prisma.productVariant.findUnique({
      where: { id },
    });
  }

  updateVariant(id: string, data: Prisma.ProductVariantUpdateInput) {
    return this.prisma.productVariant.update({
      where: { id },
      data,
    });
  }
}
