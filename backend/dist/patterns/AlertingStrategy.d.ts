import { Severity } from '@prisma/client';
export interface AlertingStrategy {
    sendAlert(componentId: string, message: string): Promise<void>;
}
export declare class P0AlertingStrategy implements AlertingStrategy {
    sendAlert(componentId: string, message: string): Promise<void>;
}
export declare class P1AlertingStrategy implements AlertingStrategy {
    sendAlert(componentId: string, message: string): Promise<void>;
}
export declare class P2AlertingStrategy implements AlertingStrategy {
    sendAlert(componentId: string, message: string): Promise<void>;
}
export declare class AlertingContext {
    private strategy;
    constructor(severity: Severity);
    execute(componentId: string, message: string): Promise<void>;
}
