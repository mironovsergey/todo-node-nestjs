import { IsString, Matches } from 'class-validator';

export class TodoIdDto {
  @IsString()
  @Matches(/^[a-f\d]{24}$/i, { message: 'Invalid ID format' })
  id!: string;
}
