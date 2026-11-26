import {
  IsBoolean,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
export class CreateNetworkDto {
  @IsString() @MinLength(2) @MaxLength(100) name!: string;
  @IsString() @MaxLength(1000) description!: string;
  @IsString() @MinLength(1) @MaxLength(80) category!: string;
  @IsOptional() @IsLatitude() latitude?: number;
  @IsOptional() @IsLongitude() longitude?: number;
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0.1)
  @Max(500)
  coverageRadiusKm?: number;
}
export class NetworkQueryDto {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsString() @MaxLength(80) category?: string;
}
export class NetworkLocationDto {
  @IsBoolean() shareLocation!: boolean;
}
