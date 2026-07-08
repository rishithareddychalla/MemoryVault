# ChronoVault – Digital Time Capsule (Fullstack Edition)

ChronoVault is a premium digital time capsule web application designed to help users preserve digital memories (notes, files, images, voice recordings) today and unlock them at a scheduled timestamp in the future. 

Built with **Next.js (App Router)** for a high-performance interactive frontend and **Node.js (Express & Sequelize)** for a secure API backend.

---

## Repository Structure

The project is structured as a clean monorepo:
* **`frontend/`**: Next.js React application (App Router, globals & modular styling, Chart.js).
* **`backend/`**: Node.js Express server using Sequelize ORM.
  * Local development uses a local serverless **SQLite** file (`database.sqlite`) which requires zero database configurations to run out of the box.
  * Production environments automatically connect to a **PostgreSQL** database if a `DATABASE_URL` environment variable is defined.

---

## Local Development Guidelines

Follow these simple steps to run the fullstack application on your local machine:

### 1. Start the Backend API Server
Open a terminal in the root directory:
```bash
cd backend
npm install
npm run dev
```
The Express server will start on **`http://localhost:5000`** and automatically initialize/sync the SQLite schema in `backend/database.sqlite`.

### 2. Start the Next.js Frontend Development Server
Open a second terminal window in the root directory:
```bash
cd frontend
npm install
npm run dev
```
The Next.js hot-reloaded development server will start on **`http://localhost:3000`**. You can open it in your browser to inspect the application.

---

## Production Deployment Procedures

This fullstack architecture is designed to be easily deployed to **Vercel** (for the frontend) and **Render** (for the backend).

### A. Deploy Backend on Render (Render.com)

Render hosts Node.js services and provides free managed PostgreSQL databases.

1. **Create a PostgreSQL Database**:
   * On Render Dashboard, click **New +** and select **PostgreSQL**.
   * Fill in your database name (e.g. `chronovault-db`) and click **Create Database**.
   * Copy the **Internal Database URL** or **External Database URL** (e.g., `postgresql://db_user:password@host/db_name`).

2. **Deploy Web Service**:
   * Click **New +** and select **Web Service**.
   * Connect your GitHub repository.
   * Configure settings:
     * **Name**: `chronovault-backend`
     * **Root Directory**: `backend` (CRITICAL: tells Render to run only the backend directory code)
     * **Language**: `Node`
     * **Build Command**: `npm install`
     * **Start Command**: `node server.js`
   * Under the **Environment** section, click **Add Environment Variable**:
     * `DATABASE_URL` = (Paste the copied PostgreSQL URL from Step 1)
     * `PORT` = `5000` (Optional, Render assigns ports dynamically)
   * Click **Deploy Web Service**. Render will build the server, initialize the tables inside PostgreSQL, and output your live API URL (e.g., `https://chronovault-backend.onrender.com`).

---

### B. Deploy Frontend on Vercel (Vercel.com)

Vercel provides seamless optimizations and edge network delivery for Next.js apps.

1. **Initialize Project**:
   * On Vercel Dashboard, click **Add New** and select **Project**.
   * Import your GitHub repository containing ChronoVault.
2. **Configure Settings**:
   * **Framework Preset**: `Next.js` (detected automatically).
   * **Root Directory**: Click Edit and select **`frontend`** (CRITICAL: tells Vercel to compile only the frontend Next.js app).
   * **Build & Development Settings**: Keep defaults.
3. **Set Environment Variables**:
   * Expand the Environment Variables panel and add:
     * **`NEXT_PUBLIC_API_URL`** = `https://chronovault-backend.onrender.com` (Use your live Render backend URL)
4. **Deploy**:
   * Click **Deploy**. Vercel will compile, optimize, and launch your application, giving you a custom domain (e.g. `https://chronovault.vercel.app`).

---

## Premium Features & Architecture Highlights

1. **Symmetrical Audio wave visualizer**: Leverages the browser Web Audio API `AudioContext` and `AnalyserNode` to render interactive sound wave bars inside the Sealing Wizard while recording base64 voice notes.
2. **Double-Ended Security Lock**: Unlocked capsules decrypted payloads are only parsed client-side, and **the backend API blocks transmitting message texts, image blobs, voice recordings, and file attachments** in JSON queries if the lock threshold date is in the future.
3. **Zero Configuration database adapter**: Sequelize ORM automatically connects to SQLite locally, allowing a zero-setup local dev experience, but scales instantly to secure cloud PostgreSQL connections in production.
4. **Responsive Monorepo layout**: Fully optimized for mobile screens using CSS media blocks and bottom nav-bar wrappers, keeping UI aesthetics uniform on any device.
