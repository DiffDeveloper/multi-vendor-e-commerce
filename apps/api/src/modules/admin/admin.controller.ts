import { Body, Controller, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RbacGuard } from "../../common/guards/rbac.guard";
import { Role } from "../../common/types/role.enum";
import { ReviewVendorApplicationDto } from "./dto/review-vendor-application.dto";
import { UpdateAdminProductStatusDto } from "./dto/update-admin-product-status.dto";
import { UpdateAdminVendorStatusDto } from "./dto/update-admin-vendor-status.dto";
import { AdminService } from "./services/admin.service";

@UseGuards(JwtAuthGuard, RbacGuard)
@Roles(Role.ADMIN)
@Controller("admin")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("dashboard")
  getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get("vendors")
  listVendors() {
    return this.adminService.listVendors();
  }

  @Patch("vendors/:vendorId/status")
  updateVendorStatus(
    @Param("vendorId") vendorId: string,
    @Body() body: UpdateAdminVendorStatusDto,
  ) {
    return this.adminService.updateVendorStatus(vendorId, body.status);
  }

  @Patch("vendors/:vendorId/review")
  reviewVendorApplication(
    @Param("vendorId") vendorId: string,
    @Body() body: ReviewVendorApplicationDto,
  ) {
    return this.adminService.reviewVendorApplication(vendorId, body);
  }

  @Get("products")
  listProducts() {
    return this.adminService.listProducts();
  }

  @Patch("products/:productId/status")
  updateProductStatus(
    @Param("productId") productId: string,
    @Body() body: UpdateAdminProductStatusDto,
  ) {
    return this.adminService.updateProductStatus(productId, body.status);
  }

  @Get("webhooks")
  listWebhookEvents() {
    return this.adminService.listWebhookEvents();
  }

  @Get("audit-logs")
  listAuditLogs() {
    return this.adminService.listAuditLogs();
  }
}
