"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertingContext = exports.P2AlertingStrategy = exports.P1AlertingStrategy = exports.P0AlertingStrategy = void 0;
const client_1 = require("@prisma/client");
class P0AlertingStrategy {
    async sendAlert(componentId, message) {
        console.log(`[CRITICAL ALERT - P0] Component: ${componentId} - ${message}`);
        // In real life, trigger PagerDuty/Slack/SMS
    }
}
exports.P0AlertingStrategy = P0AlertingStrategy;
class P1AlertingStrategy {
    async sendAlert(componentId, message) {
        console.log(`[HIGH ALERT - P1] Component: ${componentId} - ${message}`);
    }
}
exports.P1AlertingStrategy = P1AlertingStrategy;
class P2AlertingStrategy {
    async sendAlert(componentId, message) {
        console.log(`[NORMAL ALERT - P2] Component: ${componentId} - ${message}`);
    }
}
exports.P2AlertingStrategy = P2AlertingStrategy;
class AlertingContext {
    constructor(severity) {
        switch (severity) {
            case client_1.Severity.P0:
                this.strategy = new P0AlertingStrategy();
                break;
            case client_1.Severity.P1:
                this.strategy = new P1AlertingStrategy();
                break;
            case client_1.Severity.P2:
                this.strategy = new P2AlertingStrategy();
                break;
            default:
                this.strategy = new P2AlertingStrategy();
        }
    }
    async execute(componentId, message) {
        await this.strategy.sendAlert(componentId, message);
    }
}
exports.AlertingContext = AlertingContext;
