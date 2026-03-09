import { VariantStatus } from "@prisma/client";
import { IsEnum, IsInt, IsObject, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class CreateVariantDto {
  @IsString()
  @MaxLength(80)
  sku!: string;

  @IsInt()
  @Min(0)
  priceCents!: number;

  @IsOptional()
  @IsObject()
  attributes?: Record<string, unknown>;

  @IsOptional()
  @IsEnum(VariantStatus)
  status?: VariantStatus;
}
