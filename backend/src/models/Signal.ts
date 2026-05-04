import mongoose, { Schema, Document } from 'mongoose';

export interface ISignal extends Document {
  componentId: string;
  severity: string;
  payload: any;
  timestamp: Date;
  incidentId?: string;
}

const SignalSchema: Schema = new Schema({
  componentId: { type: String, required: true, index: true },
  severity: { type: String, required: true },
  payload: { type: Schema.Types.Mixed, required: true },
  timestamp: { type: Date, default: Date.now },
  incidentId: { type: String, index: true },
});

// For high-throughput aggregations
SignalSchema.index({ componentId: 1, timestamp: -1 });
SignalSchema.index({ incidentId: 1 });

export default mongoose.model<ISignal>('Signal', SignalSchema);
