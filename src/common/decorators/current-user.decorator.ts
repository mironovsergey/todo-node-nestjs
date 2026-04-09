import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { AppException } from '../exceptions/app.exception';
import { ErrorCode } from '../../config/constants';

export interface JwtPayload {
  userId: string;
}

export const CurrentUser = createParamDecorator(
  (data: keyof JwtPayload | undefined, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const user = request.user;

    if (!user) {
      throw AppException.notFound('User not found', ErrorCode.USER_NOT_FOUND);
    }

    return data ? user[data] : user.userId;
  },
);
