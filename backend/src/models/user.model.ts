import mongoose, { Document, Schema } from 'mongoose';
import { UserRole } from '../utils/authTokens';

export type UserStatus = 'invited' | 'active' | 'deactivated';

export interface IUser extends Document {
  email: string;
  passwordHash?: string | null;
  firstName: string;
  lastName: string;
  role: UserRole;
  schoolId: mongoose.Types.ObjectId | null;
  status: UserStatus;
  bio?: string;
  gradeOrSubject?: string;
  tokenVersion: number;
  refreshTokenHash?: string | null;
  inviteTokenHash?: string | null;
  inviteExpiresAt?: Date | null;
  lastLoginAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      select: false,
      default: null,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 60,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 60,
    },
    role: {
      type: String,
      enum: ['student', 'teacher', 'school_admin', 'platform_admin'],
      required: true,
    },
    schoolId: {
      type: Schema.Types.ObjectId,
      ref: 'School',
      default: null,
    },
    status: {
      type: String,
      enum: ['invited', 'active', 'deactivated'],
      default: 'active',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    gradeOrSubject: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    refreshTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    inviteTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    inviteExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        Reflect.deleteProperty(ret, 'passwordHash');
        Reflect.deleteProperty(ret, 'refreshTokenHash');
        Reflect.deleteProperty(ret, 'inviteTokenHash');
        Reflect.deleteProperty(ret, 'inviteExpiresAt');
        Reflect.deleteProperty(ret, '__v');
        return ret;
      },
    },
  }
);

userSchema.index({ schoolId: 1, role: 1, status: 1 });

userSchema.pre('validate', function (next) {
  if (this.role === 'platform_admin') {
    this.schoolId = null;
  } else if (!this.schoolId) {
    this.invalidate('schoolId', 'schoolId is required for non-platform_admin users');
  }
  next();
});

export const User = mongoose.models.User || mongoose.model<IUser>('User', userSchema);
