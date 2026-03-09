import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { Roles } from "../../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { RbacGuard } from "../../../common/guards/rbac.guard";
import { AuthUser } from "../../../common/types/auth-user.type";
import { Role } from "../../../common/types/role.enum";
import { PaymentsService } from "../services/payments.service";

@Controller("payments")
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @UseGuards(JwtAuthGuard)
  @Post("orders/:orderId/intent")
  createPaymentIntent(
    @Param("orderId") orderId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.paymentsService.createPaymentIntent(orderId, user);
  }

  @UseGuards(JwtAuthGuard)
  @Post("orders/:orderId/reconcile")
  reconcileOrderPayment(
    @Param("orderId") orderId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.paymentsService.reconcileOrderPayment(orderId, user);
  }

  @HttpCode(200)
  @Post("stripe/webhook")
  handleStripeWebhook(
    @Body() payload: unknown,
    @Headers("stripe-signature") signatureHeader?: string,
  ) {
    return this.paymentsService.handleStripeWebhook(payload, signatureHeader);
  }

  @Roles(Role.ADMIN)
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Post("jobs/retry-failed-webhooks")
  retryFailedWebhooks(@Query("limit") limit?: string) {
    const parsedLimit = limit ? Number(limit) : undefined;
    return this.paymentsService.retryFailedWebhooks(
      parsedLimit && Number.isFinite(parsedLimit) ? parsedLimit : undefined,
    );
  }
}
