

# CloudPulse — API Health Monitor & Incident Tracker

A lightweight, self-hosted MERN observability and incident triage platform built for continuous HTTP health probing, incident lifecycle management, and rolling latency and uptime analytics.

## 1. Problem Statement

Engineering teams rely on internal microservices and third-party APIs that can fail silently or degrade before users report outages. Enterprise monitoring suites can be unnecessarily heavy for small teams, while basic cron scripts may generate excessive alerts from temporary network failures.

CloudPulse provides automated HTTP health probing, consecutive-failure-based status transitions, incident tracking, rolling uptime and latency analytics, and a built-in Failure Simulator for controlled demonstrations.

## 2. Key Features

- **JWT Authentication:** User registration and login with bcrypt password hashing and JWT-based authentication.
- **Monitor Management:** Create, view, update and delete API monitors.
- **Automated and On-Demand Probing:** HTTP health checks using Node.js `fetch()`, `AbortController` timeouts and latency measurement.
- **Noise-Resistant Incident Engine:** Status transitions using `PENDING`, `UP`, `DEGRADED` and `DOWN` states, with configurable failure thresholds.
- **Incident Management:** Automatic incident creation on qualifying failures and resolution when a monitor recovers.
- **MongoDB Analytics:** Uptime and latency statistics over rolling 24-hour and 7-day periods.
- **Telemetry Retention:** MongoDB TTL-based retention for check logs.
- **Built-In Failure Simulator:** Switch between Healthy 200, Slow 2000ms and Down 500 responses directly from the application.
- **Dashboard:** Monitor status, uptime, latency and incident information in one interface.

## 3. Tech Stack

### Backend
- Node.js 22
- Express 5
- MongoDB
- Mongoose 9
- Zod
- JSON Web Tokens (`jsonwebtoken`)
- `bcryptjs`
- `node-cron`

### Frontend
- React 19
- Vite 6
- Tailwind CSS 4
- Recharts
- Axios
- Lucide React

### Testing
- Jest
- Supertest
- `mongodb-memory-server`

## 4. Project Structure

```text
cloudpulse/
├── client/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   └── pages/
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   ├── tests/
│   └── package.json
│
├── README.md
├── SETUP.md
└── .gitignore
```

## 5. Local Setup

### Prerequisites

- Node.js v22 or later
- npm
- MongoDB running locally or a MongoDB Atlas connection URI
- Git

### Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd cloudpulse
```

### Backend Setup

```bash
cd server
npm install
cp .env.example .env
```

Update the `.env` file with your MongoDB connection string and a secure JWT secret.

Example configuration:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/cloudpulse
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
CHECK_INTERVAL_CRON=*/1 * * * *
```

Start the backend:

```bash
npm run dev
```

The API will be available at:

```text
http://localhost:5000
```

### Frontend Setup

Open another terminal from the project root:

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open the application:

```text
http://localhost:5173
```

Register an account and log in to access the dashboard.

### Trying the Failure Simulator

1. Open the CloudPulse dashboard.
2. Add a Simulator Monitor.
3. Use the simulator controls to select a response:
   - **Healthy 200:** Simulates a successful API response.
   - **Slow 2000ms:** Simulates a delayed API response.
   - **Down 500:** Simulates a server failure.
4. Trigger a manual check or wait for the scheduled monitoring cycle.
5. Observe the monitor status and incident updates.

## 6. Automated Testing

The backend includes Jest and Supertest test files.

To run the test suite:

```bash
cd server
npm test
```

The test configuration uses `mongodb-memory-server` for an isolated MongoDB test environment. The MongoDB binary may need to be downloaded the first time the tests are run.

**Note:** Test execution and results should be verified in the target environment before treating the test suite as passing.

## 7. REST API Overview

Base URL:

```text
/api
```

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | Authenticate a user |
| GET | `/auth/me` | Get current user information |

### Monitors

| Method | Endpoint | Description |
|---|---|---|
| GET | `/monitors` | List monitors |
| POST | `/monitors` | Create a monitor |
| GET | `/monitors/:id` | Get monitor details |
| PATCH | `/monitors/:id` | Update a monitor |
| DELETE | `/monitors/:id` | Delete a monitor |
| POST | `/monitors/:id/check` | Trigger a manual health check |

### Incidents

| Method | Endpoint | Description |
|---|---|---|
| GET | `/incidents` | List incidents |
| PATCH | `/incidents/:id` | Update an incident |

### Simulator and Health

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | API health endpoint |
| GET | `/simulator/target` | Get simulator target |
| GET | `/simulator/mode` | Get simulator mode |
| POST | `/simulator/mode` | Change simulator mode |

## 8. Monitoring and Incident Lifecycle

CloudPulse uses monitor status transitions to represent API health.

```text
              Health Check
                   |
                   v
             Check Response
                   |
          +--------+--------+
          |                 |
       Success            Failure
          |                 |
          v                 v
   Evaluate Latency   Increment Failure
          |             Counter
          |                 |
     +----+----+            v
     |         |      Threshold Reached?
   Normal    Slow          |
     |         |       +---+---+
     v         v       |       |
    UP     DEGRADED    No     Yes
                              |
                              v
                             DOWN
                              |
                              v
                      Create Incident
                              |
                              v
                      Successful Check
                              |
                              v
                      Resolve Incident
```

The failure threshold helps avoid creating incidents from isolated transient failures. When a monitor recovers, its associated open incident can be resolved.

## 9. Known Limitations and Future Improvements

1. **Single-Instance Cron Execution:** The monitoring worker uses in-process `node-cron` scheduling. A distributed queue such as BullMQ with Redis or a leader-election mechanism would be more suitable for horizontal scaling.

2. **Polling vs. Real-Time Updates:** The frontend uses periodic polling to refresh active views. WebSockets or Server-Sent Events could provide more immediate updates.

3. **SSRF Protection:** Production deployments should strengthen URL validation and DNS/IP resolution checks to prevent access to private, loopback and link-local network ranges.

4. **Notification Channels:** Incidents are currently managed within the application. Future versions could integrate email, Slack or PagerDuty notifications.

5. **Deployment:** Production deployment would benefit from containerisation, centralised logging, monitoring and a dedicated background worker.

## 10. AI Tool Usage — CodeZero

CodeZero was used through the required VS Code extension to analyse the existing CloudPulse repository.

### Activity 1 — Repository Architecture Analysis

**Task:**

Understand the existing project structure and identify how the frontend, backend, authentication, monitoring and incident-management components work together.

**How CodeZero Helped:**

- Analysed the frontend and backend project structure.
- Identified the main API routes and database models.
- Reviewed the authentication flow.
- Examined the monitoring worker and incident-handling logic.
- Identified potential security, reliability and scalability improvements.

**What I Independently Verified:**

- Started the backend and frontend applications.
- Registered and logged into the application.
- Created a monitor using the built-in simulator.
- Triggered a simulated HTTP 500 failure.
- Observed the monitor transition to DOWN and an incident being created.
- Restored the simulator to Healthy 200 and verified that the monitor recovered and the incident was resolved.
- Added a post-mortem note to the resolved incident.

**Final Outcome:**

Gained an understanding of the existing application architecture and identified areas for future improvement. CodeZero was used for repository analysis and did not generate or modify the application implementation during this activity.

## 11. Screenshots and Demo

Screenshots demonstrating the application's functionality will be included in this section.

Recommended screenshots:

1. Dashboard showing monitor health and analytics.
2. Dashboard showing a simulated failure.
3. Monitor detail page showing latency information.
4. Incidents page showing a resolved incident and its post-mortem note.
5. Simulator controls showing the available response modes.

## 12. Conclusion

CloudPulse demonstrates how a MERN-stack application can be used to monitor HTTP endpoints, track service health, manage incidents and visualise performance metrics.

The built-in simulator makes it possible to demonstrate the monitoring and incident lifecycle without depending on an external API outage.

---

**Project:** CloudPulse — API Health Monitor & Incident Tracker  
**Stack:** MongoDB, Express, React, Node.js  
**Purpose:** API monitoring, incident management and observability

