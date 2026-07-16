import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/User.js';
import type { UserRole } from '../models/enums.js';

interface SeedUser {
  name: string;
  email: string;
  role: UserRole;
}

const SEED_USERS: SeedUser[] = [
  { name: 'Admin User', email: 'admin@support.local', role: 'Admin' },
  {
    name: 'Support Engineer',
    email: 'engineer@support.local',
    role: 'Support Engineer',
  },
  { name: 'Agent User', email: 'agent@support.local', role: 'Agent' },
];

async function seedUsers(): Promise<void> {
  let upserted = 0;
  let updated = 0;

  for (const user of SEED_USERS) {
    const existing = await User.findOne({ email: user.email }).select('_id name role');

    if (existing === null) {
      await User.create(user);
      upserted += 1;
      console.log(`Created user: ${user.email} (${user.role})`);
      continue;
    }

    const needsUpdate = existing.name !== user.name || existing.role !== user.role;

    if (needsUpdate) {
      await User.updateOne({ email: user.email }, { $set: { name: user.name, role: user.role } });
      updated += 1;
      console.log(`Updated user: ${user.email}`);
    } else {
      console.log(`Unchanged user: ${user.email}`);
    }
  }

  const total = await User.countDocuments();
  console.log(`Seed complete — created: ${upserted}, updated: ${updated}, total users: ${total}`);
}

async function main(): Promise<void> {
  try {
    await connectDatabase();
    await seedUsers();
    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    await disconnectDatabase().catch(() => undefined);
    process.exit(1);
  }
}

void main();
