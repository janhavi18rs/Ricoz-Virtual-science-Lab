import mongoose, { Document, Schema } from 'mongoose';
import { ExperimentSubject } from './experiment.model';

export type SubmissionStatus =
  | 'in_progress'
  | 'submitted'
  | 'completed'
  | 'reviewed'
  | 'graded';

export interface ISubmissionObservation {
  timestamp: string;
  note: string;
  metric?: string;
}

export interface ISubmissionAnswer {
  question: string;
  answer: string;
}

export interface ISubmissionMeasurement {
  trialIndex: number;
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
}

export interface ISubmission extends Document {
  schoolId: mongoose.Types.ObjectId;
  classId?: mongoose.Types.ObjectId | null;
  assignmentId?: mongoose.Types.ObjectId | null;
  studentId: mongoose.Types.ObjectId;
  experimentId: mongoose.Types.ObjectId;
  subject: ExperimentSubject;
  status: SubmissionStatus;
  durationMinutes: number;
  score?: number | null;
  observations: ISubmissionObservation[];
  measurements: ISubmissionMeasurement[];
  answers: ISubmissionAnswer[];
  conclusion?: string;
  teacherFeedback?: string;
  reviewedBy?: mongoose.Types.ObjectId | null;
  reviewedAt?: Date | null;
  submittedAt?: Date | null;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const submissionSchema = new Schema<ISubmission>(
  {
    schoolId: {
      type: Schema.Types.ObjectId,
      ref: 'School',
      required: true,
      index: true,
    },
    classId: {
      type: Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
      index: true,
    },
    assignmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Assignment',
      default: null,
      index: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    experimentId: {
      type: Schema.Types.ObjectId,
      ref: 'Experiment',
      required: true,
      index: true,
    },
    subject: {
      type: String,
      enum: ['physics', 'chemistry', 'biology'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['in_progress', 'submitted', 'completed', 'reviewed', 'graded'],
      default: 'in_progress',
      index: true,
    },
    durationMinutes: {
      type: Number,
      default: 15,
      min: 0,
    },
    score: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    observations: {
      type: [
        {
          timestamp: { type: String, required: true },
          note: { type: String, required: true, maxlength: 1000 },
          metric: { type: String, maxlength: 200 },
        },
      ],
      default: [],
    },
    measurements: {
      type: [
        {
          trialIndex: { type: Number, required: true },
          inputs: { type: Schema.Types.Mixed, default: {} },
          outputs: { type: Schema.Types.Mixed, default: {} },
        },
      ],
      default: [],
    },
    answers: {
      type: [
        {
          question: { type: String, required: true, maxlength: 500 },
          answer: { type: String, default: '', maxlength: 2000 },
        },
      ],
      default: [],
    },
    conclusion: {
      type: String,
      trim: true,
      maxlength: 3000,
    },
    teacherFeedback: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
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

submissionSchema.index({ schoolId: 1, completedAt: -1 });
submissionSchema.index({ schoolId: 1, studentId: 1, updatedAt: -1 });
submissionSchema.index({ schoolId: 1, classId: 1, subject: 1, createdAt: -1 });
submissionSchema.index({ experimentId: 1, status: 1, createdAt: -1 });
submissionSchema.index({ subject: 1, status: 1, createdAt: -1 });
submissionSchema.index({ assignmentId: 1, studentId: 1 });

export const Submission =
  mongoose.models.Submission || mongoose.model<ISubmission>('Submission', submissionSchema);
