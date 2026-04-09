import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type RefreshTokenDocument = HydratedDocument<RefreshToken>;

@Schema({
  timestamps: { createdAt: true, updatedAt: false },
})
export class RefreshToken {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId!: Types.ObjectId;

  @Prop({
    required: true,
    unique: true,
  })
  tokenHash!: string;

  @Prop({
    required: true,
    unique: true,
  })
  tokenId!: string;

  @Prop({
    required: true,
  })
  expiresAt!: Date;

  @Prop({
    type: String,
    default: null,
  })
  userAgent!: string | null;

  @Prop({
    type: String,
    default: null,
  })
  ipAddress!: string | null;

  declare createdAt: Date;
}

export const RefreshTokenSchema = SchemaFactory.createForClass(RefreshToken);

RefreshTokenSchema.index({ userId: 1, createdAt: -1 });
RefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
