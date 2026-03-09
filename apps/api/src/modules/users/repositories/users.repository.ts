import { Injectable } from "@nestjs/common";
import { Prisma, RoleName } from "@prisma/client";
import { PrismaService } from "../../../common/db/prisma.service";

const userWithRolesSelect = {
  id: true,
  email: true,
  passwordHash: true,
  name: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  userRoles: {
    select: {
      role: {
        select: {
          name: true,
        },
      },
    },
  },
} satisfies Prisma.UserSelect;

const userProfileSelect = {
  id: true,
  email: true,
  name: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

const userAddressSelect = {
  id: true,
  userId: true,
  label: true,
  recipientName: true,
  phone: true,
  line1: true,
  line2: true,
  district: true,
  city: true,
  province: true,
  postalCode: true,
  countryCode: true,
  formattedAddress: true,
  latitude: true,
  longitude: true,
  placeId: true,
  mapProvider: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserAddressSelect;

export type UserWithRoles = Prisma.UserGetPayload<{
  select: typeof userWithRolesSelect;
}>;

export type UserProfile = Prisma.UserGetPayload<{
  select: typeof userProfileSelect;
}>;

export type UserAddress = Prisma.UserAddressGetPayload<{
  select: typeof userAddressSelect;
}>;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEmailWithRoles(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      select: userWithRolesSelect,
    });
  }

  findByIdWithRoles(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: userWithRolesSelect,
    });
  }

  findProfileById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: userProfileSelect,
    });
  }

  updateProfileName(id: string, name: string) {
    return this.prisma.user.update({
      where: { id },
      data: { name },
      select: userProfileSelect,
    });
  }

  createWithRole(input: {
    email: string;
    name: string;
    passwordHash: string;
    roleName: RoleName;
  }) {
    const { email, name, passwordHash, roleName } = input;

    return this.prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        userRoles: {
          create: {
            role: {
              connect: {
                name: roleName,
              },
            },
          },
        },
      },
      select: userWithRolesSelect,
    });
  }

  listAddressesByUserId(userId: string) {
    return this.prisma.userAddress.findMany({
      where: { userId },
      select: userAddressSelect,
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    });
  }

  countAddressesByUserId(userId: string) {
    return this.prisma.userAddress.count({
      where: { userId },
    });
  }

  findAddressByIdForUser(userId: string, addressId: string) {
    return this.prisma.userAddress.findFirst({
      where: {
        id: addressId,
        userId,
      },
      select: userAddressSelect,
    });
  }

  findDefaultAddressByUserId(userId: string) {
    return this.prisma.userAddress.findFirst({
      where: {
        userId,
        isDefault: true,
      },
      select: userAddressSelect,
    });
  }

  hasAnyDefaultAddress(userId: string) {
    return this.prisma.userAddress.findFirst({
      where: {
        userId,
        isDefault: true,
      },
      select: {
        id: true,
      },
    });
  }

  createAddress(
    userId: string,
    data: Omit<Prisma.UserAddressUncheckedCreateInput, "id" | "userId">,
  ) {
    return this.prisma.userAddress.create({
      data: {
        userId,
        ...data,
      },
      select: userAddressSelect,
    });
  }

  updateAddressById(
    userId: string,
    addressId: string,
    data: Prisma.UserAddressUpdateInput,
  ) {
    return this.prisma.userAddress.updateMany({
      where: {
        id: addressId,
        userId,
      },
      data,
    });
  }

  deleteAddressById(userId: string, addressId: string) {
    return this.prisma.userAddress.deleteMany({
      where: {
        id: addressId,
        userId,
      },
    });
  }

  async setDefaultAddress(userId: string, addressId: string) {
    await this.prisma.$transaction([
      this.prisma.userAddress.updateMany({
        where: { userId },
        data: { isDefault: false },
      }),
      this.prisma.userAddress.updateMany({
        where: {
          id: addressId,
          userId,
        },
        data: { isDefault: true },
      }),
    ]);
  }

  findLatestAddressByUserId(userId: string) {
    return this.prisma.userAddress.findFirst({
      where: { userId },
      orderBy: [{ createdAt: "desc" }],
      select: userAddressSelect,
    });
  }
}
