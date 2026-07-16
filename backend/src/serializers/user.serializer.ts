import type { Types } from 'mongoose';
import type { UserRole } from '../models/enums.js';

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface UserDocument {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: UserRole;
}

export function isPopulatedUser(value: unknown): value is UserDocument {
  return (
    typeof value === 'object' &&
    value !== null &&
    '_id' in value &&
    'name' in value &&
    'email' in value &&
    'role' in value
  );
}

export function serializeUser(user: UserDocument): UserSummary {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}
