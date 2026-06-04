/**
 * Authentication service
 */
import bcrypt from 'bcryptjs';
import type { FastifyInstance } from 'fastify';
import { UserModel, type UserClass } from '../models/index.js';
import { BadRequestError, ConflictError, UnauthorizedError } from '../utils/errors.js';

const SALT_ROUNDS = 12;

export class AuthService {
  constructor(private fastify: FastifyInstance) {}

  /**
   * Register a new user
   */
  async register(data: {
    email: string;
    username: string;
    password: string;
  }): Promise<{ user: UserClass; accessToken: string; refreshToken: string }> {
    const { email, username, password } = data;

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

    // Hash password
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Create user
    const user = await UserModel.create({
      email,
      username,
      password: hashedPassword,
    });

    // Generate tokens
    const { accessToken, refreshToken } = this.generateTokens(user);

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    return { user, accessToken, refreshToken };
  }

  /**
   * Login with email and password
   */
  async login(data: {
    email: string;
    password: string;
  }): Promise<{ user: UserClass; accessToken: string; refreshToken: string }> {
    const { email, password } = data;

    // Find user
    const user = await UserModel.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate tokens
    const { accessToken, refreshToken } = this.generateTokens(user);

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    return { user, accessToken, refreshToken };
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
