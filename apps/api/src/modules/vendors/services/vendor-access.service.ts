import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { VendorStatus } from "@prisma/client";
import { AuthUser } from "../../../common/types/auth-user.type";
import { Role } from "../../../common/types/role.enum";
import { ApplyVendorDto } from "../dto/apply-vendor.dto";
import { VendorAccessRepository } from "../repositories/vendor-access.repository";

const REAPPLY_COOLDOWN_DAYS = 14;

@Injectable()
export class VendorAccessService {
  constructor(private readonly repository: VendorAccessRepository) {}

  async assertCanManageVendor(vendorId: string, user: AuthUser) {
    if (user.roles.includes(Role.ADMIN)) {
      return;
    }

    if (!user.roles.includes(Role.VENDOR)) {
      throw new ForbiddenException("Vendor role required");
    }

    const managedVendor = await this.repository.findManagedVendor(
      vendorId,
      user.id,
    );
    if (!managedVendor) {
      throw new ForbiddenException("You cannot manage this vendor");
    }

    if (managedVendor.status !== VendorStatus.ACTIVE) {
      throw new ForbiddenException("Vendor account is not active");
    }
  }

  async applyForVendor(input: ApplyVendorDto, user: AuthUser) {
    const existingApplication =
      await this.repository.findVendorApplicationByOwnerUserId(user.id);

    if (existingApplication) {
      if (existingApplication.status === VendorStatus.ACTIVE) {
        throw new ConflictException(
          "You already have an active vendor account",
        );
      }

      if (existingApplication.status === VendorStatus.PENDING_REVIEW) {
        throw new ConflictException(
          "Your vendor application is already under review",
        );
      }

      if (
        existingApplication.status === VendorStatus.REJECTED &&
        existingApplication.reapplyAvailableAt &&
        existingApplication.reapplyAvailableAt.getTime() > Date.now()
      ) {
        throw new ConflictException(
          `Reapply available on ${existingApplication.reapplyAvailableAt.toISOString()}`,
        );
      }

      throw new ConflictException("Vendor application already exists");
    }

    const normalizedSlug = this.normalizeSlug(input.storeSlug);
    const slugOwner = await this.repository.findVendorBySlug(normalizedSlug);
    if (slugOwner) {
      throw new ConflictException("Store slug is already in use");
    }

    const vendor = await this.repository.createVendorApplication({
      ownerUserId: user.id,
      name: input.storeName.trim(),
      slug: normalizedSlug,
    });

    return this.toApplicationResponse(vendor);
  }

  async getMyApplication(user: AuthUser) {
    const vendor = await this.repository.findVendorApplicationByOwnerUserId(
      user.id,
    );
    return vendor ? this.toApplicationResponse(vendor) : null;
  }

  async reapplyForVendor(input: ApplyVendorDto, user: AuthUser) {
    const existingApplication =
      await this.repository.findVendorApplicationByOwnerUserId(user.id);

    if (!existingApplication) {
      throw new NotFoundException("Vendor application not found");
    }

    if (existingApplication.status !== VendorStatus.REJECTED) {
      throw new ConflictException("Current application cannot be reapplied");
    }

    if (
      existingApplication.reapplyAvailableAt &&
      existingApplication.reapplyAvailableAt.getTime() > Date.now()
    ) {
      throw new ConflictException(
        `Reapply available on ${existingApplication.reapplyAvailableAt.toISOString()}`,
      );
    }

    const normalizedSlug = this.normalizeSlug(input.storeSlug);
    const slugOwner = await this.repository.findVendorBySlug(normalizedSlug);
    if (slugOwner && slugOwner.ownerUserId !== user.id) {
      throw new ConflictException("Store slug is already in use");
    }

    const vendor = await this.repository.updateVendorApplication(
      existingApplication.id,
      {
        name: input.storeName.trim(),
        slug: normalizedSlug,
        status: VendorStatus.PENDING_REVIEW,
        rejectionReason: null,
        reapplyAvailableAt: null,
      },
    );

    return this.toApplicationResponse(vendor);
  }

  listMyVendors(user: AuthUser) {
    return this.repository.listManagedVendors(user.id);
  }

  async getVendorDashboard(vendorId: string, user: AuthUser) {
    await this.assertCanManageVendor(vendorId, user);

    const [productCount, lowStockCount, pendingOrderCount, revenueCents] =
      await Promise.all([
        this.repository.countVendorProducts(vendorId),
        this.repository.countLowStockVariants(vendorId, 5),
        this.repository.countPendingOrderGroups(vendorId),
        this.repository.sumPaidRevenueCents(vendorId),
      ]);

    return {
      vendorId,
      productCount,
      lowStockCount,
      pendingOrderCount,
      revenueCents: revenueCents.toString(),
      currency: "THB",
    };
  }

  getReapplyAvailableAt(fromDate = new Date()) {
    const result = new Date(fromDate);
    result.setDate(result.getDate() + REAPPLY_COOLDOWN_DAYS);
    return result;
  }

  private normalizeSlug(value: string) {
    return value.trim().toLowerCase();
  }

  private toApplicationResponse(vendor: {
    id: string;
    ownerUserId: string;
    name: string;
    slug: string;
    status: VendorStatus;
    rejectionReason: string | null;
    reapplyAvailableAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: vendor.id,
      name: vendor.name,
      slug: vendor.slug,
      status: vendor.status,
      rejectionReason: vendor.rejectionReason,
      reapplyAvailableAt: vendor.reapplyAvailableAt
        ? vendor.reapplyAvailableAt.toISOString()
        : null,
      createdAt: vendor.createdAt.toISOString(),
      updatedAt: vendor.updatedAt.toISOString(),
    };
  }
}
