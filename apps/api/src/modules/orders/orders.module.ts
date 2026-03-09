import { Module } from "@nestjs/common";
import { CartsModule } from "../carts/carts.module";
import { UsersModule } from "../users/users.module";
import { VendorsModule } from "../vendors/vendors.module";
import { OrdersController } from "./controllers/orders.controller";
import { OrdersRepository } from "./repositories/orders.repository";
import { OrdersService } from "./services/orders.service";

@Module({
  imports: [CartsModule, VendorsModule, UsersModule],
  controllers: [OrdersController],
  providers: [OrdersRepository, OrdersService],
  exports: [OrdersRepository, OrdersService],
})
export class OrdersModule {}
