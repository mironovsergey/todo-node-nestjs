import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { serialize } from '../common/utils/serialize';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { SessionResponseDto } from '../auth/dto/session-response.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getProfile(@CurrentUser() userId: string) {
    const user = await this.usersService.getProfile(userId);

    return {
      success: true,
      data: { user: serialize(UserResponseDto, user.toObject()) },
    };
  }

  @Patch('me')
  async updateProfile(@CurrentUser() userId: string, @Body() dto: UpdateProfileDto) {
    const user = await this.usersService.updateProfile(userId, dto);

    return {
      success: true,
      message: 'Profile updated successfully',
      data: { user: serialize(UserResponseDto, user.toObject()) },
    };
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  async deleteAccount(@CurrentUser() userId: string, @Body() dto: DeleteAccountDto) {
    await this.usersService.deleteAccount(userId, dto.password);

    return {
      success: true,
      message: 'Account deleted successfully',
    };
  }

  @Post('me/change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(@CurrentUser() userId: string, @Body() dto: ChangePasswordDto) {
    await this.usersService.changePassword(userId, dto);

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }

  @Get('me/sessions')
  async getSessions(@CurrentUser() userId: string) {
    const sessions = await this.usersService.getSessions(userId);

    return {
      success: true,
      data: { sessions: serialize(SessionResponseDto, sessions) },
    };
  }
}
