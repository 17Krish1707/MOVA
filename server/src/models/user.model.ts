import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'admin' | 'dispatcher' | 'demo' | 'viewer';

export interface IUser extends Document {
  email: string;
  normalizedEmail: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const stripSensitive = (_doc: unknown, ret: Record<string, unknown>) => {
  delete ret.passwordHash;
  delete ret.__v;
  return ret;
};

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      trim: true,
    },
    normalizedEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      required: true,
      enum: ['admin', 'dispatcher', 'demo', 'viewer'],
      default: 'dispatcher',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: stripSensitive },
    toObject: { transform: stripSensitive },
  }
);

userSchema.index(
  { normalizedEmail: 1 },
  {
    unique: true,
    name: 'normalizedEmail_unique',
  }
);

export const User = mongoose.model<IUser>('User', userSchema);
