import mongoose, { Document, Schema } from 'mongoose';

export interface ISystemHeartbeat extends Document {
  service: string;
  checkedAt: Date;
  note?: string;
}

const systemHeartbeatSchema = new Schema<ISystemHeartbeat>(
  {
    service: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    checkedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 200,
    },
  },
  {
    timestamps: true,
    collection: 'system_heartbeats',
  }
);

export const SystemHeartbeat =
  mongoose.models.SystemHeartbeat ||
  mongoose.model<ISystemHeartbeat>('SystemHeartbeat', systemHeartbeatSchema);
