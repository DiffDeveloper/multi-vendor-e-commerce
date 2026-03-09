import { FulfillmentStatus } from "@prisma/client";
import { IsEnum } from "class-validator";

export class UpdateFulfillmentStatusDto {
  @IsEnum(FulfillmentStatus)
  fulfillmentStatus!: FulfillmentStatus;
}
