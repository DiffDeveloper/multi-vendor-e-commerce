import assert from "node:assert/strict";
import { test } from "node:test";
import { ForbiddenException } from "@nestjs/common";
import { Role } from "../src/common/types/role.enum";
import { VendorAccessService } from "../src/modules/vendors/services/vendor-access.service";

test("admin can manage any vendor", async () => {
  const service = new VendorAccessService({
    findManagedVendor: async () => null,
  } as never);

  await assert.doesNotReject(async () => {
    await service.assertCanManageVendor("vendor-id", {
      id: "admin-user",
      roles: [Role.ADMIN],
    });
  });
});

test("user without vendor role is rejected", async () => {
  const service = new VendorAccessService({
    findManagedVendor: async () => null,
  } as never);

  await assert.rejects(
    async () => {
      await service.assertCanManageVendor("vendor-id", {
        id: "customer-user",
        roles: [Role.CUSTOMER],
      });
    },
    (error: unknown) => {
      assert.ok(error instanceof ForbiddenException);
      return true;
    },
  );
});

test("vendor with non-active vendor status is rejected", async () => {
  const service = new VendorAccessService({
    findManagedVendor: async () => ({ id: "vendor-id", status: "REJECTED" }),
  } as never);

  await assert.rejects(
    async () => {
      await service.assertCanManageVendor("vendor-id", {
        id: "vendor-user",
        roles: [Role.VENDOR],
      });
    },
    (error: unknown) => {
      assert.ok(error instanceof ForbiddenException);
      return true;
    },
  );
});
