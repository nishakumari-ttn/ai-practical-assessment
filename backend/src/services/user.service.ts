import type { Types } from 'mongoose';
import type { UserRole } from '../models/enums.js';
import * as userRepository from '../repositories/user.repository.js';
import { serializeUser, type UserSummary } from '../serializers/user.serializer.js';

type UserRecord = {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: UserRole;
};

export const userService = {
  async listUsers(): Promise<UserSummary[]> {
    const users = await userRepository.findAllUsers();
    return (users as UserRecord[]).map((user) => serializeUser(user));
  },
};
