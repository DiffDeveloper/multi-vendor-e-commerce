import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { AuthUser } from "../../common/types/auth-user.type";
import { ApplyVendorDto } from "./dto/apply-vendor.dto";
import { VendorAccessService } from "./services/vendor-access.service";

@UseGuards(JwtAuthGuard)
@Controller("vendors")
export class VendorsController {
  constructor(private readonly vendorAccessService: VendorAccessService) {}

  @Get("me")
  listMyVendors(@CurrentUser() user: AuthUser) {
    return this.vendorAccessService.listMyVendors(user);
  }

  @Get("application/me")
  getMyApplication(@CurrentUser() user: AuthUser) {
    return this.vendorAccessService.getMyApplication(user);
  }

  @Post("apply")
  applyForVendor(@Body() body: ApplyVendorDto, @CurrentUser() user: AuthUser) {
    return this.vendorAccessService.applyForVendor(body, user);
  }

  @Post("reapply")
  reapplyForVendor(
    @Body() body: ApplyVendorDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.vendorAccessService.reapplyForVendor(body, user);
  }

  @Get(":vendorId/dashboard")
  getVendorDashboard(
    @Param("vendorId") vendorId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.vendorAccessService.getVendorDashboard(vendorId, user);
  }
}
