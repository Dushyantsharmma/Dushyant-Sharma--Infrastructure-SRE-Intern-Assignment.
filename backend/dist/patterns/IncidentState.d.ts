import { Status } from '@prisma/client';
export interface IncidentState {
    handle(context: IncidentContext, targetStatus: Status): Promise<void>;
}
export declare class IncidentContext {
    private state;
    status: Status;
    constructor(status: Status);
    private getStateInstance;
    transitionTo(targetStatus: Status): Promise<void>;
    setState(state: IncidentState, status: Status): void;
}
