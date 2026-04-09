import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import * as crypto from 'crypto';
import { User, UserDocument } from '../users/schemas/user.schema';
import { RefreshToken, RefreshTokenDocument } from './schemas/refresh-token.schema';
import { AppException } from '../common/exceptions/app.exception';
import { ErrorCode } from '../config/constants';
import { hashToken, getExpirationDate, parseTimeToSeconds } from '../common/utils/jwt';
import { PasswordService } from '../common/utils/password';
import { SignupDto } from './dto/signup.dto';
import { SigninDto } from './dto/signin.dto';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface SessionMetadata {
  userAgent?: string;
  ipAddress?: string;
}

@Injectable()
export class AuthService {
  private readonly accessExpiresIn: number;
  private readonly refreshExpiresIn: number;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(RefreshToken.name) private readonly refreshTokenModel: Model<RefreshTokenDocument>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly passwordService: PasswordService,
  ) {
    this.accessExpiresIn = parseTimeToSeconds(
      this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '1h'),
    );
    this.refreshExpiresIn = parseTimeToSeconds(
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '30d'),
    );
  }

  async signup(
    dto: SignupDto,
    metadata?: SessionMetadata,
  ): Promise<{ user: UserDocument; tokens: TokenPair }> {
    const existingUser = await this.userModel.findOne({
      email: dto.email.toLowerCase(),
    });

    if (existingUser) {
      throw AppException.conflict(
        'User with this email already exists',
        ErrorCode.USER_ALREADY_EXISTS,
      );
    }

    const hashedPassword = await this.passwordService.hash(dto.password);

    const user = await this.userModel.create({
      email: dto.email,
      password: hashedPassword,
      name: dto.name ?? null,
    });

    const tokens = await this.generateAndSaveTokens(user.id, metadata);

    return { user, tokens };
  }

  async signin(
    dto: SigninDto,
    metadata?: SessionMetadata,
  ): Promise<{ user: UserDocument; tokens: TokenPair }> {
    const user = await this.userModel
      .findOne({ email: dto.email.toLowerCase() })
      .select('+password');

    if (!user) {
      throw AppException.unauthorized('Invalid email or password', ErrorCode.INVALID_CREDENTIALS);
    }

    const isValidPassword = await this.passwordService.compare(dto.password, user.password);

    if (!isValidPassword) {
      throw AppException.unauthorized('Invalid email or password', ErrorCode.INVALID_CREDENTIALS);
    }

    const tokens = await this.generateAndSaveTokens(user.id, metadata);

    return { user, tokens };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const payload = this.verifyRefreshToken(refreshToken);
    const tokenHash = hashToken(refreshToken);

    const storedToken = await this.refreshTokenModel.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    });

    if (!storedToken) {
      throw AppException.unauthorized(
        'Invalid or expired refresh token',
        ErrorCode.INVALID_REFRESH_TOKEN,
      );
    }

    await this.refreshTokenModel.deleteOne({ tokenHash });

    return this.generateAndSaveTokens(payload.userId, {
      userAgent: storedToken.userAgent ?? undefined,
      ipAddress: storedToken.ipAddress ?? undefined,
    });
  }

  async signout(refreshToken: string): Promise<void> {
    const tokenHash = hashToken(refreshToken);
    await this.refreshTokenModel.deleteOne({ tokenHash });
  }

  async signoutAll(userId: string): Promise<number> {
    const result = await this.refreshTokenModel.deleteMany({ userId });
    return result.deletedCount;
  }

  private async generateAndSaveTokens(
    userId: string,
    metadata?: SessionMetadata,
  ): Promise<TokenPair> {
    const tokenId = crypto.randomUUID();

    const accessToken = this.jwtService.sign(
      { userId, type: 'access' },
      {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.accessExpiresIn,
      },
    );

    const refreshToken = this.jwtService.sign(
      { userId, type: 'refresh', tokenId },
      {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.refreshExpiresIn,
      },
    );

    await this.refreshTokenModel.create({
      userId,
      tokenHash: hashToken(refreshToken),
      tokenId,
      expiresAt: getExpirationDate(this.refreshExpiresIn),
      userAgent: metadata?.userAgent ?? null,
      ipAddress: metadata?.ipAddress ?? null,
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: this.accessExpiresIn,
    };
  }

  private verifyRefreshToken(token: string): { userId: string; tokenId: string } {
    try {
      const payload = this.jwtService.verify<{
        userId: string;
        type: string;
        tokenId: string;
      }>(token, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });

      if (payload.type !== 'refresh') {
        throw AppException.unauthorized('Invalid token type', ErrorCode.INVALID_REFRESH_TOKEN);
      }

      return { userId: payload.userId, tokenId: payload.tokenId };
    } catch (error) {
      if (error instanceof AppException) {
        throw error;
      }

      throw AppException.unauthorized(
        'Invalid or expired refresh token',
        ErrorCode.INVALID_REFRESH_TOKEN,
      );
    }
  }
}
