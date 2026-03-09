import assert from "node:assert/strict";
import { test } from "node:test";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Role } from "../src/common/types/role.enum";
import { CatalogService } from "../src/modules/catalog/services/catalog.service";

const vendorUser = {
  id: "vendor-user",
  roles: [Role.VENDOR],
};

test("createProductImage uses next sort order when none provided", async () => {
  let receivedPayload: {
    productId: string;
    url: string;
    sortOrder: number;
  } | null = null;

  const service = new CatalogService(
    {
      findProductById: async () => ({ id: "product-1", vendorId: "vendor-1" }),
      getNextProductImageSortOrder: async () => 4,
      createProductImage: async (payload: {
        productId: string;
        url: string;
        sortOrder: number;
      }) => {
        receivedPayload = payload;
        return {
          id: "image-1",
          url: payload.url,
          sortOrder: payload.sortOrder,
          createdAt: new Date("2026-03-05T10:00:00.000Z"),
        };
      },
    } as never,
    {
      assertCanManageVendor: async () => undefined,
    } as never,
  );

  const result = await service.createProductImage(
    "product-1",
    { url: " https://cdn.example.com/hero.jpg " },
    vendorUser,
  );

  assert.deepEqual(receivedPayload, {
    productId: "product-1",
    url: "https://cdn.example.com/hero.jpg",
    sortOrder: 4,
  });
  assert.deepEqual(result, {
    id: "image-1",
    url: "https://cdn.example.com/hero.jpg",
    sortOrder: 4,
    createdAt: "2026-03-05T10:00:00.000Z",
  });
});

test("reorderProductImages rejects duplicate image ids", async () => {
  const service = new CatalogService(
    {
      findProductById: async () => ({ id: "product-1", vendorId: "vendor-1" }),
    } as never,
    {
      assertCanManageVendor: async () => undefined,
    } as never,
  );

  await assert.rejects(
    async () => {
      await service.reorderProductImages(
        "product-1",
        { imageIds: ["img-1", "img-1"] },
        vendorUser,
      );
    },
    (error: unknown) => {
      assert.ok(error instanceof BadRequestException);
      return true;
    },
  );
});

test("reorderProductImages rejects ids not on product", async () => {
  const service = new CatalogService(
    {
      findProductById: async () => ({ id: "product-1", vendorId: "vendor-1" }),
      listProductImagesByIds: async () => [{ id: "img-1" }],
      reorderProductImages: async () => [],
    } as never,
    {
      assertCanManageVendor: async () => undefined,
    } as never,
  );

  await assert.rejects(
    async () => {
      await service.reorderProductImages(
        "product-1",
        { imageIds: ["img-1", "img-2"] },
        vendorUser,
      );
    },
    (error: unknown) => {
      assert.ok(error instanceof NotFoundException);
      return true;
    },
  );
});

test("deleteProductImage rejects images from another product", async () => {
  const service = new CatalogService(
    {
      findProductById: async () => ({ id: "product-1", vendorId: "vendor-1" }),
      findProductImageById: async () => ({
        id: "image-1",
        productId: "product-2",
      }),
      deleteProductImage: async () => ({ id: "image-1" }),
    } as never,
    {
      assertCanManageVendor: async () => undefined,
    } as never,
  );

  await assert.rejects(
    async () => {
      await service.deleteProductImage("product-1", "image-1", vendorUser);
    },
    (error: unknown) => {
      assert.ok(error instanceof NotFoundException);
      return true;
    },
  );
});
