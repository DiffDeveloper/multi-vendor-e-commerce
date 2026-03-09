/// <reference types="node" />

import {
  PrismaClient,
  ProductStatus,
  RoleName,
  UserStatus,
  VariantStatus,
  VendorStatus,
} from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const roleNames: RoleName[] = ["ADMIN", "VENDOR", "CUSTOMER"];

  await prisma.$transaction(
    roleNames.map((name) =>
      prisma.role.upsert({
        where: { name },
        update: {},
        create: { name },
      }),
    ),
  );

  const demoPassword = process.env.DEMO_USER_PASSWORD ?? "Password123!";
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@demo.local" },
    update: {
      name: "Demo Admin",
      passwordHash,
      status: UserStatus.ACTIVE,
    },
    create: {
      email: "admin@demo.local",
      name: "Demo Admin",
      passwordHash,
      status: UserStatus.ACTIVE,
    },
  });

  const vendorOwnerUser = await prisma.user.upsert({
    where: { email: "vendor@demo.local" },
    update: {
      name: "Demo Vendor",
      passwordHash,
      status: UserStatus.ACTIVE,
    },
    create: {
      email: "vendor@demo.local",
      name: "Demo Vendor",
      passwordHash,
      status: UserStatus.ACTIVE,
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: "customer@demo.local" },
    update: {
      name: "Demo Customer",
      passwordHash,
      status: UserStatus.ACTIVE,
    },
    create: {
      email: "customer@demo.local",
      name: "Demo Customer",
      passwordHash,
      status: UserStatus.ACTIVE,
    },
  });

  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { name: RoleName.ADMIN },
  });
  const vendorRole = await prisma.role.findUniqueOrThrow({
    where: { name: RoleName.VENDOR },
  });
  const customerRole = await prisma.role.findUniqueOrThrow({
    where: { name: RoleName.CUSTOMER },
  });

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: adminUser.id, roleId: adminRole.id } },
    update: {},
    create: { userId: adminUser.id, roleId: adminRole.id },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: { userId: vendorOwnerUser.id, roleId: vendorRole.id },
    },
    update: {},
    create: { userId: vendorOwnerUser.id, roleId: vendorRole.id },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: { userId: customerUser.id, roleId: customerRole.id },
    },
    update: {},
    create: { userId: customerUser.id, roleId: customerRole.id },
  });

  const vendor = await prisma.vendor.upsert({
    where: { slug: "demo-vendor" },
    update: {
      ownerUserId: vendorOwnerUser.id,
      name: "Demo Vendor",
      status: VendorStatus.ACTIVE,
    },
    create: {
      ownerUserId: vendorOwnerUser.id,
      name: "Demo Vendor",
      slug: "demo-vendor",
      status: VendorStatus.ACTIVE,
    },
  });

  const existingProduct = await prisma.product.findFirst({
    where: {
      vendorId: vendor.id,
      title: "Demo Backpack",
    },
  });

  const product =
    existingProduct ??
    (await prisma.product.create({
      data: {
        vendorId: vendor.id,
        title: "Demo Backpack",
        description: "A seeded product for checkout and payment testing.",
        status: ProductStatus.ACTIVE,
      },
    }));

  const variant = await prisma.productVariant.upsert({
    where: {
      vendorId_sku: {
        vendorId: vendor.id,
        sku: "DEMO-BACKPACK-BLK",
      },
    },
    update: {
      productId: product.id,
      priceCents: 259000n,
      currency: "THB",
      status: VariantStatus.ACTIVE,
      attributes: {
        color: "black",
        size: "standard",
      },
    },
    create: {
      productId: product.id,
      vendorId: vendor.id,
      sku: "DEMO-BACKPACK-BLK",
      priceCents: 259000n,
      currency: "THB",
      status: VariantStatus.ACTIVE,
      attributes: {
        color: "black",
        size: "standard",
      },
    },
  });

  await prisma.inventory.upsert({
    where: { variantId: variant.id },
    update: {
      stockOnHand: 120,
      stockReserved: 0,
    },
    create: {
      variantId: variant.id,
      stockOnHand: 120,
      stockReserved: 0,
    },
  });

  console.log(
    "Seeded roles, demo users, vendor, product, variant, and inventory",
  );
  console.log("Demo password:", demoPassword);
  console.log("Admin login: admin@demo.local");
  console.log("Vendor login: vendor@demo.local");
  console.log("Customer login: customer@demo.local");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
