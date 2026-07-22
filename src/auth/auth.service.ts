import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { AdminUser } from './entities/admin-user.entity';
import { LoginDto } from './dto/login.dto';

export interface JwtPayload {
  sub: number;
  email: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(AdminUser)
    private readonly adminUsers: Repository<AdminUser>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(
    dto: LoginDto,
    ip?: string,
  ): Promise<{ accessToken: string; expiresIn: string }> {
    const user = await this.adminUsers.findOne({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      this.logger.warn(
        `auth.failed email=${dto.email} ip=${ip ?? 'unknown'} reason=user_not_found`,
      );
      throw new UnauthorizedException({
        error: 'INVALID_CREDENTIALS',
        message: 'Invalid credentials',
      });
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      this.logger.warn(
        `auth.failed email=${dto.email} ip=${ip ?? 'unknown'} reason=bad_password`,
      );
      throw new UnauthorizedException({
        error: 'INVALID_CREDENTIALS',
        message: 'Invalid credentials',
      });
    }

    const payload: JwtPayload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload);

    this.logger.log(
      `auth.success userId=${user.id} email=${user.email} ip=${ip ?? 'unknown'}`,
    );

    return {
      accessToken,
      expiresIn: this.config.getOrThrow<string>('JWT_EXPIRES_IN'),
    };
  }

  async validateUserById(userId: number): Promise<AdminUser | null> {
    return this.adminUsers.findOne({ where: { id: userId } });
  }
}
