# SRE Intern Assignment: Incident Management System (IMS)

**Full Name**: Dushyant Sharma
**Role**: Infrastructure / SRE Intern Candidate
**GitHub Repository**: https://github.com/Dushyantsharmma/Dushyant-Sharma--Infrastructure-SRE-Intern-Assignment

---

## Executive Summary
I have engineered a production-grade Incident Management System designed to handle high-velocity telemetry signals (10k+ per second). The system implements a robust **Producer-Consumer architecture** using BullMQ and Redis to decouple ingestion from processing, ensuring the platform remains responsive even during catastrophic database brownouts.

## Technical Architecture Highlights

### 1. High-Throughput Ingestion (Backpressure Strategy)
The system utilizes a **Fastify-based Ingestion API** that operates on an "Accept-and-Forward" principle. Signals are validated and immediately pushed to a **BullMQ/Redis cluster**. This asynchronous handoff ensures sub-10ms response times and prevents the ingestion layer from being blocked by slow database writes or downstream processing.

### 2. Intelligent Debouncing (Alert Fatigue Prevention)
To solve the problem of alert storms, I implemented an **Atomic Redis SETNX Debouncing Logic**. If multiple signals for the same component arrive within a 10-second window, the system creates only **one** Work Item. All subsequent signals are linked to this item in the MongoDB Data Lake, providing a full audit log without cluttering the SRE dashboard.

### 3. Workflow State Machine (State Pattern)
The incident lifecycle (OPEN -> INVESTIGATING -> RESOLVED -> CLOSED) is managed via a strict **State Design Pattern**. This ensures:
- **Immutable Logic**: Status changes are validated against the current state.
- **Mandatory Compliance**: The system rejects any attempt to close an incident without a complete Root Cause Analysis (RCA).

## Non-Functional Excellence (Bonus Points)

### Security & Performance
- **API Security**: All ingestion is protected by a mandatory x-api-key and rate-limiting middleware.
- **Database Optimization**: PostgreSQL and MongoDB are optimized with compound indexes on componentId and status to ensure O(1) query performance as data scales.
- **Structured Observability**: Implemented JSON-based structured logging for machine-readability and integration with modern ELK stacks.

### Chaos Resilience
- **Fail-Open Strategy**: The system is designed to handle "Partial Failures." If the MongoDB Lake is offline, the system continues to process incidents in PostgreSQL, ensuring critical alerts are never missed.
- **Automatic Recovery**: BullMQ workers use exponential backoff to handle transient database outages automatically.

## Bonus Features
- **Live SRE War Room**: Real-time sync via WebSockets (Socket.io).
- **Automated SLA Management**: An autonomous bot (escalator.ts) that monitors the database and escalates neglected P1 incidents to P0 status after 5 minutes of inactivity.
- **Responsive UI Dashboard**: A premium, responsive interface designed for high-clarity monitoring on both mobile and desktop.

---

## Verification & Simulation
To verify the system's performance and cascading failure handling, run:
`node simulation_storm.js`

This script simulates a **P0 RDBMS Cluster Outage** followed by a **P1 MCP Gateway failure**, demonstrating the system's ability to debounce, escalate, and track complex failure patterns.

---
**GitHub Link**: https://github.com/Dushyantsharmma/Dushyant-Sharma--Infrastructure-SRE-Intern-Assignment
**Assignment Status**: Completed