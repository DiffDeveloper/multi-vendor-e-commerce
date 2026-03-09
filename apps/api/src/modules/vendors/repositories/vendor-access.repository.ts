import { Injectable } from "@nestjs/common";
import { OrderPaymentStatus, Prisma } from "@prisma/client";
import { PrismaService } from "../../../common/db/prisma.service";

@Injectable()
export class VendorAccessRepository {
  constructor(private readonly prisma: PrismaService) {}

  findManagedVendor(vendorId: string, userId: string) {
    return this.prisma.vendor.findFirst({
      where: {
        id: vendorId,
        OR: [{ ownerUserId: userId }, { members: { some: { userId } } }],
      },
      select: {
        id: true,
        status: true,
      },
    });
  }

  findVendorApplicationByOwnerUserId(ownerUserId: string) {
    return this.prisma.vendor.findUnique({
      where: {
        ownerUserId,
      },
      select: {
        id: true,
        ownerUserId: true,
        name: true,
        slug: true,
        status: true,
        rejectionReason: true,
        reapplyAvailableAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  findVendorBySlug(slug: string) {
    return this.prisma.vendor.findUnique({
      where: { slug },
      select: {
        id: true,
        ownerUserId: true,
      },
    });
  }

  createVendorApplication(input: {
    ownerUserId: string;
    name: string;
    slug: string;
  }) {
    return this.prisma.vendor.create({
      data: {
        ownerUserId: input.ownerUserId,
        name: input.name,
        slug: input.slug,
      },
      select: {
        id: true,
        ownerUserId: true,
        name: true,
        slug: true,
        status: true,
        rejectionReason: true,
        reapplyAvailableAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  updateVendorApplication(vendorId: string, data: Prisma.VendorUpdateInput) {
    return this.prisma.vendor.update({
      where: { id: vendorId },
      data,
      select: {
        id: true,
        ownerUserId: true,
        name: true,
        slug: true,
        status: true,
        rejectionReason: true,
        reapplyAvailableAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  listManagedVendors(userId: string) {
    return this.prisma.vendor.findMany({
      where: {
        OR: [{ ownerUserId: userId }, { members: { some: { userId } } }],
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });
  }

  countVendorProducts(vendorId: string) {
    return this.prisma.product.count({
      where: {
        vendorId,
      },
    });
  }

  countLowStockVariants(vendorId: string, threshold: number) {
    return this.prisma.productVariant.count({
      where: {
        vendorId,
        inventory: {
          is: {
            stockOnHand: {
              lte: threshold,
            },
          },
        },
      },
    });
  }

  countPendingOrderGroups(vendorId: string) {
    return this.prisma.orderGroup.count({
      where: {
        vendorId,
        fulfillmentStatus: "UNFULFILLED",
      },
    });
  }

  async sumPaidRevenueCents(vendorId: string) {
    const groups = await this.prisma.orderGroup.findMany({
      where: {
        vendorId,
        order: {
          paymentStatus: OrderPaymentStatus.PAID,
        },
      },
      select: {
        groupTotalCents: true,
      },
    });

    return groups.reduce((acc, group) => acc + group.groupTotalCents, 0n);
  }
}
