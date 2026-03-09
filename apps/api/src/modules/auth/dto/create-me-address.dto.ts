import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  Min,
  Max,
} from "class-validator";

export class CreateMeAddressDto {
  @IsString()
  @MaxLength(40)
  label!: string;

  @IsString()
  @MaxLength(80)
  recipientName!: string;

  @IsString()
  @MaxLength(30)
  phone!: string;

  @IsString()
  @MaxLength(180)
  line1!: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  line2?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  district?: string;

  @IsString()
  @MaxLength(120)
  city!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  province?: string;

  @IsString()
  @MaxLength(20)
  postalCode!: string;

  @IsString()
  @Length(2, 2)
  countryCode!: string;

  @IsString()
  @MaxLength(400)
  formattedAddress!: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  placeId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  mapProvider?: string;

  @IsOptional()
  @IsBoolean()
  setAsDefault?: boolean;
}
