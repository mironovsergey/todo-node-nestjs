import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { PAGINATION, TodoPriority, SORT_FIELDS, SORT_ORDERS } from '../../config/constants';
import type { SortField, SortOrder } from '../../config/constants';

export class TodoQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  page: number = PAGINATION.DEFAULT_PAGE;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(PAGINATION.MAX_LIMIT)
  limit: number = PAGINATION.DEFAULT_LIMIT;

  @IsOptional()
  @IsEnum(SORT_FIELDS)
  sortBy: SortField = 'createdAt';

  @IsOptional()
  @IsEnum(SORT_ORDERS)
  order: SortOrder = 'desc';

  @IsOptional()
  @Transform(({ value }): boolean | undefined => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return undefined;
  })
  completed?: boolean;

  @IsOptional()
  @IsEnum(TodoPriority)
  priority?: TodoPriority;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Transform(({ value }): string[] => {
    if (typeof value === 'string') {
      return value
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
    }
    return Array.isArray(value) ? value : [];
  })
  @IsString({ each: true })
  tags?: string[];
}
