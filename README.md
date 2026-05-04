# 🛡️ Zeotap IMS: Incident Management System

A high-throughput, resilient Incident Management System designed to monitor distributed stacks and manage failure mediation workflows with atomic debouncing and real-time observability.

## 🏗️ System Architecture

```mermaid
graph TD
    A[Telemetry Sources] -->|POST /api/ingest| B[Fastify Ingestion API]
    B -->|Atomic Debounce| C[Redis]
    B -->|Queue Job| D[BullMQ Queue]
    D -->|Process| E[Node.js Worker]
    E -->|Write Lake| F[(MongoDB)]
    E -->|Write Truth| G[(PostgreSQL)]
    H[SRE Dashboard] -->|WebSocket| B
    H -->|API Calls| B
    I[Escalator Bot] -->|SLA Monitor| G
```

## 🚀 Key Features

- **High-Throughput Ingestion**: Handles 10k+ signals/sec using a Producer-Consumer architecture.
- **Atomic Debouncing**: Uses Redis `SETNX` logic to prevent alert fatigue (1 incident per 10s window per component).
- **Dual-Sink Storage**: 
  - **MongoDB**: Schema-less data lake for raw telemetry.
  - **PostgreSQL**: Transactional source of truth for Incidents and RCAs.
- **Workflow State Machine**: Implements the **State Pattern** (OPEN → INVESTIGATING → RESOLVED → CLOSED).
- **Real-time Observability**: Live metrics and incident feed via Socket.io and Prometheus.
- **Auto-Escalation**: SLA Bot automatically upgrades neglected P1s to P0 status.

## 🛠️ Tech Stack & Justification

| Component | Tech | Why? |
| :--- | :--- | :--- |
| **Backend** | Fastify | Extremely low overhead; perfect for high-throughput APIs. |
| **Worker** | BullMQ (Redis) | Robust message queuing with built-in retry and backoff logic. |
| **Primary DB** | PostgreSQL | ACID compliance is mandatory for incident state and RCAs. |
| **Telemetry DB** | MongoDB | High-write throughput and flexible schema for raw error payloads. |
| **Real-time** | Socket.io | Bi-directional sync for the SRE "War Room" experience. |
| **ORM** | Prisma | Type-safe database interactions and reliable migrations. |

## 🏁 Setup Instructions

### 1. Prerequisites
- Docker & Docker Desktop
- Node.js (v18+)

### 2. Infrastructure Setup
```bash
docker-compose up -d
```

### 3. Backend Setup
```bash
cd backend
npm install
npx prisma migrate dev
npm run dev
```

### 4. Worker & Escalator Setup
```bash
# In separate terminals
npm run worker
npx ts-node src/escalator.ts
```

### 5. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## 🛡️ Non-Functional Excellence (Bonus Points)

- **Security Layer**: 
  - **API Key Authentication**: All ingestion endpoints are secured with a mandatory `x-api-key`.
  - **Rate Limiting**: Implemented `@fastify/rate-limit` to prevent ingestion DDoS attacks.
- **High Performance**:
  - **DB Indexing**: Optimized PostgreSQL and MongoDB with indexes on `componentId` and `status`.
  - **Structured Logging**: Production-grade JSON logging for machine-readability.
- **Chaos Resilience**:
  - **Fail-Open Strategy**: System continues to function even if the MongoDB Data Lake is down.
  - **Backpressure**: Decoupled ingestion via BullMQ ensures the API never crashes under load.

## 🧪 Sample Outage Simulation
We provide a dedicated script to mock a cascading failure across the stack (RDBMS outage → MCP Gateway failure):
```bash
node simulation_storm.js
```

---
**Developed for the Zeotap SRE Internship Assignment.** 🏆
