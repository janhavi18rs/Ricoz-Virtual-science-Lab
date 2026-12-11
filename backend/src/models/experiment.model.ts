import mongoose, { Document, Schema } from 'mongoose';

export type ExperimentSubject = 'physics' | 'chemistry' | 'biology';
export type ExperimentStatus = 'draft' | 'in_review' | 'published' | 'archived';
export type ExperimentReviewStatus = 'pending_review' | 'approved' | 'changes_requested';
export type ExperimentDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type SimulationControlType = 'slider' | 'toggle' | 'select' | 'button';

export interface ISimulationControlOption {
  label: string;
  value: string | number;
}

export interface ISimulationControlConfig {
  key: string;
  label: string;
  type: SimulationControlType;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: string | number | boolean;
  options?: ISimulationControlOption[];
  actionKey?: string;
  actionPayload?: Record<string, unknown>;
}

export interface ISimulationOutputConfig {
  key: string;
  label: string;
  unit?: string;
  precision?: number;
}

export interface ISimulationChartConfig {
  title: string;
  xKey: string;
  xLabel: string;
  yKey: string;
  yLabel: string;
}

export interface ISimulationConfig {
  visualType: string;
  timeMode: 'continuous' | 'step';
  controls: ISimulationControlConfig[];
  outputs: ISimulationOutputConfig[];
  chart?: ISimulationChartConfig;
  defaultParameters: Record<string, string | number | boolean>;
}

export interface IExperimentQuestion {
  id: string;
  prompt: string;
  hint?: string;
}

export interface ISubjectMatterReviewChecklist {
  formulasVerified: boolean;
  safetyVerified: boolean;
  objectivesAligned: boolean;
}

export interface IExperiment extends Document {
  title: string;
  slug: string;
  subject: ExperimentSubject;
  topic?: string;
  gradeLevels: string[];
  difficulty: ExperimentDifficulty;
  estimatedDurationMinutes: number;
  simulationKey: string;
  simulationConfig?: ISimulationConfig;
  summary: string;
  description: string;
  theory?: string;
  prerequisites: string[];
  learningObjectives: string[];
  safetyInstructions: string[];
  procedureSteps: string[];
  questions: IExperimentQuestion[];
  status: ExperimentStatus;
  reviewStatus: ExperimentReviewStatus;
  reviewChecklist: ISubjectMatterReviewChecklist;
  reviewNotes?: string;
  reviewedBy?: mongoose.Types.ObjectId | null;
  reviewedAt?: Date | null;
  publishedAt?: Date | null;
  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const experimentSchema = new Schema<IExperiment>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9-]+$/,
      maxlength: 120,
    },
    subject: {
      type: String,
      enum: ['physics', 'chemistry', 'biology'],
      required: true,
      index: true,
    },
    topic: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'General',
    },
    gradeLevels: {
      type: [String],
      default: ['Grade 9', 'Grade 10'],
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate',
    },
    estimatedDurationMinutes: {
      type: Number,
      default: 30,
      min: 5,
      max: 180,
    },
    simulationKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    simulationConfig: {
      type: Schema.Types.Mixed,
      default: null,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    theory: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: '',
    },
    prerequisites: {
      type: [String],
      default: [],
    },
    learningObjectives: {
      type: [String],
      default: [],
    },
    safetyInstructions: {
      type: [String],
      default: [],
    },
    procedureSteps: {
      type: [String],
      default: [],
    },
    questions: {
      type: [
        {
          id: { type: String, required: true },
          prompt: { type: String, required: true, maxlength: 500 },
          hint: { type: String, maxlength: 300 },
        },
      ],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'in_review', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    reviewStatus: {
      type: String,
      enum: ['pending_review', 'approved', 'changes_requested'],
      default: 'pending_review',
      index: true,
    },
    reviewChecklist: {
      formulasVerified: { type: Boolean, default: false },
      safetyVerified: { type: Boolean, default: false },
      objectivesAligned: { type: Boolean, default: false },
    },
    reviewNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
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
    publishedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

experimentSchema.index({ subject: 1, status: 1, createdAt: -1 });

export const Experiment =
  mongoose.models.Experiment || mongoose.model<IExperiment>('Experiment', experimentSchema);
