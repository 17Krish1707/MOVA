import crypto from 'node:crypto';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { User } from '../models/user.model';

dotenv.config();

const BCRYPT_ROUNDS = 12;
export const DEFAULT_DEMO_USER_EMAIL = 'demo-viewer@mova.demo';

const seedDemoViewer = async () => {
  const email = (process.env.DEMO_USER_EMAIL || DEFAULT_DEMO_USER_EMAIL).trim();
  const normalizedEmail = email.toLowerCase();

  const connected = await connectDB();
  if (!connected) {
    console.error('[MOVA Bootstrap] Cannot provision demo viewer without an active MongoDB connection.');
    process.exit(1);
  }

  try {
    await User.createIndexes();
    const existing = await User.findOne({ normalizedEmail });

    if (existing) {
      if (existing.role !== 'demo' && existing.role !== 'viewer') {
        console.error(
          `[MOVA Bootstrap] Existing account '${normalizedEmail}' has unexpected role '${existing.role}'. Aborting.`
        );
        process.exit(1);
      }
      if (existing.role !== 'demo' || !existing.isActive) {
        existing.role = 'demo';
        existing.isActive = true;
        await existing.save();
        console.log(`[MOVA Bootstrap] Existing demo account '${normalizedEmail}' updated to active 'demo' role.`);
      } else {
        console.log(`[MOVA Bootstrap] Demo account '${normalizedEmail}' already exists. No changes made.`);
      }
      return;
    }

    const randomPassword = crypto.randomBytes(32).toString('hex');
    const passwordHash = await bcrypt.hash(randomPassword, BCRYPT_ROUNDS);

    await User.create({
      email,
      normalizedEmail,
      passwordHash,
      role: 'demo',
      isActive: true,
    });

    console.log(`[MOVA Bootstrap] Interactive demo account provisioned for '${normalizedEmail}'.`);
  } finally {
    await mongoose.disconnect();
  }
};

seedDemoViewer().catch((err) => {
  console.error('[MOVA Bootstrap] Demo seed failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
