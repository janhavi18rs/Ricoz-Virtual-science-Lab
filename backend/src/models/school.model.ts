import mongoose, { Document, Schema } from 'mongoose';

export type SchoolStatus = 'pending' | 'active' | 'deactivated' | 'suspended' | 'trial';
export type SubscriptionTier = 'free' | 'standard' | 'enterprise';

export interface ISchoolSettings {
  allowStudentSelfExploration: boolean;
  requireTeacherApprovalForLateSubmissions: boolean;
  defaultAcademicYear: string;
  enabledSubjects: ('physics' | 'chemistry' | 'biology')[];
}

export interface ISchool extends Document {
  name: string;
  code: string;
  contactEmail: string;
  country?: string;
  phone?: string;
  address?: string;
  description?: string;
  status: SchoolStatus;
  subscriptionTier: SubscriptionTier;
  maxStudents: number;
  maxTeachers: number;
  settings: ISchoolSettings;
  createdAt: Date;
  updatedAt: Date;
}

const schoolSchema = new Schema<ISchool>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9-]+$/,
      maxlength: 60,
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    country: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 40,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 250,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'deactivated', 'suspended', 'trial'],
      default: 'active',
      index: true,
    },
    subscriptionTier: {
      type: String,
      enum: ['free', 'standard', 'enterprise'],
      default: 'standard',
    },
    maxStudents: {
      type: Number,
      default: 500,
      min: 1,
    },
    maxTeachers: {
      type: Number,
      default: 50,
      min: 1,
    },
    settings: {
      allowStudentSelfExploration: { type: Boolean, default: true },
      requireTeacherApprovalForLateSubmissions: { type: Boolean, default: false },
      defaultAcademicYear: { type: String, default: '2026-2027', trim: true, maxlength: 30 },
      enabledSubjects: {
        type: [String],
        enum: ['physics', 'chemistry', 'biology'],
        default: ['physics', 'chemistry', 'biology'],
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        Reflect.deleteProperty(ret, '__v');
        return ret;
      },
    },
  }
);

export const School =
  mongoose.models.School || mongoose.model<ISchool>('School', schoolSchema);
