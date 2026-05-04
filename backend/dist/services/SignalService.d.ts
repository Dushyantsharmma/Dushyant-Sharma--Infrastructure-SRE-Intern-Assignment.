import { Severity } from '@prisma/client';
declare class SignalService {
    private debounceMap;
    private throughputCounter;
    constructor();
    ingest(data: {
        componentId: string;
        severity: Severity;
        payload: any;
    }): Promise<{
        signalId: import("mongoose").Types.ObjectId;
        incidentId: string;
    }>;
    getSignalsByIncident(incidentId: string): Promise<(import("mongoose").Document<unknown, {}, import("../models/Signal").ISignal, {}, import("mongoose").DefaultSchemaOptions> & import("../models/Signal").ISignal & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    })[]>;
    getAggregations(): Promise<any[]>;
}
declare const _default: SignalService;
export default _default;
