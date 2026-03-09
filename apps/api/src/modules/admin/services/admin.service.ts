import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ProductStatus, VendorStatus } from "@prisma/client";
import {
  ReviewVendorApplicationDto,
  VendorRejectionPrimaryReason,
  VendorReviewDecision,
} from "../dto/review-vendor-application.dto";
import { AdminRepository } from "../repositories/admin.repository";

const VENDOR_REAPPLY_COOLDOWN_DAYS = 14;

const REJECTION_REASON_LABELS: Record<VendorRejectionPrimaryReason, string> = {
  [VendorRejectionPrimaryReason.INCOMPLETE_BUSINESS_INFORMATION]:
    "Incomplete business information",
  [VendorRejectionPrimaryReason.POLICY_COMPLIANCE_MISMATCH]:
    "Policy/compliance mismatch",
  [VendorRejectionPrimaryReason.INSUFFICIENT_STORE_DETAILS]:
    "Insufficient store details",
  [VendorRejectionPrimaryReason.DUPLICATE_OR_EXISTING_APPLICATION]:
    "Duplicate or existing application",
  [VendorRejectionPrimaryReason.OTHER]: "Other",
};

@Injectable()
export class AdminService {
  constructor(private readonly repository: AdminRepository) {}

  async getDashboard() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [pendingVendorReviews, draftProducts, webhookFailures, ordersToday] =
      await this.repository.getDashboardCounts(startOfDay);

    return {
      pendingVendorReviews,
      draftProducts,
      webhookFailures,
      ordersToday,
    };
  }

  async listVendors() {
    const vendors = await this.repository.listVendors();
    return vendors.map((vendor) => ({
      id: vendor.id,
      name: vendor.name,
      slug: vendor.slug,
      status: vendor.status,
      rejectionReason: vendor.rejectionReason,
      reapplyAvailableAt: vendor.reapplyAvailableAt
        ? vendor.reapplyAvailableAt.toISOString()
        : null,
      createdAt: vendor.createdAt.toISOString(),
      owner: vendor.owner,
      productCount: vendor._count.products,
      memberCount: vendor._count.members,
      orderGroupCount: vendor._count.orderGroups,
    }));
  }

  updateVendorStatus(vendorId: string, status: VendorStatus) {
    return this.repository.updateVendorStatus(vendorId, status);
  }

  async reviewVendorApplication(
    vendorId: string,
    input: ReviewVendorApplicationDto,
  ) {
    const vendor = await this.repository.findVendorByIdForReview(vendorId);
    if (!vendor) {
      throw new NotFoundException("Vendor not found");
    }

    if (input.decision === VendorReviewDecision.APPROVE) {
      if (vendor.status === VendorStatus.ACTIVE) {
        throw new ConflictException("Vendor is already approved");
      }

      const approvedVendor = await this.repository.approveVendorApplication(
        vendor.id,
      );
      return {
        id: approvedVendor.id,
        status: approvedVendor.status,
        rejectionReason: approvedVendor.rejectionReason,
        reapplyAvailableAt: approvedVendor.reapplyAvailableAt
          ? approvedVendor.reapplyAvailableAt.toISOString()
          : null,
        updatedAt: approvedVendor.updatedAt.toISOString(),
      };
    }

    if (vendor.status === VendorStatus.ACTIVE) {
      throw new ConflictException("Use suspend action for active vendors");
    }

    const primaryReason = input.primaryReason;
    const whatToFix = input.whatToFix?.trim();
    if (!primaryReason || !whatToFix) {
      throw new ConflictException(
        "Reject decision requires reason and fix guidance",
      );
    }

    const rejectionReason = this.composeRejectionReason(
      primaryReason,
      whatToFix,
      input.note,
    );

    const rejectedVendor = await this.repository.rejectVendorApplication(
      vendor.id,
      rejectionReason,
      this.getReapplyAvailableAt(),
    );

    return {
      id: rejectedVendor.id,
      status: rejectedVendor.status,
      rejectionReason: rejectedVendor.rejectionReason,
      reapplyAvailableAt: rejectedVendor.reapplyAvailableAt
        ? rejectedVendor.reapplyAvailableAt.toISOString()
        : null,
      updatedAt: rejectedVendor.updatedAt.toISOString(),
    };
  }

  async listProducts() {
    const products = await this.repository.listProducts();
    return products.map((product) => ({
      id: product.id,
      title: product.title,
      status: product.status,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      vendor: product.vendor,
      variantCount: product._count.variants,
    }));
  }

  updateProductStatus(productId: string, status: ProductStatus) {
    return this.repository.updateProductStatus(productId, status);
  }

  async listWebhookEvents() {
    const events = await this.repository.listWebhookEvents();
    return events.map((event) => ({
      ...event,
      receivedAt: event.receivedAt.toISOString(),
      processedAt: event.processedAt ? event.processedAt.toISOString() : null,
    }));
  }

  async listAuditLogs() {
    const logs = await this.repository.listAuditLogs();
    return logs.map((log) => ({
      ...log,
      createdAt: log.createdAt.toISOString(),
    }));
  }

  private getReapplyAvailableAt(fromDate = new Date()) {
    const result = new Date(fromDate);
    result.setDate(result.getDate() + VENDOR_REAPPLY_COOLDOWN_DAYS);
    return result;
  }

  private composeRejectionReason(
    primaryReason: VendorRejectionPrimaryReason,
    whatToFix: string,
    note?: string,
  ) {
    const lines = [
      `Reason: ${REJECTION_REASON_LABELS[primaryReason]}`,
      `What to fix: ${whatToFix}`,
    ];

    const optionalNote = note?.trim();
    if (optionalNote) {
      lines.push(`Note: ${optionalNote}`);
    }

    return lines.join("\n");
  }
}
