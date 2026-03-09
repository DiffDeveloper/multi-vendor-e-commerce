import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from "class-validator";

export enum VendorReviewDecision {
  APPROVE = "APPROVE",
  REJECT = "REJECT",
}

export enum VendorRejectionPrimaryReason {
  INCOMPLETE_BUSINESS_INFORMATION = "INCOMPLETE_BUSINESS_INFORMATION",
  POLICY_COMPLIANCE_MISMATCH = "POLICY_COMPLIANCE_MISMATCH",
  INSUFFICIENT_STORE_DETAILS = "INSUFFICIENT_STORE_DETAILS",
  DUPLICATE_OR_EXISTING_APPLICATION = "DUPLICATE_OR_EXISTING_APPLICATION",
  OTHER = "OTHER",
}

export class ReviewVendorApplicationDto {
  @IsEnum(VendorReviewDecision)
  decision!: VendorReviewDecision;

  @ValidateIf(
    (value: ReviewVendorApplicationDto) =>
      value.decision === VendorReviewDecision.REJECT,
  )
  @IsEnum(VendorRejectionPrimaryReason)
  primaryReason?: VendorRejectionPrimaryReason;

  @ValidateIf(
    (value: ReviewVendorApplicationDto) =>
      value.decision === VendorReviewDecision.REJECT,
  )
  @IsString()
  @MinLength(8)
  @MaxLength(500)
  whatToFix?: string;

  @ValidateIf(
    (value: ReviewVendorApplicationDto) =>
      value.decision === VendorReviewDecision.REJECT,
  )
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
