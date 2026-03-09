import assert from "node:assert/strict";
import { test } from "node:test";
import { ConflictException } from "@nestjs/common";
import { Role } from "../src/common/types/role.enum";
import { VendorAccessService } from "../src/modules/vendors/services/vendor-access.service";

const applicantUser = {
  id: "customer-1",
  roles: [Role.CUSTOMER],
};

test("applyForVendor creates new vendor application", async () => {
  const service = new VendorAccessService({
    findVendorApplicationByOwnerUserId: async () => null,
    findVendorBySlug: async () => null,
    createVendorApplication: async (input: {
      ownerUserId: string;
      name: string;
      slug: string;
    }) => ({
      id: "vendor-1",
      ownerUserId: input.ownerUserId,
      name: input.name,
      slug: input.slug,
      status: "PENDING_REVIEW",
      rejectionReason: null,
      reapplyAvailableAt: null,
      createdAt: new Date("2026-03-05T00:00:00.000Z"),
      updatedAt: new Date("2026-03-05T00:00:00.000Z"),
    }),
  } as never);

  const result = await service.applyForVendor(
    {
      storeName: "Diff Bags",
      storeSlug: "diff-bags",
      policyAccepted: true,
    },
    applicantUser,
  );

  assert.equal(result.status, "PENDING_REVIEW");
  assert.equal(result.slug, "diff-bags");
});

test("reapplyForVendor blocks before cooldown unlock", async () => {
  const service = new VendorAccessService({
    findVendorApplicationByOwnerUserId: async () => ({
      id: "vendor-1",
      ownerUserId: "customer-1",
      name: "Diff Bags",
      slug: "diff-bags",
      status: "REJECTED",
      rejectionReason: "Reason: Incomplete business information",
      reapplyAvailableAt: new Date(Date.now() + 60 * 60 * 1000),
      createdAt: new Date("2026-03-05T00:00:00.000Z"),
      updatedAt: new Date("2026-03-05T00:00:00.000Z"),
    }),
  } as never);

  await assert.rejects(
    async () => {
      await service.reapplyForVendor(
        {
          storeName: "Diff Bags Updated",
          storeSlug: "diff-bags-updated",
          policyAccepted: true,
        },
        applicantUser,
      );
    },
    (error: unknown) => {
      assert.ok(error instanceof ConflictException);
      return true;
    },
  );
});
