import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class SessionResponseDto {
  @Expose()
  id!: string;

  @Expose()
  createdAt!: Date;

  @Expose()
  expiresAt!: Date;

  @Expose()
  userAgent!: string | null;

  @Expose()
  ipAddress!: string | null;

  @Expose()
  current!: boolean;
}
