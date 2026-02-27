# Grovyn Backend API

## 📖 Project Overview
The Grovyn Backend is a robust, production-ready REST API built with Node.js, Express, and MongoDB. It powers user authentication, tiered content access (Free vs. Premium), and platform payments. The system is designed to gracefully handle multi-device sessions, prevent common vulnerabilities (e.g., DoS via payload limits, NoSQL injection via Joi validation), and smartly throttle abusive requests, all while providing an administrative dashboard to monitor transactions and platform growth.

## 🛠️ Tech Stack Used
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB (via Mongoose ODM)
- **Authentication:** JSON Web Tokens (JWT) & bcrypt (password hashing)
- **Validation:** Joi (strict payload schema validation)
- **Security:** Helmet, express-rate-limit, CORS
- **Environment Management:** dotenv

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally or a MongoDB Atlas URI

### Installation
1. Clone the repository and navigate to the root directory.
2. Install all dependencies:
```bash
npm install
```
3. Create a `.env` file in the root directory (see *Environment Configuration* below).
4. Start the development server:
```bash
npm run dev
```

---

## ⚙️ Environment Configuration Steps
Create a `.env` file at the root of your project and populate it with the following keys. Be sure to use strong, unique secrets for production.

```env
# Server Configuration
PORT=5000

# Database Access
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/grovyn?retryWrites=true&w=majority

# JWT Secrets for Authentication
JWT_SECRET=your_super_secret_access_token_key
JWT_REFRESH_SECRET=your_super_secret_refresh_token_key
```

---

## 🗄️ Database Schema Explanation

### User Model
Tracks user identities, roles, and premium status.
- **name** (String): Full name of the user.
- **email** (String): Unique email used as the login identifier.
- **password** (String): Bcrypt-hashed password.
- **role** (Enum): `USER` (default) or `ADMIN`.
- **isPremium** (Boolean): Tracks whether the user has successfully purchased a subscription.
- **refreshToken** (Array of Strings): Maintains an array of active session hashes. This allows a user to be safely logged in across multiple devices (web, mobile, tablet) without overwriting another session's token.

### Payment Model
Logs all intent to purchase and transaction histories.
- **user** (ObjectId): Reference to the User undertaking the transaction.
- **amount** (Number): The cost value of the transaction.
- **status** (Enum): `PENDING` (initialization), `SUCCESS` (confirmed), or `FAILED` (error or simulated failure).
- **transactionId** (String): Unique identifier generated upon a successful confirmation.

---

## 🛂 Explanation of RBAC Logic (Role-Based Access Control)
Role control is governed by custom middlewares chained into routes:
1. `verifyToken`: Validates the JWT Bearer token and attaches the `req.user` payload to the request lifecycle.
2. `allowRoles("ADMIN")`: Checks the attached `req.user.role`. If the user is not explicitly an `"ADMIN"`, the request is rejected with a `403 Forbidden` early.
3. `requirePremium`: Similar to role checking, this ensures `req.user.isPremium` is truthy before granting access to the `/api/content/premium` routes.

---

## 💳 Explanation of Payment Workflow
1. **Creation:** A logged-in user strikes `/api/payments/create`. The system initializes a `PENDING` payment ticket in the database for a set amount (e.g., 1000) and returns the document ID (`paymentId`) to the client.
2. **Third-Party Fulfillment:** (Assumed handled by the frontend mocking a payment intent, or redirecting to Razorpay/Stripe).
3. **Confirmation:** The client calls `/api/payments/confirm` passing the `paymentId`. The server expects this payment to exist and belong to the user making the request.
    - If `simulateFailure: true` is sent, the status turns `FAILED`.
    - Otherwise, a mock `transactionId` is generated, the status moves to `SUCCESS`, and the server automatically upgrades `req.user.isPremium = true`.

---

## 🛡️ Security Considerations Implemented
- **Multi-Device Session Safety:** Refresh tokens are hashed arrays. Generating a new token doesn't wipe out tokens from other devices.
- **NoSQL Injection / Payload Validation:** Enforced via `Joi` in `validation.middleware.js`. Users cannot send arbitrary JSON objects in Email/Password fields.
- **Denial of Service (DoS) Prevention:** `express.json({ limit: "10kb" })` guarantees an attacker cannot send a 100MB payload to exhaust RAM.
- **Reverse Proxy Rate Limiting:** `app.set("trust proxy", 1)` empowers `express-rate-limit` to read the real client IP (e.g., behind Cloudflare) rather than throttling the entire load balancer.
- **Application Crash Mitigation:** Added `catchAsync` to swallow all unhandled promises and feed them into a unified `globalErrorHandler`. Mongoose CastErrors and ValidationErrors are neatly formatted instead of crashing Node. Uncaught exceptions log gracefully and trigger a calm `process.exit()`.

---

## 📚 API Documentation

### Global Response Format
All successful and failed responses follow the `ApiResponse` class format:
```json
// Success Format
{
  "success": true,
  "message": "Human readable summary",
  "data": { ... } // Optional payload
}

// Error Format
{
  "success": false,
  "message": "Descriptive error message",
  "error": null, // Optional debugging hint
  "errors": []   // Optional array (e.g., Validation breakdown)
}
```

### Common Status Codes
- `200 OK`: Request succeeded.
- `201 Created`: Resource successfully initialized (e.g., Registration, Payment Create).
- `400 Bad Request`: Validation failure, duplicate email, or processing an already-processed payment.
- `401 Unauthorized`: Missing, expired, or malformed Bearer token.
- `403 Forbidden`: Valid token, but insufficient privileges (not Premium / not Admin).
- `500 Server Error`: Unhandled crash catching.

### Authentication Endpoints (`/api/auth`)

#### 1. Register User
- **Endpoint:** `POST /register`
- **Description:** Creates a new user in the system.
- **Request Body (JSON):**
  ```json
  {
    "name": "John Doe",
    "email": "john@test.com",
    "password": "strongPassword123"
  }
  ```
- **Success Response:**
  - **Code:** `201 Created`
  - **Content:**
    ```json
    {
      "success": true,
      "message": "User registered successfully"
    }
    ```
- **Error Responses:** 
  - `400 Bad Request` (Validation error or Email already registered)

#### 2. Login User
- **Endpoint:** `POST /login`
- **Description:** Authenticates a user and issues tokens.
- **Request Body (JSON):**
  ```json
  {
    "email": "john@test.com",
    "password": "strongPassword123"
  }
  ```
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "message": "Login successful",
      "data": {
        "accessToken": "eyJhbG...",
        "refreshToken": "eyJhbG..."
      }
    }
    ```
- **Error Responses:**
  - `400 Bad Request` (Invalid credentials)

#### 3. Refresh Token
- **Endpoint:** `POST /refresh`
- **Description:** Swaps a valid refresh token for a fresh token pair.
- **Request Body (JSON):**
  ```json
  {
    "refreshToken": "eyJhbG..."
  }
  ```
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "message": "Token refreshed successfully",
      "data": {
        "accessToken": "eyJhbG...",
        "refreshToken": "eyJhbG..."
      }
    }
    ```
- **Error Responses:**
  - `401 Unauthorized` (Refresh token missing)
  - `403 Forbidden` (Invalid or expired refresh token)

#### 4. Logout User (All Devices)
- **Endpoint:** `POST /logout`
- **Description:** Invalidates all active refresh tokens for the authenticated user.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Request Body:** None
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "message": "Logged out of all devices successfully"
    }
    ```
- **Error Responses:**
  - `401 Unauthorized` (Invalid or missing access token)

---

### Payment Endpoints (`/api/payments`)

#### 1. Create Payment Intent
- **Endpoint:** `POST /create`
- **Description:** Generates a new `PENDING` payment ticket.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Request Body:** None
- **Success Response:**
  - **Code:** `201 Created`
  - **Content:**
    ```json
    {
      "success": true,
      "paymentId": "651f93f9c3b8a1b2d4e5f6g7"
    }
    ```
- **Error Responses:**
  - `401 Unauthorized`

#### 2. Confirm Payment
- **Endpoint:** `POST /confirm`
- **Description:** Confirms a payment. Upgrades user to Premium on success.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Request Body (JSON):**
  ```json
  {
    "paymentId": "651f93f9c3b8a1b2d4e5f6g7",
    "simulateFailure": false  // Optional, mock failure if true
  }
  ```
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "message": "Payment successful",
      "data": null
    }
    ```
- **Error Responses:**
  - `400 Bad Request` (Payment failed, already processed, or invalid payload)
  - `401 Unauthorized`
  - `404 Not Found` (Payment ID not found)

---

### Content Endpoints (`/api/content`)

#### 1. Request Free Content
- **Endpoint:** `GET /free`
- **Description:** Unprotected route returning public content.
- **Request Body:** None
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "data": "This is free content"
    }
    ```

#### 2. Request Premium Content
- **Endpoint:** `GET /premium`
- **Description:** Guarded route returning premium content.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Request Body:** None
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "data": "This is premium content"
    }
    ```
- **Error Responses:**
  - `401 Unauthorized` (Missing token)
  - `403 Forbidden` (Premium membership required)

---

### Admin Dashboard (`/api/admin`)

#### 1. Get All Users
- **Endpoint:** `GET /users?page=1&limit=10`
- **Description:** Fetches a paginated roster of all registered users.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Request Body:** None
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "message": "Users fetched successfully",
      "data": {
        "users": [{ "_id": "...", "name": "John", "role": "USER", "isPremium": false }],
        "page": 1,
        "limit": 10,
        "total": 150,
        "pages": 15
      }
    }
    ```
- **Error Responses:**
  - `401 Unauthorized`
  - `403 Forbidden` (Not an ADMIN)

#### 2. Promote to Admin
- **Endpoint:** `PATCH /users/:userId/promote`
- **Description:** Elevates a selected user's role to `ADMIN`.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Request Body:** None
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "message": "User promoted to ADMIN",
      "data": null
    }
    ```
- **Error Responses:**
  - `401 Unauthorized`
  - `403 Forbidden` (Not an ADMIN)
  - `404 Not Found` (User ID matching parameter not found)

#### 3. Get All Payments
- **Endpoint:** `GET /payments?page=1&limit=10`
- **Description:** Fetches a paginated ledger of all payment transactions.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Request Body:** None
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "message": "Payments fetched successfully",
      "data": {
        "payments": [{ "_id": "...", "amount": 1000, "status": "SUCCESS" }],
        "page": 1,
        "limit": 10,
        "total": 35,
        "pages": 4
      }
    }
    ```
- **Error Responses:**
  - `401 Unauthorized`
  - `403 Forbidden` (Not an ADMIN)

#### 4. Get Platform Stats
- **Endpoint:** `GET /stats`
- **Description:** Aggregates macro platform metrics.
- **Headers:** `Authorization: Bearer <accessToken>`
- **Request Body:** None
- **Success Response:**
  - **Code:** `200 OK`
  - **Content:**
    ```json
    {
      "success": true,
      "message": "Platform stats fetched",
      "data": {
        "totalUsers": 150,
        "totalPremiumUsers": 45,
        "totalPayments": 35,
        "totalRevenue": 35000
      }
    }
    ```
- **Error Responses:**
  - `401 Unauthorized`
  - `403 Forbidden` (Not an ADMIN)

---

## 🔮 Assumptions Made
- Payments logic is heavily mocked. An actual implementation would involve Webhook endpoints verified via Stripe/Razorpay signatures rather than a client-provided `simulateFailure` boolean in `/confirm`.
- `refresh` token rotation forces a client to manage their token state actively. The previous refresh token dies upon rotation, mitigating token replay attacks.
- Pagination strictly falls back to `page=1` and `limit=10` assuming front-ends will handle loading controls dynamically.
