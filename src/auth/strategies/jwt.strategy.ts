import { Injectable, HttpStatus, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { BusinessException } from '../../common/errors/business.exception';
import { ErrorCodes } from '../../common/errors/error-codes';
import { AuthService, JwtPayload } from '../auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    config: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.authService.validateUserById(payload.sub);
    if (!user) {
      this.logger.warn(
        `authz.denied userId=${payload.sub} reason=user_not_found`,
      );
      throw new BusinessException(
        ErrorCodes.UNAUTHORIZED,
        'No autenticado',
        HttpStatus.UNAUTHORIZED,
      );
    }
    return { id: user.id, email: user.email };
  }
}
