import mongoose, { Document } from 'mongoose';
export interface ISignal extends Document {
    componentId: string;
    severity: string;
    payload: any;
    timestamp: Date;
    incidentId?: string;
}
declare const _default: mongoose.Model<ISignal, {}, {}, {}, mongoose.Document<unknown, {}, ISignal, {}, mongoose.DefaultSchemaOptions> & ISignal & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ISignal>;
export default _default;
