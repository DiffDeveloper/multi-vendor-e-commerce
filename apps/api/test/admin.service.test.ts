import assert from "node:assert/strict";
import { test } from "node:test";
import {
  VendorRejectionPrimaryReason,
  VendorReviewDecision,
} from "../src/modules/admin/dto/review-vendor-application.dto";
import { AdminService } from "../src/modules/admin/services/admin.service";

test("getDashboard normalizes date to start of day", async () => {
  let capturedTimeParts: [number, number, number, number] | null = null;

  const service = new AdminService({
    getDashboardCounts: async (startOfDay: Date) => {
      capturedTimeParts = [
        startOfDay.getHours(),
        startOfDay.getMinutes(),
        startOfDay.getSeconds(),
        startOfDay.getMilliseconds(),
      ];
      return [3, 8, 1, 17];
    },
  } as never);

  const result = await service.getDashboard();

  assert.deepEqual(result, {
    pendingVendorReviews: 3,
    draftProducts: 8,
    webhookFailures: 1,
    ordersToday: 17,
  });

  assert.deepEqual(capturedTimeParts, [0, 0, 0, 0]);
});

test("listVendors maps counts and timestamps", async () => {
  const service = new AdminService({
    listVendors: async () => [
      {
        id: "vendor-1",
        name: "Tea House",
        slug: "tea-house",
        status: "ACTIVE",
        rejectionReason: null,
        reapplyAvailableAt: null,
        createdAt: new Date("2026-03-05T01:02:03.000Z"),
        owner: {
          id: "owner-1",
          email: "owner@example.com",
          name: "Owner",
        },
        _count: {
          products: 6,
          members: 2,
          orderGroups: 9,
        },
      },
    ],
  } as never);

  const result = await service.listVendors();

  assert.deepEqual(result, [
    {
      id: "vendor-1",
      name: "Tea House",
      slug: "tea-house",
      status: "ACTIVE",
      rejectionReason: null,
      reapplyAvailableAt: null,
      createdAt: "2026-03-05T01:02:03.000Z",
      owner: {
        id: "owner-1",
        email: "owner@example.com",
        name: "Owner",
      },
      productCount: 6,
      memberCount: 2,
      orderGroupCount: 9,
    },
  ]);
});

test("listWebhookEvents serializes optional processed timestamp", async () => {
  const service = new AdminService({
    listWebhookEvents: async () => [
      {
        id: "evt-row-1",
        stripeEventId: "evt_1",
        type: "payment_intent.succeeded",
        signatureVerified: true,
        processingStatus: "PROCESSED",
        processingError: null,
        receivedAt: new Date("2026-03-05T02:00:00.000Z"),
        processedAt: new Date("2026-03-05T02:00:03.000Z"),
      },
      {
        id: "evt-row-2",
        stripeEventId: "evt_2",
        type: "payment_intent.payment_failed",
        signatureVerified: true,
        processingStatus: "FAILED",
        processingError: "Card declined",
        receivedAt: new Date("2026-03-05T03:00:00.000Z"),
        processedAt: null,
      },
    ],
  } as never);

  const result = await service.listWebhookEvents();

  assert.equal(result[0]?.processedAt, "2026-03-05T02:00:03.000Z");
  assert.equal(result[1]?.processedAt, null);
});

test("reviewVendorApplication approves pending vendor", async () => {
  const service = new AdminService({
    findVendorByIdForReview: async () => ({
      id: "vendor-1",
      ownerUserId: "owner-1",
      status: "PENDING_REVIEW",
    }),
    approveVendorApplication: async () => ({
      id: "vendor-1",
      ownerUserId: "owner-1",
      status: "ACTIVE",
      rejectionReason: null,
      reapplyAvailableAt: null,
      updatedAt: new Date("2026-03-05T12:00:00.000Z"),
    }),
  } as never);

  const result = await service.reviewVendorApplication("vendor-1", {
    decision: VendorReviewDecision.APPROVE,
  });

  assert.deepEqual(result, {
    id: "vendor-1",
    status: "ACTIVE",
    rejectionReason: null,
    reapplyAvailableAt: null,
    updatedAt: "2026-03-05T12:00:00.000Z",
  });
});

test("reviewVendorApplication rejects with structured reason and cooldown", async () => {
  let capturedReason = "";
  let capturedReapplyAt: Date | null = null;

  const service = new AdminService({
    findVendorByIdForReview: async () => ({
      id: "vendor-2",
      ownerUserId: "owner-2",
      status: "PENDING_REVIEW",
    }),
    rejectVendorApplication: async (
      vendorId: string,
      rejectionReason: string,
      reapplyAvailableAt: Date,
    ) => {
      assert.equal(vendorId, "vendor-2");
      capturedReason = rejectionReason;
      capturedReapplyAt = reapplyAvailableAt;
      return {
        id: "vendor-2",
        status: "REJECTED",
        rejectionReason,
        reapplyAvailableAt,
        updatedAt: new Date("2026-03-05T12:00:00.000Z"),
      };
    },
  } as never);

  const result = await service.reviewVendorApplication("vendor-2", {
    decision: VendorReviewDecision.REJECT,
    primaryReason: VendorRejectionPrimaryReason.INSUFFICIENT_STORE_DETAILS,
    whatToFix:
      "Please provide clearer storefront description and policy links.",
    note: "Keep title and slug aligned with your brand.",
  });

  assert.ok(capturedReason.includes("Reason: Insufficient store details"));
  assert.ok(capturedReason.includes("What to fix:"));
  assert.ok(capturedReason.includes("Note:"));
  if (!capturedReapplyAt) {
    throw new Error("Expected cooldown timestamp to be captured");
  }
  const reapplyAt = capturedReapplyAt as Date;

  const now = Date.now();
  const minExpected = now + 13 * 24 * 60 * 60 * 1000;
  const maxExpected = now + 15 * 24 * 60 * 60 * 1000;
  assert.ok(reapplyAt.getTime() >= minExpected);
  assert.ok(reapplyAt.getTime() <= maxExpected);

  assert.equal(result.status, "REJECTED");
});
