import { Status } from '@prisma/client';
declare class IncidentService {
    getAllIncidents(): Promise<({
        rca: {
            id: string;
            incidentId: string;
            startTime: Date;
            endTime: Date;
            rootCauseCategory: string;
            fixApplied: string;
            preventionSteps: string;
            submittedAt: Date;
        } | null;
    } & {
        id: string;
        componentId: string;
        severity: import(".prisma/client").$Enums.Severity;
        status: import(".prisma/client").$Enums.Status;
        createdAt: Date;
        updatedAt: Date;
        resolvedAt: Date | null;
        closedAt: Date | null;
        mttrMinutes: number | null;
    })[]>;
    getIncidentById(id: string): Promise<({
        rca: {
            id: string;
            incidentId: string;
            startTime: Date;
            endTime: Date;
            rootCauseCategory: string;
            fixApplied: string;
            preventionSteps: string;
            submittedAt: Date;
        } | null;
    } & {
        id: string;
        componentId: string;
        severity: import(".prisma/client").$Enums.Severity;
        status: import(".prisma/client").$Enums.Status;
        createdAt: Date;
        updatedAt: Date;
        resolvedAt: Date | null;
        closedAt: Date | null;
        mttrMinutes: number | null;
    }) | null>;
    updateStatus(id: string, targetStatus: Status): Promise<{
        id: string;
        componentId: string;
        severity: import(".prisma/client").$Enums.Severity;
        status: import(".prisma/client").$Enums.Status;
        createdAt: Date;
        updatedAt: Date;
        resolvedAt: Date | null;
        closedAt: Date | null;
        mttrMinutes: number | null;
    }>;
    submitRca(id: string, rcaData: {
        startTime: Date;
        endTime: Date;
        rootCauseCategory: string;
        fixApplied: string;
        preventionSteps: string;
    }): Promise<any>;
}
declare const _default: IncidentService;
export default _default;
