import { Exclude, Expose, Type } from 'class-transformer';
import { UserResponseDto } from '../../users/dto/user-response.dto';
import { TokenResponseDto } from './token-response.dto';

@Exclude()
export class AuthResponseDto {
  @Expose()
  @Type(() => UserResponseDto)
  user!: UserResponseDto;

  @Expose()
  @Type(() => TokenResponseDto)
  tokens!: TokenResponseDto;
}
