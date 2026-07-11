import { Schema, model, type Document, type Types } from 'mongoose';

import { DEFAULT_ROLE, USER_ROLES, type UserRole } from '@/constants/roles.constants';

export interface IUser extends Document<Types.ObjectId> {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  /** bcrypt hash — never the plaintext. Excluded from queries by default. */
  passwordHash: string;
  role: UserRole;
  isEmailVerified: boolean;
  avatarUrl: string | null;
  /** Storage-driver-specific id (local filename / Cloudinary public_id) used to delete the asset. */
  avatarStorageKey: string | null;
  phone: string;
  jobTitle: string;
  timezone: string;
  language: string;
  bio: string;
  failedLoginAttempts: number;
  /** While set and in the future, login attempts are rejected outright. */
  lockedUntil: Date | null;
  /** Bumping this invalidates all previously issued password-reset tokens. */
  passwordChangedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 50 },
    lastName: { type: String, required: true, trim: true, maxlength: 50 },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: DEFAULT_ROLE },
    isEmailVerified: { type: Boolean, default: false },
    avatarUrl: { type: String, default: null },
    avatarStorageKey: { type: String, default: null },
    phone: { type: String, default: '', trim: true, maxlength: 30 },
    jobTitle: { type: String, default: '', trim: true, maxlength: 100 },
    timezone: { type: String, default: 'UTC', trim: true, maxlength: 64 },
    language: { type: String, default: 'en', trim: true, maxlength: 10 },
    bio: { type: String, default: '', trim: true, maxlength: 500 },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Added in Phase 8 — see project.model.ts's identical comment on why this
// sits alongside, not instead of, the current regex-based search. `email`/
// `username` already have their own field-level indexes above (from the
// `unique` constraint) which the `$in`-scoped user search also benefits from.
userSchema.index({ firstName: 'text', lastName: 'text' });

export const UserModel = model<IUser>('User', userSchema);
