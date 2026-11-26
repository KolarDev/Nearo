import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  ArrayUnique,
  IsNotEmpty,
  ValidateIf,
} from 'class-validator';
export class UpdateProfileDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;
  @IsOptional() @IsString() @MaxLength(1000) bio?: string | null;
  @IsOptional() @IsString() @MaxLength(100) profession?: string | null;
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  interests?: string[];
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  image?: string | null;
}
export class UpdatePreferencesDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  discoverableGlobally?: boolean;
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  shareLocationGlobally?: boolean;
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  allowDirectMessages?: boolean;
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  allowCalls?: boolean;
  @IsOptional() @IsString() @MaxLength(30) phoneNumber?: string | null;
}
