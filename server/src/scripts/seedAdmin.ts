import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { User } from '../models/user.model';
import { createUserSchema } from '../schemas/auth.schema';

dotenv.config();

const BCRYPT_ROUNDS = 12;

const bootstrapAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.error(
      '[MOVA Bootstrap] ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.'
    );
    process.exit(1);
  }

  const parsed = createUserSchema.safeParse({
    email,
    password,
    role: 'admin',
    isActive: true,
  });

  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    console.error('[MOVA Bootstrap] Invalid admin configuration:', issues.join('; '));
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('[MOVA Bootstrap] Cannot provision admin without an active MongoDB connection.');
    process.exit(1);
  }

  try {
    await User.createIndexes();
    const normalizedEmail = parsed.data.email.toLowerCase();
    const existing = await User.findOne({ normalizedEmail });

    if (existing) {
      console.log(`[MOVA Bootstrap] Admin user '${normalizedEmail}' already exists. No changes made.`);
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);
    await User.create({
      email: parsed.data.email,
      normalizedEmail,
      passwordHash,
      role: 'admin',
      isActive: true,
    });

    console.log(`[MOVA Bootstrap] Initial admin provisioned for '${normalizedEmail}'.`);
  } finally {
    await mongoose.disconnect();
  }
};

bootstrapAdmin().catch((err) => {
  console.error('[MOVA Bootstrap] Failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
