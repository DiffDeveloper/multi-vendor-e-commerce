import { IsInt, Max, Min } from "class-validator";

export class UpsertCartItemDto {
  @IsInt()
  @Min(1)
  @Max(99)
  qty!: number;
}
