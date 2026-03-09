import { IsInt, IsOptional, IsUrl, Min } from "class-validator";

export class CreateProductImageDto {
  @IsUrl({ require_protocol: true })
  url!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
