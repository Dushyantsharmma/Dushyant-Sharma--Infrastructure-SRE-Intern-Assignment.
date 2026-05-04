import { Severity } from '@prisma/client';

export interface AlertingStrategy {
  sendAlert(componentId: string, message: string): Promise<void>;
}

export class P0AlertingStrategy implements AlertingStrategy {
  async sendAlert(componentId: string, message: string): Promise<void> {
    console.log(`[CRITICAL ALERT - P0] Component: ${componentId} - ${message}`);
    // In real life, trigger PagerDuty/Slack/SMS
  }
}

export class P1AlertingStrategy implements AlertingStrategy {
  async sendAlert(componentId: string, message: string): Promise<void> {
    console.log(`[HIGH ALERT - P1] Component: ${componentId} - ${message}`);
  }
}

export class P2AlertingStrategy implements AlertingStrategy {
  async sendAlert(componentId: string, message: string): Promise<void> {
    console.log(`[NORMAL ALERT - P2] Component: ${componentId} - ${message}`);
  }
}

export class AlertingContext {
  private strategy: AlertingStrategy;

  constructor(severity: Severity) {
    switch (severity) {
      case Severity.P0:
        this.strategy = new P0AlertingStrategy();
        break;
      case Severity.P1:
        this.strategy = new P1AlertingStrategy();
        break;
      case Severity.P2:
        this.strategy = new P2AlertingStrategy();
        break;
      default:
        this.strategy = new P2AlertingStrategy();
    }
  }

  async execute(componentId: string, message: string): Promise<void> {
    await this.strategy.sendAlert(componentId, message);
  }
}
