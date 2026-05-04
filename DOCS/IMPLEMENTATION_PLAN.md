# 📑 IMS Implementation & Specification Plan

This document outlines the strategic phases and specifications used to develop the Incident Management System.

## 🏁 Phase 1: Ingestion & Resilience (The "Shock Absorber")
- **Goal**: Handle 10k signals/sec without data loss.
- **Spec**: Implement BullMQ + Redis Producer-Consumer pattern.
- **Backpressure Strategy**: 
  - The API layer handles zero processing logic. 
  - It validates the schema and traceId, then immediately hands off to Redis.
  - This decouples the ingestion speed from the processing speed.

## 🏁 Phase 2: Intelligence & Deduplication
- **Goal**: Prevent Alert Fatigue.
- **Spec**: Implement atomic debouncing.
- **Logic**: Use Redis `SETNX` with a 10s TTL. If a component is already "alarming," link new signals to the existing Work Item in MongoDB instead of creating a new ticket.

## 🏁 Phase 3: Workflow State Machine
- **Goal**: Enforce strict SRE lifecycle.
- **Spec**: Use the **State Design Pattern**.
- **States**: `OPEN`, `INVESTIGATING`, `RESOLVED`, `CLOSED`.
- **Constraint**: `CLOSED` is unreachable without an RCA object.

## 🏁 Phase 4: Real-time Observability
- **Goal**: Provide a "War Room" dashboard.
- **Spec**: Socket.io + React + Recharts.
- **Metrics**: Real-time throughput (signals/sec) calculated via in-memory aggregators and broadcasted via Redis Pub/Sub.

## 🏁 Phase 5: Chaos Hardening
- **Goal**: Survive infrastructure failures.
- **Spec**: 
  - **Fail-Open**: Mongo failure doesn't stop Postgres creation.
  - **503 Rejection**: API rejects load if Redis is down.
  - **Auto-Escalation**: SLA Bot for P1 -> P0 upgrades.

---
**Guideline Compliance**: This document serves as the "Plans/Spec" requirement for the final submission.
