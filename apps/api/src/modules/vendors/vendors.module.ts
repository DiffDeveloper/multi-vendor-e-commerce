import { Module } from "@nestjs/common";
import { VendorAccessRepository } from "./repositories/vendor-access.repository";
import { VendorAccessService } from "./services/vendor-access.service";
import { VendorsController } from "./vendors.controller";

@Module({
  controllers: [VendorsController],
  providers: [VendorAccessRepository, VendorAccessService],
  exports: [VendorAccessService],
})
export class VendorsModule {}
