# CloudPulse - Build & Run Instructions

Requirements: Node.js 22+ and a MongoDB instance (local `mongodb://127.0.0.1:27017/cloudpulse` or an Atlas URI).

## 1. Backend (terminal 1)
    cd server
    npm install
    cp .env.example .env        # Windows: copy .env.example .env
    # edit .env: set JWT_SECRET to a random string of 32+ chars, and MONGODB_URI if not local
    npm run dev                 # API + 60s worker on http://localhost:5000

## 2. Frontend (terminal 2)
    cd client
    npm install
    cp .env.example .env        # Windows: copy .env.example .env
    npm run dev                 # http://localhost:5173

Production build of the UI: `npm run build` in client/ (output in client/dist).

## 3. Tests (backend)
    cd server
    npm test
First run downloads a MongoDB binary for mongodb-memory-server (needs internet, ~100MB).

## 4. Demo flow
Register -> "Add Simulator Monitor" -> set simulator to Slow, click Check Now (DEGRADED)
-> Down, Check Now twice (DOWN + 1 incident) -> Acknowledge with a note
-> Healthy, Check Now (incident auto-RESOLVED with duration).
