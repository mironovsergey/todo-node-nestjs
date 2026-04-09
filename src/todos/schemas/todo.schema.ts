import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { TodoPriority } from '../../config/constants';

export type TodoDocument = HydratedDocument<Todo>;

@Schema({
  timestamps: true,
})
export class Todo {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId!: Types.ObjectId;

  @Prop({
    required: true,
    trim: true,
  })
  title!: string;

  @Prop({
    type: String,
    trim: true,
    default: null,
  })
  description!: string | null;

  @Prop({
    default: false,
  })
  completed!: boolean;

  @Prop({
    type: String,
    enum: Object.values(TodoPriority),
    default: TodoPriority.MEDIUM,
  })
  priority!: TodoPriority;

  @Prop({
    type: [String],
    default: [],
  })
  tags!: string[];

  declare createdAt: Date;
  declare updatedAt: Date;
}

export const TodoSchema = SchemaFactory.createForClass(Todo);

TodoSchema.index({ userId: 1, createdAt: -1 });
