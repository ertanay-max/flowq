import { Injectable, UnauthorizedException, ConflictException, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Redis } from 'ioredis';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserResponseDto } from './dto/user-response.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    @Inject('REDIS_CLIENT') private redis: Redis,
  ) {}

  async register(registerDto: RegisterDto): Promise<UserResponseDto> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: registerDto.email,
        password: hashedPassword,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
        role: registerDto.role,
      },
    });

    const { password, ...userResponse } = user;
    return userResponse;
  }

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email, isActive: true },
    });

    if (user && await bcrypt.compare(password, user.password)) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any): Promise<{ access_token: string; user: UserResponseDto }> {
    const payload = { 
      email: user.email, 
      sub: user.id, 
      role: user.role 
    };

    const access_token = this.jwtService.sign(payload, {
      expiresIn: '7d',
    });

    // Store session in Redis
    const sessionKey = `session:${user.id}:${access_token}`;
    await this.redis.setex(sessionKey, 7 * 24 * 60 * 60, JSON.stringify(user));

    // Also store in database
    await this.prisma.session.create({
      data: {
        token: access_token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return {
      access_token,
      user: user as UserResponseDto,
    };
  }

  async logout(userId: string, token: string): Promise<void> {
    // Remove from Redis
    const sessionKey = `session:${userId}:${token}`;
    await this.redis.del(sessionKey);

    // Remove from database
    await this.prisma.session.deleteMany({
      where: {
        userId,
        token,
      },
    });
  }

  async logoutAll(userId: string): Promise<void> {
    // Get all user sessions
    const sessions = await this.prisma.session.findMany({
      where: { userId },
    });

    // Remove all from Redis
    const pipeline = this.redis.pipeline();
    sessions.forEach(session => {
      pipeline.del(`session:${userId}:${session.token}`);
    });
    await pipeline.exec();

    // Remove all from database
    await this.prisma.session.deleteMany({
      where: { userId },
    });
  }

  async refreshToken(userId: string, oldToken: string): Promise<{ access_token: string }> {
    // Verify old token exists
    const session = await this.prisma.session.findFirst({
      where: {
        userId,
        token: oldToken,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Remove old session
    await this.logout(userId, oldToken);

    // Create new token
    const payload = { 
      email: session.user.email, 
      sub: session.user.id, 
      role: session.user.role 
    };

    const access_token = this.jwtService.sign(payload, {
      expiresIn: '7d',
    });

    // Store new session
    const sessionKey = `session:${userId}:${access_token}`;
    await this.redis.setex(sessionKey, 7 * 24 * 60 * 60, JSON.stringify(session.user));

    await this.prisma.session.create({
      data: {
        token: access_token,
        userId,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { access_token };
  }

  async updateProfile(userId: string, updateData: Partial<UserResponseDto>): Promise<UserResponseDto> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    const { password, ...userResponse } = user;
    return userResponse;
  }

  async getAllUsers(): Promise<UserResponseDto[]> {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return users;
  }
}