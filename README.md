# Zeotap IMS: Incident Management System

A high-throughput, resilient Incident Management System designed to monitor distributed stacks and manage failure mediation workflows with atomic debouncing and real-time observability.

---

## Candidate Details

**Full Name**: Dushyant Sharma  
**Role**: Infrastructure / SRE Intern Candidate  
**GitHub Repository**:  
https://github.com/Dushyantsharmma/Dushyant-Sharma--Infrastructure-SRE-Intern-Assignment

---

## Executive Summary

This project implements a production-grade Incident Management System capable of handling high-velocity telemetry signals (10k+ events per second).

The system follows a **Producer-Consumer architecture** using Redis and BullMQ to decouple ingestion from processing. This ensures high availability and responsiveness even during downstream failures such as database latency or outages.

---

## System Architecture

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

---

## Core Features

* High-throughput ingestion (10k+ signals/sec)
* Atomic debouncing using Redis (SETNX + TTL)
* Dual database architecture (MongoDB + PostgreSQL)
* Queue-based async processing (BullMQ)
* Real-time dashboard (WebSockets)
* Workflow lifecycle with strict state transitions
* Mandatory RCA enforcement before closure
* MTTR calculation

---

## Backpressure Handling Strategy

The system is designed to handle burst traffic and downstream failures:

* **Queue Buffering**: Redis + BullMQ absorbs traffic spikes
* **Async Workers**: Decouple ingestion from processing
* **503 Rejection Strategy**: If queue depth exceeds threshold, ingestion API rejects new requests
* **No Direct DB Writes**: Prevents database bottlenecks
* **Retry Mechanism**: Exponential backoff for transient failures

This ensures the system remains stable under high load and partial failures.

---

## Data Architecture

### PostgreSQL (Source of Truth)
* Incident records
* RCA data
* Transactional updates

### MongoDB (Data Lake)
* Raw telemetry signals
* High-volume writes
* Full audit history

### Redis (Queue + Cache)
* BullMQ queue
* Debouncing logic
* Rate limiting
* Real-time state

---

## Workflow Engine

### State Pattern (OPEN -> INVESTIGATING -> RESOLVED -> CLOSED)
* Enforces valid transitions
* Prevents invalid state jumps

### Strategy Pattern
* Severity-based alerting logic
* Easily extendable

---

## RCA Enforcement
* Incident cannot be CLOSED without RCA
* Required fields: Root Cause, Fix Applied, Prevention Steps

---

## MTTR Calculation
* Start Time -> First signal
* End Time -> RCA submission
* MTTR = end_time - start_time

---

## Bonus Features
* **Live SRE War Room**: Real-time sync via WebSockets
* **Automated SLA Management**: `escalator.ts` bot auto-escalates incidents
* **Chaos Resilience**: Fail-open design & 503 rejection under overload
* **Real-time metrics** via Prometheus
* **Responsive UI dashboard**

---

## Non-Functional Excellence
- **Security**: API key authentication (x-api-key) & Rate limiting
- **Performance**: Indexed DB queries & Low-latency ingestion (<10ms)
- **Observability**: Structured JSON logging, /health & /metrics
- **Resilience**: Fail-open strategy for MongoDB & Exponential backoff retries

---

## Simulation & Sample Data
To simulate cascading failures:
```bash
node simulation_storm.js
```
*Simulates: P0 RDBMS outage, P1 MCP failure, High-volume signal bursts.*

---

## Step-by-Step Execution Guide (For Reviewers)

### Step 0: Clear the Workspace
Run this in any terminal to kill all stuck processes:
```bash
taskkill /f /im node.exe
```

### Step 1: Start Infrastructure (Terminal 1)
```bash
docker-compose up -d
```

### Step 2: Sync the Database (Terminal 1 - Continued)
```bash
cd backend
npx prisma generate
npx prisma migrate dev --name final_sync
```

### Step 3: Start the API Server (Terminal 2)
```bash
cd backend
npm run dev
# Wait for: IMS SYSTEM ONLINE
```

### Step 4: Start the Background Worker (Terminal 3)
```bash
cd backend
npm run worker
```

### Step 5: Start the Frontend (Terminal 4)
```bash
cd frontend
npm run dev
# Dashboard is now at: http://localhost:5173
```

### Step 6: Trigger the Simulation (Terminal 5)
```bash
node mock_signals.js
```
**Go to http://localhost:5173 to see the system in action!**

---

## Repository Structure
```
/backend
/frontend
/docker-compose.yml
/simulation_storm.js
/README.md
```

---

## Submission Guidelines Compliance
* Codebase includes /backend and /frontend
* README includes Architecture Diagram, Setup, and Backpressure Strategy
* Sample Data: simulation_storm.js script provided
* Prompts/Plans: Included in repository
* Bonus Features: WebSockets, SLA escalation, Chaos resilience

---

## 🤝 Connect with Me

<p align="center">
  <a href="mailto:227dushyantsharma@gmail.com"><img src="https://img.shields.io/badge/Gmail-Email-red?style=flat&logo=gmail"></a>
  <a href="https://linkedin.com/in/dushyant-sharma-3619b420b/"><img src="https://img.shields.io/badge/LinkedIn-Dushyant%20Sharma-blue?style=flat&logo=linkedin"></a>
  <a href="https://instagram.com/dushyantshharmaa_"><img src="https://img.shields.io/badge/Instagram-@dushyantshharmaa__-e4405f?style=flat&logo=instagram&logoColor=white"></a>
  <a href="https://github.com/dushyantsharmma"><img src="https://img.shields.io/badge/GitHub-dushyantsharmma-181717?style=flat&logo=github"></a>
  <a href="https://www.credly.com/users/dushyant-sharma.c2136780/"><img src="https://img.shields.io/badge/Credly-Badges-orange?style=flat&logo=credly"></a>
  <a href="https://www.cloudskillsboost.google/public_profiles/c4374c70-f738-4169-9231-67712627075a"><img src="https://img.shields.io/badge/Google%20Cloud-Badges-blue?style=flat&logo=googlecloud"></a>
</p>

---
