import { Module } from "@nestjs/common";
import { CartsController } from "./controllers/carts.controller";
import { CartsRepository } from "./repositories/carts.repository";
import { CartsService } from "./services/carts.service";

@Module({
  controllers: [CartsController],
  providers: [CartsRepository, CartsService],
  exports: [CartsRepository, CartsService]
})
export class CartsModule {}
