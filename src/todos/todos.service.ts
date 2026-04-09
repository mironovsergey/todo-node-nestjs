import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Todo, TodoDocument } from './schemas/todo.schema';
import { AppException } from '../common/exceptions/app.exception';
import { ErrorCode } from '../config/constants';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { TodoQueryDto } from './dto/todo-query.dto';

export interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface TodoListResult {
  todos: TodoDocument[];
  pagination: PaginationMeta;
}

export interface TodoStats {
  total: number;
  completed: number;
  pending: number;
  byPriority: {
    low: number;
    medium: number;
    high: number;
  };
  totalTags: number;
  topTags: TagCount[];
}

export interface TagCount {
  tag: string;
  count: number;
}

@Injectable()
export class TodosService {
  constructor(@InjectModel(Todo.name) private readonly todoModel: Model<TodoDocument>) {}

  async create(userId: string, dto: CreateTodoDto): Promise<TodoDocument> {
    return this.todoModel.create({ userId, ...dto });
  }

  async findAll(userId: string, query: TodoQueryDto): Promise<TodoListResult> {
    const filter = this.buildFilter(userId, query);
    const skip = (query.page - 1) * query.limit;
    const sortOrder = query.order === 'asc' ? 1 : -1;

    const [todos, totalItems] = await Promise.all([
      this.todoModel
        .find(filter)
        .sort({ [query.sortBy]: sortOrder })
        .skip(skip)
        .limit(query.limit),
      this.todoModel.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalItems / query.limit);

    return {
      todos,
      pagination: {
        currentPage: query.page,
        totalPages,
        totalItems,
        itemsPerPage: query.limit,
        hasNextPage: query.page < totalPages,
        hasPreviousPage: query.page > 1,
      },
    };
  }

  async findById(userId: string, todoId: string): Promise<TodoDocument> {
    const todo = await this.todoModel.findOne({ _id: todoId, userId });

    if (!todo) {
      throw AppException.notFound('Todo not found', ErrorCode.TODO_NOT_FOUND);
    }

    return todo;
  }

  async update(userId: string, todoId: string, dto: UpdateTodoDto): Promise<TodoDocument> {
    const todo = await this.todoModel.findOneAndUpdate(
      { _id: todoId, userId },
      { $set: dto },
      { new: true, runValidators: true },
    );

    if (!todo) {
      throw AppException.notFound('Todo not found', ErrorCode.TODO_NOT_FOUND);
    }

    return todo;
  }

  async remove(userId: string, todoId: string): Promise<void> {
    const result = await this.todoModel.deleteOne({ _id: todoId, userId });

    if (result.deletedCount === 0) {
      throw AppException.notFound('Todo not found', ErrorCode.TODO_NOT_FOUND);
    }
  }

  async toggle(userId: string, todoId: string): Promise<TodoDocument> {
    const todo = await this.todoModel.findOne({ _id: todoId, userId });

    if (!todo) {
      throw AppException.notFound('Todo not found', ErrorCode.TODO_NOT_FOUND);
    }

    todo.completed = !todo.completed;
    await todo.save();

    return todo;
  }

  async bulkRemove(userId: string, ids: string[]): Promise<number> {
    const result = await this.todoModel.deleteMany({
      _id: { $in: ids },
      userId,
    });

    return result.deletedCount;
  }

  async getStats(userId: string): Promise<TodoStats> {
    const objectId = new Types.ObjectId(userId);
    const filter = { userId: objectId };

    const [total, completed, priorityCounts, tagCounts] = await Promise.all([
      this.todoModel.countDocuments(filter),
      this.todoModel.countDocuments({ ...filter, completed: true }),
      this.todoModel.aggregate<{ _id: string; count: number }>([
        { $match: filter },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      this.todoModel.aggregate<{ tag: string; count: number }>([
        { $match: filter },
        { $unwind: '$tags' },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $project: { _id: 0, tag: '$_id', count: 1 } },
      ]),
    ]);

    const getPriorityCount = (priority: string): number =>
      priorityCounts.find((p) => p._id === priority)?.count ?? 0;

    return {
      total,
      completed,
      pending: total - completed,
      byPriority: {
        low: getPriorityCount('low'),
        medium: getPriorityCount('medium'),
        high: getPriorityCount('high'),
      },
      totalTags: tagCounts.length,
      topTags: tagCounts.slice(0, 3),
    };
  }

  async getTags(userId: string): Promise<TagCount[]> {
    const objectId = new Types.ObjectId(userId);

    return this.todoModel.aggregate([
      { $match: { userId: objectId } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, tag: '$_id', count: 1 } },
    ]);
  }

  private buildFilter(userId: string, query: TodoQueryDto): Record<string, unknown> {
    const filter: Record<string, unknown> = { userId };

    if (query.completed !== undefined) {
      filter.completed = query.completed;
    }

    if (query.priority) {
      filter.priority = query.priority;
    }

    if (query.tags && query.tags.length > 0) {
      filter.tags = { $in: query.tags };
    }

    if (query.search) {
      const searchRegex = new RegExp(query.search, 'i');
      filter.$or = [{ title: searchRegex }, { description: searchRegex }];
    }

    return filter;
  }
}
