import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { RoleName } from "@prisma/client";
import { Role } from "../../common/types/role.enum";
import {
  UserProfile,
  UserAddress,
  UserWithRoles,
  UsersRepository,
} from "./repositories/users.repository";

@Injectable()
export class UsersService {
  private static readonly MAX_ADDRESSES = 3;

  constructor(private readonly usersRepository: UsersRepository) {}

  findByEmailWithRoles(email: string) {
    return this.usersRepository.findByEmailWithRoles(email);
  }

  async findByIdWithRolesOrThrow(id: string) {
    const user = await this.usersRepository.findByIdWithRoles(id);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async findProfileByIdOrThrow(id: string): Promise<UserProfile> {
    const user = await this.usersRepository.findProfileById(id);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async updateProfileNameOrThrow(
    id: string,
    name: string,
  ): Promise<UserProfile> {
    await this.findProfileByIdOrThrow(id);
    return this.usersRepository.updateProfileName(id, name);
  }

  createCustomer(input: { email: string; name: string; passwordHash: string }) {
    return this.usersRepository.createWithRole({
      ...input,
      roleName: RoleName.CUSTOMER,
    });
  }

  getRoles(user: UserWithRoles): Role[] {
    return user.userRoles.map((userRole) => userRole.role.name as Role);
  }

  listAddressesByUserId(userId: string) {
    return this.usersRepository.listAddressesByUserId(userId);
  }

  findDefaultAddressByUserId(userId: string) {
    return this.usersRepository.findDefaultAddressByUserId(userId);
  }

  async findAddressByIdForUserOrThrow(userId: string, addressId: string) {
    const address = await this.usersRepository.findAddressByIdForUser(
      userId,
      addressId,
    );

    if (!address) {
      throw new NotFoundException("Address not found");
    }

    return address;
  }

  async createAddressForUser(
    userId: string,
    input: {
      label: string;
      recipientName: string;
      phone: string;
      line1: string;
      line2?: string;
      district?: string;
      city: string;
      province?: string;
      postalCode: string;
      countryCode: string;
      formattedAddress: string;
      latitude?: number;
      longitude?: number;
      placeId?: string;
      mapProvider?: string;
      setAsDefault?: boolean;
    },
  ): Promise<UserAddress> {
    const count = await this.usersRepository.countAddressesByUserId(userId);
    if (count >= UsersService.MAX_ADDRESSES) {
      throw new BadRequestException("You can store up to 3 addresses only");
    }

    const hasDefault = await this.usersRepository.hasAnyDefaultAddress(userId);
    const shouldSetDefault = Boolean(input.setAsDefault) || !hasDefault;

    const address = await this.usersRepository.createAddress(userId, {
      label: input.label.trim(),
      recipientName: input.recipientName.trim(),
      phone: input.phone.trim(),
      line1: input.line1.trim(),
      line2: input.line2?.trim() || null,
      district: input.district?.trim() || null,
      city: input.city.trim(),
      province: input.province?.trim() || null,
      postalCode: input.postalCode.trim(),
      countryCode: input.countryCode.trim().toUpperCase(),
      formattedAddress: input.formattedAddress.trim(),
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      placeId: input.placeId?.trim() || null,
      mapProvider: input.mapProvider?.trim() || null,
      isDefault: shouldSetDefault,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    if (shouldSetDefault) {
      await this.usersRepository.setDefaultAddress(userId, address.id);
      const refreshed = await this.usersRepository.findAddressByIdForUser(
        userId,
        address.id,
      );
      if (!refreshed) {
        throw new NotFoundException("Address not found");
      }
      return refreshed;
    }

    return address;
  }

  async updateAddressForUser(
    userId: string,
    addressId: string,
    input: {
      label?: string;
      recipientName?: string;
      phone?: string;
      line1?: string;
      line2?: string;
      district?: string;
      city?: string;
      province?: string;
      postalCode?: string;
      countryCode?: string;
      formattedAddress?: string;
      latitude?: number;
      longitude?: number;
      placeId?: string;
      mapProvider?: string;
      setAsDefault?: boolean;
    },
  ): Promise<UserAddress> {
    await this.findAddressByIdForUserOrThrow(userId, addressId);

    const updatedRows = await this.usersRepository.updateAddressById(
      userId,
      addressId,
      {
        label: input.label?.trim(),
        recipientName: input.recipientName?.trim(),
        phone: input.phone?.trim(),
        line1: input.line1?.trim(),
        line2: input.line2?.trim() || undefined,
        district: input.district?.trim() || undefined,
        city: input.city?.trim(),
        province: input.province?.trim() || undefined,
        postalCode: input.postalCode?.trim(),
        countryCode: input.countryCode?.trim().toUpperCase(),
        formattedAddress: input.formattedAddress?.trim(),
        latitude: input.latitude,
        longitude: input.longitude,
        placeId: input.placeId?.trim() || undefined,
        mapProvider: input.mapProvider?.trim() || undefined,
      },
    );

    if (updatedRows.count === 0) {
      throw new NotFoundException("Address not found");
    }

    if (input.setAsDefault) {
      await this.usersRepository.setDefaultAddress(userId, addressId);
    }

    return this.findAddressByIdForUserOrThrow(userId, addressId);
  }

  async setDefaultAddressForUser(userId: string, addressId: string) {
    await this.findAddressByIdForUserOrThrow(userId, addressId);
    await this.usersRepository.setDefaultAddress(userId, addressId);
    return this.findAddressByIdForUserOrThrow(userId, addressId);
  }

  async deleteAddressForUser(userId: string, addressId: string) {
    const target = await this.findAddressByIdForUserOrThrow(userId, addressId);

    const deletedRows = await this.usersRepository.deleteAddressById(
      userId,
      addressId,
    );

    if (deletedRows.count === 0) {
      throw new NotFoundException("Address not found");
    }

    if (target.isDefault) {
      const latestAddress =
        await this.usersRepository.findLatestAddressByUserId(userId);
      if (latestAddress) {
        await this.usersRepository.setDefaultAddress(userId, latestAddress.id);
      }
    }

    return { success: true };
  }
}
