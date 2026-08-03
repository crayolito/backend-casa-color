import { BusinessException } from '../common/errors/business.exception';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { AdminUser } from './entities/admin-user.entity';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  const adminUsers = {
    findOne: jest.fn(),
  };
  const jwtService = {
    signAsync: jest.fn(),
  };
  const config = {
    getOrThrow: jest.fn().mockReturnValue('24h'),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(AdminUser), useValue: adminUsers },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  it('login happy path returns access token', async () => {
    adminUsers.findOne.mockResolvedValue({
      id: 1,
      email: 'admin@casacolor.local',
      passwordHash: 'hash',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    jwtService.signAsync.mockResolvedValue('token-abc');

    const result = await service.login({
      email: 'admin@casacolor.local',
      password: 'AdminCasaColor12',
    });

    expect(result).toEqual({ accessToken: 'token-abc', expiresIn: '24h' });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 1,
      email: 'admin@casacolor.local',
    });
  });

  it('login with wrong password throws BusinessException', async () => {
    adminUsers.findOne.mockResolvedValue({
      id: 1,
      email: 'admin@casacolor.local',
      passwordHash: 'hash',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      service.login({
        email: 'admin@casacolor.local',
        password: 'wrong-password',
      }),
    ).rejects.toBeInstanceOf(BusinessException);
  });
});
