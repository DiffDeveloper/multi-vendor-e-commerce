import { IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

export class CreateProductDto {
  @IsUUID()
  vendorId!: string;

  @IsString()
  @MaxLength(180)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;
}
