import mongoose, { Document, Schema } from 'mongoose';
import { ExperimentSubject } from './experiment.model';

export interface IPlatformSetting extends Document {
  key: 'global';
  platformName: string;
  supportEmail: string;
  maintenanceMode: boolean;
  allowSelfExploration: boolean;
  requireContentReviewBeforePublish: boolean;
  enabledSubjects: ExperimentSubject[];
  defaultSchoolQuotas: {
    maxStudents: number;
    maxTeachers: number;
  };
  adminPermissions: {
    allowSchoolAdminUserCreation: boolean;
    allowSchoolAdminInvites: boolean;
    allowTeacherCustomInstructions: boolean;
    allowStudentExportReports: boolean;
  };
  updatedBy?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const platformSettingSchema = new Schema<IPlatformSetting>(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
      immutable: true,
    },
    platformName: {
      type: String,
      default: 'Virtual Science Lab',
      trim: true,
      maxlength: 120,
    },
    supportEmail: {
      type: String,
      default: 'support@vslab.io',
      trim: true,
      lowercase: true,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    allowSelfExploration: {
      type: Boolean,
      default: true,
    },
    requireContentReviewBeforePublish: {
      type: Boolean,
      default: true,
    },
    enabledSubjects: {
      type: [String],
      enum: ['physics', 'chemistry', 'biology'],
      default: ['physics', 'chemistry', 'biology'],
    },
    defaultSchoolQuotas: {
      maxStudents: { type: Number, default: 500, min: 1 },
      maxTeachers: { type: Number, default: 50, min: 1 },
    },
    adminPermissions: {
      allowSchoolAdminUserCreation: { type: Boolean, default: true },
      allowSchoolAdminInvites: { type: Boolean, default: true },
      allowTeacherCustomInstructions: { type: Boolean, default: true },
      allowStudentExportReports: { type: Boolean, default: true },
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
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

export const PlatformSetting =
  mongoose.models.PlatformSetting ||
  mongoose.model<IPlatformSetting>('PlatformSetting', platformSettingSchema);
