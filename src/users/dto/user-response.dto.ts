import { Exclude, Expose, Transform } from 'class-transformer';
import type { UserDocument } from '../schemas/user.schema';

@Exclude()
export class UserResponseDto {
  @Expose()
  @Transform(({ obj }: { obj: UserDocument }) => String(obj._id ?? obj.id))
  id!: string;

  @Expose()
  email!: string;

  @Expose()
  name!: string | null;

  @Expose()
  createdAt!: Date;

  @Expose()
  updatedAt!: Date;
}
