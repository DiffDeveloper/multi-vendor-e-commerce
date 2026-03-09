import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { UserStatus } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { Role } from "../../common/types/role.enum";
import { UsersService } from "../users/users.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { UpdateMeDto } from "./dto/update-me.dto";
import { CreateMeAddressDto } from "./dto/create-me-address.dto";
import { UpdateMeAddressDto } from "./dto/update-me-address.dto";
import { AuthRepository } from "./repositories/auth.repository";
import { JwtPayload } from "./types/jwt-payload.type";

const PASSWORD_SALT_ROUNDS = 12;

type SessionContext = {
  ipAddress?: string;
  userAgent?: string;
};

type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    status: UserStatus;
    roles: Role[];
  };
};

type AuthSessionUser = {
  id: string;
  email: string;
  name: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly authRepository: AuthRepository,
  ) {}

  async register(
    input: RegisterDto,
    context: SessionContext,
  ): Promise<AuthResponse> {
    const email = input.email.trim().toLowerCase();

    const existingUser = await this.usersService.findByEmailWithRoles(email);
    if (existingUser) {
      throw new ConflictException("Email already in use");
    }

    const passwordHash = await bcrypt.hash(
      input.password,
      PASSWORD_SALT_ROUNDS,
    );
    const user = await this.usersService.createCustomer({
      email,
      name: input.name.trim(),
      passwordHash,
    });

    const roles = this.usersService.getRoles(user);
    return this.createSessionResponse(user.id, roles, context);
  }

  async login(input: LoginDto, context: SessionContext): Promise<AuthResponse> {
    const email = input.email.trim().toLowerCase();
    const user = await this.usersService.findByEmailWithRoles(email);

    if (!user?.passwordHash) {
      throw new UnauthorizedException("Invalid email or password");
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException("User account is suspended");
    }

    const isPasswordValid = await bcrypt.compare(
      input.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const roles = this.usersService.getRoles(user);
    return this.createSessionResponse(user.id, roles, context, {
      id: user.id,
      email: user.email,
      name: user.name,
      status: user.status,
      roles,
    });
  }

  async refresh(
    refreshToken: string,
    context: SessionContext,
  ): Promise<AuthResponse> {
    const payload = await this.verifyRefreshToken(refreshToken);
    const tokenHash = this.hashToken(refreshToken);
    const currentToken = await this.authRepository.findValidRefreshToken(
      payload.sub,
      tokenHash,
    );

    if (!currentToken) {
      throw new UnauthorizedException("Refresh token is invalid or expired");
    }

    const user = await this.usersService.findByIdWithRolesOrThrow(payload.sub);
    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException("User account is suspended");
    }

    const roles = this.usersService.getRoles(user);
    const tokenPair = await this.createTokenPair(user.id, roles);
    await this.authRepository.revokeRefreshToken(currentToken.id);
    await this.saveRefreshToken(user.id, tokenPair.refreshToken, context);

    return {
      accessToken: tokenPair.accessToken,
      refreshToken: tokenPair.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        status: user.status,
        roles,
      },
    };
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) {
      return;
    }

    try {
      const payload = await this.verifyRefreshToken(refreshToken);
      const tokenHash = this.hashToken(refreshToken);
      await this.authRepository.revokeRefreshTokenByHash(
        payload.sub,
        tokenHash,
      );
    } catch {
      return;
    }
  }

  async getSessionUser(userId: string): Promise<AuthSessionUser> {
    const user = await this.usersService.findProfileByIdOrThrow(userId);
    return {
      id: user.id,
      email: user.email,
      name: user.name,
    };
  }

  async updateMe(userId: string, input: UpdateMeDto): Promise<AuthSessionUser> {
    const user = await this.usersService.updateProfileNameOrThrow(
      userId,
      input.name.trim(),
    );
    return {
      id: user.id,
      email: user.email,
      name: user.name,
    };
  }

  listMyAddresses(userId: string) {
    return this.usersService.listAddressesByUserId(userId);
  }

  createMyAddress(userId: string, input: CreateMeAddressDto) {
    return this.usersService.createAddressForUser(userId, input);
  }

  updateMyAddress(
    userId: string,
    addressId: string,
    input: UpdateMeAddressDto,
  ) {
    return this.usersService.updateAddressForUser(userId, addressId, input);
  }

  setMyDefaultAddress(userId: string, addressId: string) {
    return this.usersService.setDefaultAddressForUser(userId, addressId);
  }

  deleteMyAddress(userId: string, addressId: string) {
    return this.usersService.deleteAddressForUser(userId, addressId);
  }

  async createTokenPair(userId: string, roles: Role[]) {
    const accessToken = await this.signToken({
      sub: userId,
      roles,
      tokenType: "access",
    });

    const refreshToken = await this.signToken(
      {
        sub: userId,
        roles,
        tokenType: "refresh",
      },
      this.configService.get<string>(
        "JWT_REFRESH_SECRET",
        "replace_me_refresh",
      ),
      this.configService.get<string>("JWT_REFRESH_EXPIRES_IN", "7d"),
    );

    return { accessToken, refreshToken };
  }

  getRefreshTokenExpiryDate() {
    const expiresIn = this.configService.get<string>(
      "JWT_REFRESH_EXPIRES_IN",
      "7d",
    );
    return new Date(Date.now() + this.parseDurationToMs(expiresIn));
  }

  private async createSessionResponse(
    userId: string,
    roles: Role[],
    context: SessionContext,
    userOverride?: AuthResponse["user"],
  ): Promise<AuthResponse> {
    const tokenPair = await this.createTokenPair(userId, roles);
    await this.saveRefreshToken(userId, tokenPair.refreshToken, context);

    if (userOverride) {
      return {
        accessToken: tokenPair.accessToken,
        refreshToken: tokenPair.refreshToken,
        user: userOverride,
      };
    }

    const user = await this.usersService.findByIdWithRolesOrThrow(userId);
    return {
      accessToken: tokenPair.accessToken,
      refreshToken: tokenPair.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        status: user.status,
        roles: this.usersService.getRoles(user),
      },
    };
  }

  private async verifyRefreshToken(token: string) {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>(
          "JWT_REFRESH_SECRET",
          "replace_me_refresh",
        ),
      });

      if (payload.tokenType !== "refresh") {
        throw new UnauthorizedException("Invalid token type");
      }

      return payload;
    } catch {
      throw new UnauthorizedException("Refresh token is invalid or expired");
    }
  }

  private async saveRefreshToken(
    userId: string,
    refreshToken: string,
    context: SessionContext,
  ) {
    await this.authRepository.createRefreshToken({
      userId,
      tokenHash: this.hashToken(refreshToken),
      expiresAt: this.getRefreshTokenExpiryDate(),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
  }

  private hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
  }

  private parseDurationToMs(duration: string) {
    const match = /^(\d+)([smhd])$/.exec(duration.trim());
    if (!match) {
      return 7 * 24 * 60 * 60 * 1000;
    }

    const amount = Number(match[1]);
    const unit = match[2];

    switch (unit) {
      case "s":
        return amount * 1000;
      case "m":
        return amount * 60 * 1000;
      case "h":
        return amount * 60 * 60 * 1000;
      case "d":
        return amount * 24 * 60 * 60 * 1000;
      default:
        return 7 * 24 * 60 * 60 * 1000;
    }
  }

  private signToken(
    payload: JwtPayload,
    secret = this.configService.get<string>(
      "JWT_ACCESS_SECRET",
      "replace_me_access",
    ),
    expiresIn = this.configService.get<string>("JWT_ACCESS_EXPIRES_IN", "15m"),
  ) {
    return this.jwtService.signAsync(payload, {
      secret,
      expiresIn,
    });
  }
}
