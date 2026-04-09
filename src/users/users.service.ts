import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { RefreshToken, RefreshTokenDocument } from '../auth/schemas/refresh-token.schema';
import { Todo, TodoDocument } from '../todos/schemas/todo.schema';
import { AppException } from '../common/exceptions/app.exception';
import { ErrorCode } from '../config/constants';
import { PasswordService } from '../common/utils/password';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

export interface SessionInfo {
  id: string;
  createdAt: Date;
  expiresAt: Date;
  userAgent: string | null;
  ipAddress: string | null;
  current: boolean;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(RefreshToken.name) private readonly refreshTokenModel: Model<RefreshTokenDocument>,
    @InjectModel(Todo.name) private readonly todoModel: Model<TodoDocument>,
    private readonly passwordService: PasswordService,
  ) {}

  async getProfile(userId: string): Promise<UserDocument> {
    const user = await this.userModel.findById(userId);

    if (!user) {
      throw AppException.notFound('User not found', ErrorCode.USER_NOT_FOUND);
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserDocument> {
    const user = await this.userModel.findByIdAndUpdate(
      userId,
      { $set: dto },
      { new: true, runValidators: true },
    );

    if (!user) {
      throw AppException.notFound('User not found', ErrorCode.USER_NOT_FOUND);
    }

    return user;
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.userModel.findById(userId).select('+password');

    if (!user) {
      throw AppException.notFound('User not found', ErrorCode.USER_NOT_FOUND);
    }

    const isValidPassword = await this.passwordService.compare(dto.currentPassword, user.password);

    if (!isValidPassword) {
      throw AppException.unauthorized(
        'Current password is incorrect',
        ErrorCode.INVALID_CURRENT_PASSWORD,
      );
    }

    user.password = await this.passwordService.hash(dto.newPassword);
    await user.save();
  }

  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.userModel.findById(userId).select('+password');

    if (!user) {
      throw AppException.notFound('User not found', ErrorCode.USER_NOT_FOUND);
    }

    const isValidPassword = await this.passwordService.compare(password, user.password);

    if (!isValidPassword) {
      throw AppException.unauthorized('Invalid password', ErrorCode.INVALID_CREDENTIALS);
    }

    await Promise.all([
      this.todoModel.deleteMany({ userId }),
      this.refreshTokenModel.deleteMany({ userId }),
      this.userModel.deleteOne({ _id: userId }),
    ]);
  }

  async getSessions(userId: string): Promise<SessionInfo[]> {
    const tokens = await this.refreshTokenModel
      .find({
        userId,
        expiresAt: { $gt: new Date() },
      })
      .sort({ createdAt: -1 });

    return tokens.map((token) => ({
      id: token.tokenId,
      createdAt: token.createdAt,
      expiresAt: token.expiresAt,
      userAgent: token.userAgent ?? null,
      ipAddress: token.ipAddress ?? null,
      current: false,
    }));
  }
}
