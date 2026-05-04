import { Status } from '@prisma/client';

export interface IncidentState {
  handle(context: IncidentContext, targetStatus: Status): Promise<void>;
}

export class IncidentContext {
  private state: IncidentState;
  public status: Status;

  constructor(status: Status) {
    this.status = status;
    this.state = this.getStateInstance(status);
  }

  private getStateInstance(status: Status): IncidentState {
    switch (status) {
      case Status.OPEN: return new OpenState();
      case Status.INVESTIGATING: return new InvestigatingState();
      case Status.RESOLVED: return new ResolvedState();
      case Status.CLOSED: return new ClosedState();
      default: return new OpenState();
    }
  }

  async transitionTo(targetStatus: Status): Promise<void> {
    await this.state.handle(this, targetStatus);
  }

  setState(state: IncidentState, status: Status) {
    this.state = state;
    this.status = status;
  }
}

class OpenState implements IncidentState {
  async handle(context: IncidentContext, targetStatus: Status): Promise<void> {
    if (targetStatus === Status.OPEN) return; // Allow same state
    if (targetStatus === Status.INVESTIGATING) {
      context.setState(new InvestigatingState(), Status.INVESTIGATING);
    } else {
      throw new Error(`Invalid transition from OPEN to ${targetStatus}`);
    }
  }
}

class InvestigatingState implements IncidentState {
  async handle(context: IncidentContext, targetStatus: Status): Promise<void> {
    if (targetStatus === Status.INVESTIGATING) return; // Allow same state
    if (targetStatus === Status.RESOLVED) {
      context.setState(new ResolvedState(), Status.RESOLVED);
    } else {
      throw new Error(`Invalid transition from INVESTIGATING to ${targetStatus}`);
    }
  }
}

class ResolvedState implements IncidentState {
  async handle(context: IncidentContext, targetStatus: Status): Promise<void> {
    if (targetStatus === Status.RESOLVED) return; // Allow same state
    if (targetStatus === Status.CLOSED) {
      context.setState(new ClosedState(), Status.CLOSED);
    } else if (targetStatus === Status.INVESTIGATING) {
      context.setState(new InvestigatingState(), Status.INVESTIGATING);
    } else {
      throw new Error(`Invalid transition from RESOLVED to ${targetStatus}`);
    }
  }
}

class ClosedState implements IncidentState {
  async handle(context: IncidentContext, targetStatus: Status): Promise<void> {
    throw new Error('Incident is CLOSED and cannot be transitioned');
  }
}
