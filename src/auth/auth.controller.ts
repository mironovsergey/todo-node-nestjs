import type { Request } from 'express';
import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { serialize } from '../common/utils/serialize';
import { AuthService } from './auth.service';
import { SignupDto } from './dto/signup.dto';
import { SigninDto } from './dto/signin.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { TokenResponseDto } from './dto/token-response.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('signup')
  async signup(@Body() dto: SignupDto, @Req() req: Request) {
    const { user, tokens } = await this.authService.signup(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    return {
      success: true,
      message: 'User registered successfully',
      data: serialize(AuthResponseDto, {
        user: user.toObject(),
        tokens,
      }),
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 900000 } })
  @Post('signin')
  @HttpCode(HttpStatus.OK)
  async signin(@Body() dto: SigninDto, @Req() req: Request) {
    const { user, tokens } = await this.authService.signin(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    return {
      success: true,
      message: 'Login successful',
      data: serialize(AuthResponseDto, {
        user: user.toObject(),
        tokens,
      }),
    };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshTokenDto) {
    const tokens = await this.authService.refresh(dto.refreshToken);

    return {
      success: true,
      message: 'Token refreshed successfully',
      data: { tokens: serialize(TokenResponseDto, tokens) },
    };
  }

  @Post('signout')
  @HttpCode(HttpStatus.OK)
  async signout(@Body() dto: RefreshTokenDto) {
    await this.authService.signout(dto.refreshToken);

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  @Post('signout-all')
  @HttpCode(HttpStatus.OK)
  async signoutAll(@CurrentUser() userId: string) {
    const sessionsTerminated = await this.authService.signoutAll(userId);

    return {
      success: true,
      message: 'Logged out from all devices successfully',
      data: { sessionsTerminated },
    };
  }
}
