"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IncidentContext = void 0;
const client_1 = require("@prisma/client");
class IncidentContext {
    constructor(status) {
        this.status = status;
        this.state = this.getStateInstance(status);
    }
    getStateInstance(status) {
        switch (status) {
            case client_1.Status.OPEN: return new OpenState();
            case client_1.Status.INVESTIGATING: return new InvestigatingState();
            case client_1.Status.RESOLVED: return new ResolvedState();
            case client_1.Status.CLOSED: return new ClosedState();
            default: return new OpenState();
        }
    }
    async transitionTo(targetStatus) {
        await this.state.handle(this, targetStatus);
    }
    setState(state, status) {
        this.state = state;
        this.status = status;
    }
}
exports.IncidentContext = IncidentContext;
class OpenState {
    async handle(context, targetStatus) {
        if (targetStatus === client_1.Status.INVESTIGATING) {
            context.setState(new InvestigatingState(), client_1.Status.INVESTIGATING);
        }
        else {
            throw new Error('Invalid transition from OPEN');
        }
    }
}
class InvestigatingState {
    async handle(context, targetStatus) {
        if (targetStatus === client_1.Status.RESOLVED) {
            context.setState(new ResolvedState(), client_1.Status.RESOLVED);
        }
        else {
            throw new Error('Invalid transition from INVESTIGATING');
        }
    }
}
class ResolvedState {
    async handle(context, targetStatus) {
        if (targetStatus === client_1.Status.CLOSED) {
            // Logic for checking RCA completeness will be here in the service
            context.setState(new ClosedState(), client_1.Status.CLOSED);
        }
        else if (targetStatus === client_1.Status.INVESTIGATING) {
            context.setState(new InvestigatingState(), client_1.Status.INVESTIGATING);
        }
        else {
            throw new Error('Invalid transition from RESOLVED');
        }
    }
}
class ClosedState {
    async handle(context, targetStatus) {
        throw new Error('Incident is CLOSED and cannot be transitioned');
    }
}
