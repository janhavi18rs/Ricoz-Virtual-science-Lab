import mongoose, { Document, Schema } from 'mongoose';

export type ClassSubject = 'physics' | 'chemistry' | 'biology' | 'general_science';

export interface IClass extends Document {
  schoolId: mongoose.Types.ObjectId;
  name: string;
  code?: string;
  subject: ClassSubject;
  gradeLevel: string;
  academicYear: string;
  description?: string;
  teacherIds: mongoose.Types.ObjectId[];
  studentIds: mongoose.Types.ObjectId[];
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const classSchema = new Schema<IClass>(
  {
    schoolId: {
      type: Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 30,
    },
    subject: {
      type: String,
      enum: ['physics', 'chemistry', 'biology', 'general_science'],
      required: true,
    },
    gradeLevel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
      default: '2026-2027',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
    },
    teacherIds: {
      type: [Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    studentIds: {
      type: [Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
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

classSchema.index({ schoolId: 1, academicYear: 1, isArchived: 1 });
classSchema.index({ schoolId: 1, teacherIds: 1 });
classSchema.index({ schoolId: 1, studentIds: 1 });

export const ClassModel =
  mongoose.models.Class || mongoose.model<IClass>('Class', classSchema);
