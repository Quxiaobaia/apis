/**
 * Authentication service
 */
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import type { FastifyInstance } from 'fastify';
import { UserModel, type UserClass } from '../models/index.js';
import { BadRequestError, ConflictError, UnauthorizedError } from '../utils/errors.js';

const SALT_ROUNDS = 12;

export class AuthService {
  constructor(private fastify: FastifyInstance) {}

  /**
   * Check if registration is allowed
   * Corresponds to YApi's yapi.WEBCONFIG.closeRegister
   */
  canRegister(): boolean {
    return process.env.CLOSE_REGISTER !== 'true';
  }

  /**
   * Generate passalt (for YApi data compatibility)
   * YApi uses this as a jwt signing secret per-user
   */
  private generatePassalt(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  /**
   * Register a new user
   */
  async register(data: {
    email: string;
    username: string;
    password: string;
  }): Promise<{ user: UserClass; accessToken: string; refreshToken: string; role: string; type: string; study: boolean }> {
    const { email, username, password } = data;

    if (!this.canRegister()) {
      throw new BadRequestError('注册已关闭，请联系管理员');
    }

    // Check if email already exists
    const existingUser = await UserModel.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw new ConflictError('Email already registered');
    }

    // Check if username already exists
    const existingUsername = await UserModel.findOne({ username });
    if (existingUsername) {
      throw new ConflictError('Username already taken');
    }

    // Generate passalt (YApi compatibility field)
    const passsalt = this.generatePassalt();

    // Hash password with bcrypt (keep our own mechanism)
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Create user (include passsalt for YApi compatibility)
    const user = await UserModel.create({
      email,
      username,
      password: hashedPassword,
      passsalt,
      role: 'member',
      type: 'site',
      study: false,
    });

    // Generate tokens
    const { accessToken, refreshToken } = this.generateTokens(user);

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    return {
      user,
      accessToken,
      refreshToken,
      role: user.role,
      type: user.type,
      study: user.study,
    };
  }

  /**
   * Login with email and password
   */
  async login(data: {
    email: string;
    password: string;
  }): Promise<{ user: UserClass; accessToken: string; refreshToken: string; role: string; type: string; study: boolean }> {
    const { email, password } = data;

    // Find user
    const user = await UserModel.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify password (bcrypt, not sha1)
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate tokens
    const { accessToken, refreshToken } = this.generateTokens(user);

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    return {
      user,
      accessToken,
      refreshToken,
      role: user.role,
      type: user.type,
      study: user.study,
    };
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(userId: string): Promise<{ accessToken: string }> {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    const accessToken = this.fastify.jwt.sign(
      { userId: user._id.toString() },
      { expiresIn: this.fastify.config?.JWT_EXPIRES_IN || '15m' },
    );

    return { accessToken };
  }

  /**
   * Generate access and refresh token pair
   */
  private generateTokens(user: UserClass): { accessToken: string; refreshToken: string } {
    const accessToken = this.fastify.jwt.sign(
      { userId: user._id.toString() },
      { expiresIn: '15m' },
    );

    const refreshToken = this.fastify.jwt.sign(
      { userId: user._id.toString(), type: 'refresh' },
      { expiresIn: '7d' },
    );

    return { accessToken, refreshToken };
  }
}
