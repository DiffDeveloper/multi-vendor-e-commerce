import { IsOptional, IsUUID } from "class-validator";

export class CheckoutDto {
  @IsOptional()
  @IsUUID()
  shippingAddressId?: string;
}
