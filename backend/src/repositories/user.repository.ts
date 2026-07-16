import { User, type IUser } from '../models/User.js';
import { isValidObjectId } from '../utils/objectId.js';

/** Read-only user data access for assignment and attribution (seed-only users). */
export async function findAllUsers(): Promise<IUser[]> {
  return User.find().sort({ name: 1 }).lean();
}

export async function findUserById(id: string): Promise<IUser | null> {
  if (!isValidObjectId(id)) {
    return null;
  }
  return User.findById(id).lean();
}
