import { Module } from "@nestjs/common";
import { AdminController } from "./admin.controller";
import { AdminRepository } from "./repositories/admin.repository";
import { AdminService } from "./services/admin.service";

@Module({
  controllers: [AdminController],
  providers: [AdminRepository, AdminService],
})
export class AdminModule {}
