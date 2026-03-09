import { Injectable } from "@nestjs/common";
import {
  ProductStatus,
  RoleName,
  VendorStatus,
  WebhookProcessingStatus,
} from "@prisma/client";
import { PrismaService } from "../../../common/db/prisma.service";

@Injectable()
export class AdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  getDashboardCounts(startOfDay: Date) {
    return Promise.all([
      this.prisma.vendor.count({
        where: { status: VendorStatus.PENDING_REVIEW },
      }),
      this.prisma.product.count({
        where: { status: ProductStatus.DRAFT },
      }),
      this.prisma.stripeWebhookEvent.count({
        where: { processingStatus: WebhookProcessingStatus.FAILED },
      }),
      this.prisma.order.count({
        where: {
          placedAt: {
            gte: startOfDay,
          },
        },
      }),
    ]);
  }

  listVendors(limit = 100) {
    return this.prisma.vendor.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        rejectionReason: true,
        reapplyAvailableAt: true,
        createdAt: true,
        owner: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        _count: {
          select: {
            products: true,
            members: true,
            orderGroups: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
    });
  }

  updateVendorStatus(vendorId: string, status: VendorStatus) {
    return this.prisma.vendor.update({
      where: { id: vendorId },
      data: {
        status,
        ...(status === VendorStatus.ACTIVE
          ? {
              rejectionReason: null,
              reapplyAvailableAt: null,
            }
          : {}),
      },
      select: {
        id: true,
        status: true,
        rejectionReason: true,
        reapplyAvailableAt: true,
        updatedAt: true,
      },
    });
  }

  findVendorByIdForReview(vendorId: string) {
    return this.prisma.vendor.findUnique({
      where: { id: vendorId },
      select: {
        id: true,
        ownerUserId: true,
        status: true,
      },
    });
  }

  approveVendorApplication(vendorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const vendor = await tx.vendor.update({
        where: { id: vendorId },
        data: {
          status: VendorStatus.ACTIVE,
          rejectionReason: null,
          reapplyAvailableAt: null,
        },
        select: {
          id: true,
          ownerUserId: true,
          status: true,
          rejectionReason: true,
          reapplyAvailableAt: true,
          updatedAt: true,
        },
      });

      const vendorRole = await tx.role.findUniqueOrThrow({
        where: {
          name: RoleName.VENDOR,
        },
        select: {
          id: true,
        },
      });

      await tx.userRole.upsert({
        where: {
          userId_roleId: {
            userId: vendor.ownerUserId,
            roleId: vendorRole.id,
          },
        },
        update: {},
        create: {
          userId: vendor.ownerUserId,
          roleId: vendorRole.id,
        },
      });

      return vendor;
    });
  }

  rejectVendorApplication(
    vendorId: string,
    rejectionReason: string,
    reapplyAvailableAt: Date,
  ) {
    return this.prisma.vendor.update({
      where: { id: vendorId },
      data: {
        status: VendorStatus.REJECTED,
        rejectionReason,
        reapplyAvailableAt,
      },
      select: {
        id: true,
        status: true,
        rejectionReason: true,
        reapplyAvailableAt: true,
        updatedAt: true,
      },
    });
  }

  listProducts(limit = 120) {
    return this.prisma.product.findMany({
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        vendor: {
          select: {
            id: true,
            name: true,
            slug: true,
            status: true,
          },
        },
        _count: {
          select: {
            variants: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
    });
  }

  updateProductStatus(productId: string, status: ProductStatus) {
    return this.prisma.product.update({
      where: { id: productId },
      data: { status },
      select: {
        id: true,
        status: true,
        updatedAt: true,
      },
    });
  }

  listWebhookEvents(limit = 100) {
    return this.prisma.stripeWebhookEvent.findMany({
      select: {
        id: true,
        stripeEventId: true,
        type: true,
        signatureVerified: true,
        processingStatus: true,
        processingError: true,
        receivedAt: true,
        processedAt: true,
      },
      orderBy: {
        receivedAt: "desc",
      },
      take: limit,
    });
  }

  listAuditLogs(limit = 100) {
    return this.prisma.auditLog.findMany({
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        createdAt: true,
        actor: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
    });
  }
}
