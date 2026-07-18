# Deriv API Documentation

## API Overview

Understanding the Deriv API ecosystem and its core capabilities.

### Introduction

Deriv API provides programmatic access to trading services, account management, and market data for the Options trading platform. The API enables developers to integrate Deriv's robust trading infrastructure into their applications using REST endpoints for account setup and WebSocket connections for real-time trading.

> **Key features**
> *   Options account creation and management (REST)
> *   Payment agent deposits, withdrawals, and lookups (REST)
> *   Real-time market data streaming (WebSocket)
> *   Contract trading (buy, sell, update) (WebSocket)
> *   Portfolio and account monitoring (WebSocket)
> *   Historical data access (WebSocket)
> *   Subscription-based real-time updates (WebSocket)
> *   Secured access via OAuth 2.0 or Personal Access Token (PAT)

### API Architecture

The Deriv API consists of two complementary components designed to work together seamlessly:

#### REST APIs
*   Account creation and management
*   Payment agent deposits, withdrawals, and directory lookups
*   OTP generation for WebSocket authentication
*   System health monitoring
*   Standard HTTP methods (GET, POST)
*   Stateless requests
*   Authentication via `Deriv-App-ID` header + `Authorization: Bearer TOKEN` (OAuth 2.0 or PAT)

#### WebSocket APIs
*   Real-time trading operations (buy, sell, proposals)
*   Automated trading strategies (run, pause, resume, stop)
*   Live market data streaming (ticks, symbols)
*   Account data subscriptions (balance, portfolio)
*   Persistent bidirectional connection
*   Real-time push notifications
*   Three endpoint types: **public** (no auth), **demo**, and **real** (both authenticated via OTP)

### When to use REST vs WebSocket

| FEATURE | REST API | WEBSOCKET API |
| :--- | :--- | :--- |
| **Use Case** | Account setup and management | Real-time trading and market data |
| **Connection Type** | Stateless HTTP requests | Persistent connection |
| **Authentication** | `Deriv-App-ID` header + Bearer token (OAuth 2.0 or PAT) | OTP-based (obtained via REST API); public endpoint requires no auth |
| **Real-time Updates** | No (requires frequent polling) | Yes (subscriptions) |
| **Examples** | `/v1/options/accounts`, `/v1/paymentagent/...` | Buy contract, stream ticks, get balance |

> **Typical workflow**
> 1. **REST:** Get an authenticated WebSocket URL via the OTP endpoint (requires your Bearer token)
> 2. **WebSocket:** Connect using the authenticated URL returned in the OTP response
> 3. **WebSocket:** Perform real-time trading operations
>
> **Note:** Users receive a default demo account upon sign up — you do not need to create one via the API before trading.

### API Endpoints

REST base URL:
```text
https://api.deriv.com
```

WebSocket endpoints:
```text
# Public (no authentication required)
wss://ws.deriv.com/trading/v1/options/ws/public

# Demo account (authenticated via OTP)
wss://ws.deriv.com/trading/v1/options/ws/demo?otp=YOUR_OTP

# Real account (authenticated via OTP)
wss://ws.deriv.com/trading/v1/options/ws/real?otp=YOUR_OTP
```

The OTP is obtained by calling `POST /trading/v1/options/accounts/{account_id}/otp` — the response contains a ready-to-use WebSocket URL with the OTP already embedded.
**Connection requirements:**
*   WebSocket-capable client (browser or server-side)
*   Stable internet connection
*   Valid `Deriv-App-ID` and Bearer token for REST calls and OTP generation

### Download API schemas

All API schemas are published with every production release as `schemas.zip`. The archive contains all WebSocket JSON Schema files and the REST API OpenAPI 3.1.0 spec — ready for offline use, SDK generators, or client tooling.

> **Download schemas.zip →**
> https://github.com/deriv-com/deriv-api-schemas/releases/latest/download/schemas.zip

*Need a specific version? Each release has a versioned URL in the format `.../releases/download/vX.Y.Z/schemas.zip`. Browse all releases at github.com/deriv-com/deriv-api-schemas/releases.*

### Next steps
Continue with these guides to start building with the Deriv API:

*   **Authentication:** Compare OAuth 2.0 and PAT authentication methods and choose the right one for your use case. **Explore →**
*   **OAuth 2.0:** Step-by-step guide to the OAuth 2.0 Authorization Code flow with PKCE. **Explore →**
*   **Complete Workflows:** End-to-end examples combining REST and WebSocket APIs for common trading scenarios. **Explore →**
*   **Options REST API:** Full reference for all REST endpoints: accounts, OTP, WebSocket setup, and more. **Explore →**

---

## Markup

Monetise your Deriv API applications

### How it works

As an app developer, you can earn money by adding a markup to the trades made through your application. The Deriv API allows you to append a markup parameter to specific trading requests.

When a user places a trade through your app, the system calculates the markup based on your parameters and adds it to the contract's required stake. Once the trade is settled, the markup amount is credited to your Deriv account.

> **Note:** Markup is only applicable to real accounts. It is ignored if sent with a demo account request. You must have an approved developer account to receive markup payouts.

### API endpoints

Markup is supported on the following WebSocket endpoints:
*   `proposal`
*   `buy`

### The `markup` object

To add markup to a trade, include the `markup` object in your API request.

```json
{
  "buy": "1",
  "price": "100",
  "markup": {
    "amount": "1.50",
    "percentage": "2"
  }
}
```

### Markup values

You can specify the markup as a fixed amount, a percentage, or both.

| FIELD | TYPE | DESCRIPTION | EXAMPLE |
| :--- | :--- | :--- | :--- |
| `amount` (Optional) | String (Numeric) | A fixed amount added to the stake. | `"1.50"` |
| `percentage` (Optional) | String (Numeric) | A percentage of the original stake added as markup. | `"2"` (represents 2%) |

> **Note:** If both `amount` and `percentage` are provided, the system applies both.

### Calculate your markup

The final stake amount deducted from the user's account is calculated as follows:

```text
Final Stake = Original Stake + Amount Markup + (Original Stake * (Percentage Markup / 100))
```

### Example API request

Here's an example of a `buy` request with both fixed and percentage markup applied:

```json
{
  "buy": "1",
  "price": "100",
  "parameters": {
    "amount": "50",
    "basis": "stake",
    "contract_type": "CALL",
    "currency": "USD",
    "duration": 5,
    "duration_unit": "t",
    "symbol": "R_100"
  },
  "markup": {
    "amount": "1.00",
    "percentage": "1.5"
  }
}
```

### Example API response

The response will reflect the total cost deducted from the user's balance.

```json
{
  "buy": {
    "balance_after": 9948.25,
    "buy_price": 51.75,
    "contract_id": 1234567890,
    "longcode": "Win payout if Volatility 100 Index is strictly higher than entry spot at 5 ticks after contract start time.",
    "payout": 95.45,
    "purchase_time": 1678886400,
    "shortcode": "CALL_R_100_50_1678886400_5T_S0P_0",
    "start_time": 1678886400,
    "transaction_id": 9876543210
  },
  "echo_req": { ... },
  "msg_type": "buy",
  "req_id": 1
}
```

### Error codes

| CODE | REASON |
| :--- | :--- |
| `InvalidMarkup` | The markup amount or percentage is invalid (e.g., negative). |
| `MarkupTooHigh` | The requested markup exceeds the maximum allowed limit. |

---

1.  **Charge for access** — Subscription or one-time fee.
2.  **Offer premium features** — Advanced analytics or real-time data.
3.  **Affiliate marketing** — Earn commissions by referring new users.
4.  **Referral fees** — Reward users who refer others.
5.  **Sell advertising space** — Monetise large user bases.

### Earning partner commissions

Earn commissions on trades and payments made through your apps. Learn more about the commission plans.

By combining markup with these strategies, you can effectively monetize your Deriv API applications.

---

## Options Setup
`REST`

Manage Options trading accounts and establish WebSocket connections for real-time trading.

### Overview

The Options Setup APIs allow you to create and manage Options trading accounts using REST endpoints. These endpoints handle account creation, balance management, and WebSocket authentication setup.

> **REST API**
> These are standard REST APIs using HTTP methods (GET, POST). All requests require the `Deriv-App-ID: YOUR_APP_ID` header and an `Authorization: Bearer YOUR_OAUTH_TOKEN` token for authenticated endpoints.

> **OpenAPI Specification**
> View the complete OpenAPI 3.1.0 specification for detailed schema definitions and examples:
> OpenAPI Spec →

### Typical Workflow

1.  Create an Options trading account using `POST /trading/v1/options/accounts`.
2.  Request a WebSocket URL via `POST /trading/v1/options/accounts/{accountId}/otp`.
3.  Connect directly to the WebSocket URL returned.
4.  Start trading operations through the WebSocket connection.

### Available Endpoints

*   **Get All Accounts** `GET`
    Get all Options trading accounts
    `/trading/v1/options/accounts`
*   **Create Account** `POST`
    Create a new Options trading account
    `/trading/v1/options/accounts`
*   **Reset Demo Account Balance** `POST`
    Reset balance for Options trading demo account
    `/trading/v1/options/accounts/{account_id}/reset-demo-balance`
*   **WebSockets** `POST`
    Get a WebSocket URL via OTP and connect for real-time Options trading
    `/trading/v1/options/accounts/{accountId}/otp`
*   **WebSocket Public Endpoint** `GET`
    WebSocket endpoint for Options Trading public data that does not require authentication
    `/trading/v1/options/ws/public`

### Authentication

All authenticated endpoints require the `Deriv-App-ID` header and an `Authorization: Bearer YOUR_OAUTH_TOKEN` header.

#### OAuth2 Scopes

| ENDPOINT | SCOPE |
| :--- | :--- |
| `GET /trading/v1/options/accounts` | `trade` |
| `POST /trading/v1/options/accounts` | `account_manage` |
| `POST /.../reset-demo-balance` | `trade` |
| `POST /.../{accountId}/otp` | `trade` |

```bash
curl -X POST https://api.deriv.com/trading/v1/options/accounts \
  -H "Deriv-App-ID: YOUR_APP_ID" \
  -H "Authorization: Bearer YOUR_OAUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"currency": "USD", "group": "real", "account_type": "demo"}'
```

### Response Status Codes

The API uses standard HTTP status codes to indicate success or failure:

**2xx Success**
*   **200 OK** — Request successful (existing account or OTP generated)
*   **201 Created** — New resource created successfully

**4xx/5xx Errors**
*   **400 Bad Request** — Invalid parameters or request body
*   **401 Unauthorized** — Invalid or missing authentication
*   **403 Forbidden** — Access denied
*   **404 Not Found** — Resource not found
*   **500 Internal Server Error** — Server-side error
*   **504 Gateway Timeout** — Upstream service timeout

### Error Response Format

All error responses follow a consistent structure with an `errors` array and `meta` data:

```json
{
  "errors": [
    {
      "status": 400,
      "code": "ValidationError",
      "message": "currency field is required"
    }
  ],
  "meta": {
  }
}
```

Error codes include: `ValidationError`, `FieldIsRequired`, `Unauthorized`, `UnauthorizedAccess`, `AccessDenied`, `AccountNotFound`, `BadInputRequest`, `RateLimit`, `InternalServerError`

---

## Get All Accounts
`GET` `Auth required`

Get all Options trading accounts

### Endpoint
```http
GET /trading/v1/options/accounts
```
Base URL: https://api.deriv.com

#### Request Schema | Response Schema | Examples

**headers** `Required` `object`
Object Properties

### Status Codes

*   `200` OK - Successfully retrieved all accounts
*   `400` Bad request - Invalid request parameters
*   `401` Unauthorized - Invalid or missing authentication
*   `403` Forbidden - Access denied
*   `404` Not found - Resource not found
*   `504` Gateway timeout - Upstream service timeout

### Error Responses

`400` **Bad request**
```json
{
  "errors": [
    {
      "status": 400,
      "code": "ValidationError",
      "message": "Invalid request parameters"
    }
  ],
  "meta": {
    "endpoint": "/accounts",
    "method": "GET",
    "timing": 45
  }
}
```

`401` **Unauthorized**
```json
{
  "errors": [
    {
      "status": 401,
      "code": "Unauthorized",
      "message": "Invalid or missing authentication credentials"
    }
  ],
  "meta": {
    "endpoint": "/accounts",
    "method": "GET",
    "timing": 22
  }
}
```

`403` **Forbidden**
```json
{
  "errors": [
    {
      "status": 403,
      "code": "AccessDenied",
      "message": "You do not have permission to access this resource"
    }
  ],
  "meta": {
    "endpoint": "/accounts",
    "method": "GET",
    "timing": 15
  }
}
```

`404` **Not found**
```json
{
  "errors": [
    {
      "status": 404,
      "code": "AccountNotFound",
      "message": "Resource not found"
    }
  ],
  "meta": {
    "endpoint": "/accounts",
    "method": "GET",
    "timing": 32
  }
}
```

> **Authentication Required**
> This endpoint requires the `Deriv-App-ID` header to identify your application. OAuth2 Scope: `trade`

### About Get All Accounts

The `GET /trading/v1/options/accounts` endpoint: Get all Options trading accounts.

**Account Information**
This endpoint returns all Options trading accounts associated with your authentication credentials, including both demo and real accounts.

---

## Create Account
`POST` `Auth required`

Create a new Options trading account

### Endpoint
```http
POST /trading/v1/options/accounts
```
Base URL: https://api.deriv.com

#### Request Schema | Response Schema | Examples

**headers** `Required` `object`
Object Properties

**body** `Required` `object`
Object Properties

### Status Codes

*   `200` OK - Account successfully retrieved (if it already exists)
```json
{
  "data": {
    "id": "VRTC10000000000",
    "currency": "USD",
    "balance": "10000.00",
    "group": "default",
    "account_type": "demo"
  },
  "meta": {
    "endpoint": "/accounts",
    "method": "POST",
    "timing": 142
  }
}
```
*   `201` Created - New account successfully created
```json
{
  "data": {
    "id": "CR10000000000",
    "currency": "USD",
    "balance": "0.00",
    "group": "default",
    "account_type": "real"
  },
  "meta": {
    "endpoint": "/accounts",
    "method": "POST",
    "timing": 855
  }
}
```
*   `400` Bad request - Invalid or missing parameters
*   `401` Unauthorized - Invalid or missing authentication
*   `403` Forbidden - Access denied
*   `500` Internal server error
*   `504` Gateway timeout - Upstream service timeout

### Error Responses

`400` **Bad request**
```json
{
  "errors": [
    {
      "status": 400,
      "code": "ValidationError",
      "message": "currency field is required"
    }
  ],
  "meta": {
    "endpoint": "/accounts",
    "method": "POST",
    "timing": 45
  }
}
```

`401` **Unauthorized**
```json
{
  "errors": [
    {
      "status": 401,
      "code": "Unauthorized",
      "message": "Invalid or missing authentication credentials"
    }
  ],
  "meta": {
    "endpoint": "/accounts",
    "method": "POST",
    "timing": 22
  }
}
```

`404` **Not found**
```json
{
  "errors": [
    {
      "status": 404,
      "code": "AccountNotFound",
      "message": "Account ID not found within this user's accounts"
    }
  ],
  "meta": {
    "endpoint": "/accounts",
    "method": "POST",
    "timing": 32
  }
}
```

`500` **Internal server error**
```json
{
  "errors": [
    {
      "status": 500,
      "code": "InternalServerError",
      "message": "An internal error occurred"
    }
  ],
  "meta": {
    "endpoint": "/accounts",
    "method": "POST",
    "timing": 147
  }
}
```

> **Authentication Required**
> This endpoint requires the `Deriv-App-ID` header to identify your application. OAuth2 Scope: `account_manage`

### About Create Account

The `POST /trading/v1/options/accounts` endpoint creates a new Options trading account.

**Response Status Codes**
*   `200 OK`: Returned if the requested account already exists. For example, requesting to create a demo account when the user already has one will return the existing demo account.
*   `201 Created`: Returned when a new account is successfully provisioned. The response will contain the newly created account details and ID.

**Account types**
*   Demo Account: Trade with virtual funds. Perfect for practice and testing.
*   Real Account: Trade with real money. Requires a verified account and funding.

**Currency Support**
Currently, Options accounts support USD currency. More currencies may be added in the future.

**Request Parameters**
`account_type` (Required)
`currency`
`group`
`account_group`

---

## Reset Demo Account Balance
`POST` `Auth required`

Reset balance for Options trading demo account

### Endpoint
```http
POST /trading/v1/options/accounts/{account_id}/reset-demo-balance
```
Base URL: https://api.deriv.com

#### Request Schema | Response Schema | Examples

**headers** `Required` `object`
Object Properties

**path** `Required` `object`
Object Properties

### Status Codes

*   `200` OK - Demo balance successfully reset to default amount
*   `400` Bad request - Invalid account ID or not a demo account
*   `401` Unauthorized - Invalid or missing authentication
*   `403` Forbidden - Access denied
*   `404` Not found - Account not found
*   `500` Internal server error
*   `504` Gateway timeout - Upstream service timeout

### Error Responses

`400` **Bad request**
```json
{
  "errors": [
    {
      "status": 400,
      "code": "BadInputRequest",
      "message": "Only demo accounts can reset their balance"
    }
  ],
  "meta": {
    "endpoint": "/accounts/CR1000000000/reset-demo-balance",
    "method": "POST",
    "timing": 24
  }
}
```

`401` **Unauthorized**
```json
{
  "errors": [
    {
      "status": 401,
      "code": "Unauthorized",
      "message": "Invalid or missing authentication credentials"
    }
  ],
  "meta": {
    "endpoint": "/accounts/VRTC0000000/reset-demo-balance",
    "method": "POST",
    "timing": 22
  }
}
```

`403` **Forbidden**
```json
{
  "errors": [
    {
      "status": 403,
      "code": "AccessDenied",
      "message": "You do not have permission to access this resource"
    }
  ],
  "meta": {
    "endpoint": "/accounts/VRTC0000000/reset-demo-balance",
    "method": "POST",
    "timing": 15
  }
}
```

`500` **Internal server error**
```json
{
  "errors": [
    {
      "status": 500,
      "code": "InternalServerError",
      "message": "An internal error occurred"
    }
  ],
  "meta": {
    "endpoint": "/accounts/VRTC0000000/reset-demo-balance",
    "method": "POST",
    "timing": 47
  }
}
```

> **Authentication Required**
> This endpoint requires the `Deriv-App-ID` header to identify your application. OAuth2 Scope: `trade`

### About Reset Demo Account Balance

The `POST /trading/v1/options/accounts/{account_id}/reset-demo-balance` endpoint: Reset balance for Options trading demo account

**Demo Accounts Only**
This endpoint only works for demo accounts. Real accounts cannot have their balance reset via API.

**Default Balance**
The balance is reset to the default amount of $10,000 USD for demo accounts.

---

## WebSockets
`POST` `Auth required`

Get a WebSocket URL via OTP and connect for real-time Options trading

### Endpoint
```http
POST /trading/v1/options/accounts/{accountId}/otp
```
Base URL: https://api.deriv.com

#### Request Schema | Response Schema | Examples

**headers** `Required` `object`
Object Properties

**path** `Required` `object`
Object Properties

### Status Codes

*   `200` OTP generated successfully — response contains the WebSocket URL
*   `400` Bad request - Invalid account ID
*   `401` Unauthorized - Invalid or missing Bearer token
*   `500` Internal server error

### Error Responses

`400` **Bad request**
```json
{
  "errors": [
    {
      "status": 400,
      "code": "InvalidAccount",
      "message": "Invalid account ID format"
    }
  ],
  "meta": {
    "endpoint": "/accounts/invalid/otp",
    "method": "POST",
    "timing": 12
  }
}
```

`401` **Unauthorized**
```json
{
  "errors": [
    {
      "status": 401,
      "code": "Unauthorized",
      "message": "Invalid or missing authentication credentials"
    }
  ],
  "meta": {
    "endpoint": "/accounts/VRTC0000000/otp",
    "method": "POST",
    "timing": 8
  }
}
```

`500` **Internal server error**
```json
{
  "errors": [
    {
      "status": 500,
      "code": "InternalServerError",
      "message": "Failed to generate OTP"
    }
  ],
  "meta": {
    "endpoint": "/accounts/VRTC0000000/otp",
    "method": "POST",
    "timing": 142
  }
}
```

> **Authentication Required**
> This endpoint requires the `Deriv-App-ID` header to identify your application. OAuth2 Scope: `trade`

### About WebSockets

The `POST /trading/v1/options/accounts/{accountId}/otp` endpoint: Get a WebSocket URL via OTP and connect for real-time Options trading

**Step 1: Get your WebSocket URL**
Call the OTP endpoint with your Bearer token. The response contains a ready-to-use WebSocket URL that already includes the one-time password as a query parameter.

```javascript
// Request OTP - returns an Authenticated URL
const response = await fetch(
  'https://api.deriv.com/trading/v1/options/accounts/VRTC1000000/otp',
  {
    method: 'POST',
    headers: {
      'Deriv-App-ID': 'YOUR_APP_ID',
      'Authorization': 'Bearer YOUR_OAUTH_TOKEN',
    }
  }
);
const { data } = await response.json();
// data.url === "wss://ws.deriv.com/trading/v1/options/ws/demo?otp=abc123xyz789"
```

**Step 2: Connect to the WebSocket**
Use the URL returned in the previous step directly as your WebSocket endpoint. No additional authentication headers are needed — the OTP in the URL handles authentication.

```javascript
// Connect using the URL from the OTP response
const ws = new WebSocket(data.url);

ws.onopen = () => {
  console.log('Connected to Options trading WebSocket');
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log('Received:', message);
};

ws.onerror = (error) => {
  console.error('WebSocket error:', error);
};
```

**OTP Lifetime**
OTP tokens are short-lived and must be used immediately after generation. If the token expires before you connect, request a new one by calling the OTP endpoint again.

**Public WebSocket (no auth)**
For read-only public market data, you can connect to `wss://api.deriv.com/trading/v1/options/ws/public` directly without any authentication or OTP.
