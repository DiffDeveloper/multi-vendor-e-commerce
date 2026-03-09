import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Request, Response } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { AuthUser } from "../../common/types/auth-user.type";
import { REFRESH_COOKIE_NAME } from "./constants/auth.constants";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { UpdateMeDto } from "./dto/update-me.dto";
import { CreateMeAddressDto } from "./dto/create-me-address.dto";
import { UpdateMeAddressDto } from "./dto/update-me-address.dto";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  async register(
    @Body() body: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(body, {
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    this.setRefreshCookie(res, result.refreshToken);

    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @HttpCode(200)
  @Post("login")
  async login(
    @Body() body: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(body, {
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    this.setRefreshCookie(res, result.refreshToken);

    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @HttpCode(200)
  @Post("refresh")
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = this.getRefreshToken(req);
    const result = await this.authService.refresh(refreshToken, {
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    this.setRefreshCookie(res, result.refreshToken);

    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @HttpCode(200)
  @Post("logout")
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as
      | string
      | undefined;
    await this.authService.logout(refreshToken);

    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth",
    });

    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  async me(@CurrentUser() user: AuthUser) {
    const sessionUser = await this.authService.getSessionUser(user.id);
    return {
      id: sessionUser.id,
      email: sessionUser.email,
      name: sessionUser.name,
      roles: user.roles,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Patch("me")
  async updateMe(@CurrentUser() user: AuthUser, @Body() body: UpdateMeDto) {
    const updatedUser = await this.authService.updateMe(user.id, body);
    return {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      roles: user.roles,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get("me/addresses")
  listMyAddresses(@CurrentUser() user: AuthUser) {
    return this.authService.listMyAddresses(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Post("me/addresses")
  createMyAddress(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateMeAddressDto,
  ) {
    return this.authService.createMyAddress(user.id, body);
  }

  @UseGuards(JwtAuthGuard)
  @Patch("me/addresses/:addressId")
  updateMyAddress(
    @CurrentUser() user: AuthUser,
    @Param("addressId") addressId: string,
    @Body() body: UpdateMeAddressDto,
  ) {
    return this.authService.updateMyAddress(user.id, addressId, body);
  }

  @UseGuards(JwtAuthGuard)
  @Post("me/addresses/:addressId/default")
  setMyDefaultAddress(
    @CurrentUser() user: AuthUser,
    @Param("addressId") addressId: string,
  ) {
    return this.authService.setMyDefaultAddress(user.id, addressId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete("me/addresses/:addressId")
  deleteMyAddress(
    @CurrentUser() user: AuthUser,
    @Param("addressId") addressId: string,
  ) {
    return this.authService.deleteMyAddress(user.id, addressId);
  }

  private getRefreshToken(req: Request) {
    return (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ?? "";
  }

  private setRefreshCookie(res: Response, token: string) {
    const maxAge = Math.max(
      this.authService.getRefreshTokenExpiryDate().getTime() - Date.now(),
      0,
    );

    res.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth",
      maxAge,
    });
  }
}
