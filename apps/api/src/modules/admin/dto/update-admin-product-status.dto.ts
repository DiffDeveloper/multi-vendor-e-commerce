import { ProductStatus } from "@prisma/client";
import { IsEnum } from "class-validator";

export class UpdateAdminProductStatusDto {
  @IsEnum(ProductStatus)
  status!: ProductStatus;
}
