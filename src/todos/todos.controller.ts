import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { serialize } from '../common/utils/serialize';
import { TodosService } from './todos.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { TodoQueryDto } from './dto/todo-query.dto';
import { TodoIdDto } from './dto/todo-id.dto';
import { BulkDeleteDto } from './dto/bulk-delete.dto';
import { TodoResponseDto } from './dto/todo-response.dto';

@Controller('todos')
export class TodosController {
  constructor(private readonly todosService: TodosService) {}

  @Post()
  async create(@CurrentUser() userId: string, @Body() dto: CreateTodoDto) {
    const todo = await this.todosService.create(userId, dto);

    return {
      success: true,
      message: 'Todo created successfully',
      data: { todo: serialize(TodoResponseDto, todo.toObject()) },
    };
  }

  @Get()
  async findAll(@CurrentUser() userId: string, @Query() query: TodoQueryDto) {
    const { todos, pagination } = await this.todosService.findAll(userId, query);

    return {
      success: true,
      data: {
        todos: serialize(
          TodoResponseDto,
          todos.map((t) => t.toObject()),
        ),
        pagination,
      },
    };
  }

  @Get('stats')
  async getStats(@CurrentUser() userId: string) {
    const stats = await this.todosService.getStats(userId);

    return {
      success: true,
      data: { stats },
    };
  }

  @Get('tags')
  async getTags(@CurrentUser() userId: string) {
    const tags = await this.todosService.getTags(userId);

    return {
      success: true,
      data: { tags },
    };
  }

  @Get(':id')
  async findById(@CurrentUser() userId: string, @Param() params: TodoIdDto) {
    const todo = await this.todosService.findById(userId, params.id);

    return {
      success: true,
      data: { todo: serialize(TodoResponseDto, todo.toObject()) },
    };
  }

  @Patch(':id')
  async update(
    @CurrentUser() userId: string,
    @Param() params: TodoIdDto,
    @Body() dto: UpdateTodoDto,
  ) {
    const todo = await this.todosService.update(userId, params.id, dto);

    return {
      success: true,
      message: 'Todo updated successfully',
      data: { todo: serialize(TodoResponseDto, todo.toObject()) },
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@CurrentUser() userId: string, @Param() params: TodoIdDto) {
    await this.todosService.remove(userId, params.id);

    return {
      success: true,
      message: 'Todo deleted successfully',
    };
  }

  @Patch(':id/toggle')
  async toggle(@CurrentUser() userId: string, @Param() params: TodoIdDto) {
    const todo = await this.todosService.toggle(userId, params.id);

    return {
      success: true,
      message: 'Todo status toggled successfully',
      data: { todo: serialize(TodoResponseDto, todo.toObject()) },
    };
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  async bulkRemove(@CurrentUser() userId: string, @Body() dto: BulkDeleteDto) {
    const deletedCount = await this.todosService.bulkRemove(userId, dto.ids);

    return {
      success: true,
      message: 'Todos deleted successfully',
      data: { deletedCount },
    };
  }
}
