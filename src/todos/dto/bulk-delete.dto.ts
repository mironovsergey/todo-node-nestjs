import { ArrayMaxSize, ArrayMinSize, IsArray, IsString, Matches } from 'class-validator';

export class BulkDeleteDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one ID is required' })
  @ArrayMaxSize(100, { message: 'Cannot delete more than 100 todos at once' })
  @IsString({ each: true })
  @Matches(/^[a-f\d]{24}$/i, { each: true, message: 'Invalid ID format' })
  ids!: string[];
}
