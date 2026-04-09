import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AppException } from '../exceptions/app.exception';
import { ErrorCode } from '../../config/constants';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);

    if (!token) {
      throw AppException.unauthorized('No token provided', ErrorCode.UNAUTHORIZED_ACCESS);
    }

    try {
      const payload = this.jwtService.verify<{ userId: string; type: string }>(token, {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      });

      if (payload.type !== 'access') {
        throw AppException.unauthorized('Invalid token type', ErrorCode.INVALID_TOKEN);
      }

      request.user = { userId: payload.userId };
    } catch (error) {
      if (error instanceof AppException) {
        throw error;
      }

      if (error instanceof Error && error.name === 'TokenExpiredError') {
        throw AppException.unauthorized('Token has expired', ErrorCode.TOKEN_EXPIRED);
      }

      throw AppException.unauthorized('Invalid token', ErrorCode.INVALID_TOKEN);
    }

    return true;
  }

  private extractToken(request: Request): string | null {
    const authHeader = request.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      return null;
    }

    return authHeader.slice(7);
  }
}
