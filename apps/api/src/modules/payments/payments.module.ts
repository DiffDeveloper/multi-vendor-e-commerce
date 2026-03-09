import { Module } from "@nestjs/common";
import { OrdersModule } from "../orders/orders.module";
import { PaymentsController } from "./controllers/payments.controller";
import { PaymentsRepository } from "./repositories/payments.repository";
import { PaymentsService } from "./services/payments.service";

@Module({
  imports: [OrdersModule],
  controllers: [PaymentsController],
  providers: [PaymentsRepository, PaymentsService],
  exports: [PaymentsRepository, PaymentsService]
})
export class PaymentsModule {}
