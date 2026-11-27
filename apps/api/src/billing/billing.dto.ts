import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
export class CheckoutDto {
  @IsIn(['PRO', 'PLUS']) planTier!: 'PRO' | 'PLUS';
  @IsOptional() @IsString() @MaxLength(2048) redirectUrl?: string;
}
export class VerifyDto {
  @IsString() @MaxLength(128) reference!: string;
}
