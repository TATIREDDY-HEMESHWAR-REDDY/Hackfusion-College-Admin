# HackFusion 2.0: College Admin Platform

## 🎯 Overview
This project is a College Administration Platform developed during the HackFusion 2.0 hackathon. It is designed to act as a centralized hub for managing college data, integrating various administrative services into a unified interface.

## 🚀 Key Features
- **Centralized Dashboard**: A unified frontend for accessing administrative tools.
- **REST API Subsystem**: Interacts seamlessly with the frontend to deliver dynamic content.
- **Scalable Database**: Utilizes MongoDB and Mongoose for efficient querying of student and administrative records.

## 🛠️ Technology Stack
- **Frontend**: React.js / Node Environment
- **Backend**: Node.js, Express.js
- **Database**: MongoDB (via `mongoose`)
- **Utilities**: `dotenv` for environment configurations, `cors` for API security, `nodemon` for active development.

## 💻 How to Run

### Backend Server
1. Navigate to the `backend` folder (or root if scripts are combined).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file with your connection strings (e.g., `MONGO_URI`).
4. Start the server:
   ```bash
   npm run start 
   # or specific nodemon scripts defined in package.json
   ```

### Frontend Dashboard
1. Navigate to the `frontend` folder.
2. Install UI dependencies:
   ```bash
   npm install
   ```
3. Start the application:
   ```bash
   npm start
   # Typically runs at http://localhost:3000
   ```