import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PasswordService } from './utils/password';

@Global()
@Module({
  imports: [JwtModule.register({})],
  providers: [PasswordService],
  exports: [PasswordService, JwtModule],
})
export class CommonModule {}
