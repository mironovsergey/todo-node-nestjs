import { Exclude, Expose, Transform } from 'class-transformer';
import { TodoPriority } from '../../config/constants';
import type { TodoDocument } from '../schemas/todo.schema';

@Exclude()
export class TodoResponseDto {
  @Expose()
  @Transform(({ obj }: { obj: TodoDocument }) => String(obj._id ?? obj.id))
  id!: string;

  @Expose()
  @Transform(({ obj }: { obj: TodoDocument }) => String(obj.userId))
  userId!: string;

  @Expose()
  title!: string;

  @Expose()
  description!: string | null;

  @Expose()
  completed!: boolean;

  @Expose()
  priority!: TodoPriority;

  @Expose()
  tags!: string[];

  @Expose()
  createdAt!: Date;

  @Expose()
  updatedAt!: Date;
}
