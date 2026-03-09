import { Injectable } from "@nestjs/common";
import { OrdersService } from "../../modules/orders/services/orders.service";

@Injectable()
export class ReservationExpiryJob {
  constructor(private readonly ordersService: OrdersService) {}

  run(limit = 200) {
    return this.ordersService.releaseExpiredReservations(limit);
  }
}
