import { Injectable } from "@nestjs/common";
import { PaymentsService } from "../../modules/payments/services/payments.service";

@Injectable()
export class WebhookRetryJob {
  constructor(private readonly paymentsService: PaymentsService) {}

  run(limit = 25) {
    return this.paymentsService.retryFailedWebhooks(limit);
  }
}
