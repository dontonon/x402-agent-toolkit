# x402 Endpoints Documentation

This document lists all x402-enabled API endpoints available through the gateway.

## Overview

The x402 gateway provides paid API endpoints that accept USDC micropayments. Each endpoint has a specific price and supports multiple blockchain networks for payment.

## Endpoint Reference

### Core Data Endpoints

| Endpoint | Description | Price | Backend |
|----------|-------------|-------|---------|
| `/v1/crypto/*` | Real-time cryptocurrency prices | $0.0001 | CoinGecko |
| `/v1/weather/*` | Real-time weather data | $0.00005 | Open-Meteo |
| `/v1/forex/*` | Foreign exchange rates | $0.00005 | ExchangeRate.host |

### Discovery Endpoints

| Endpoint | Description | Price |
|----------|-------------|-------|
| `/health` | Service health, routes, and network status | Free |
| `/.well-known/x402` | x402 protocol discovery document | Free |
| `/accepted` | Agent-friendly payment requirements | Free |

## Payment Specification

### Price Calculation

Prices are denominated in USDC atomic units (6 decimals):

| Display Price | Atomic Units | Use Case |
|---------------|--------------|----------|
| $0.00001 | 10 | Ultra-cheap data |
| $0.00005 | 50 | Weather, Forex |
| $0.0001 | 100 | Crypto prices |
| $0.001 | 1,000 | Standard API calls |
| $0.01 | 10,000 | Premium data |

### Supported Payment Networks

#### EVM Chains (Native USDC)
- **Base** (`eip155:8453`) - Recommended, lowest fees
- **Ethereum** (`eip155:1`)
- **Arbitrum** (`eip155:42161`)
- **Optimism** (`eip155:10`)
- **Polygon** (`eip155:137`)
- **Avalanche** (`eip155:43114`)
- **Unichain** (`eip155:130`)
- **Linea** (`eip155:59144`)
- **Sonic** (`eip155:146`)
- **HyperEVM** (`eip155:999`)
- **Ink** (`eip155:57073`)
- **Monad** (`eip155:143`)

#### SVM Chains
- **Solana** (`solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`)

#### Facilitator Networks
- **MegaETH** (`eip155:4326`) - USDM via Meridian facilitator

## Request Format

### Headers

```http
GET /v1/crypto/bitcoin HTTP/1.1
Host: api.example.com
Accept: application/json
X402-Payment: eyJzY2hlbWVW... (base64-encoded payment credential)
payment-identifier: req-12345 (optional, for idempotency)
```

### 402 Response Format

When payment is required, the gateway returns:

```json
{
  "error": "Payment Required",
  "message": "This endpoint requires payment via x402 protocol",
  "payment": {
    "endpoint": "/v1/crypto/*",
    "price": "$0.0001",
    "asset": "USDC",
    "networks": ["eip155:8453", "eip155:1", "eip155:42161"],
    "instructions": "Include X402-Payment header with valid credential"
  },
  "accepted": {
    "path": "/v1/crypto/*",
    "backend": "Crypto Prices",
    "price": "$0.0001",
    "description": "Real-time cryptocurrency prices"
  }
}
```

## Endpoint Details

### GET /v1/crypto/:symbol

Returns real-time cryptocurrency price data.

**Parameters:**
- `symbol` (path): CoinGecko ID (e.g., `bitcoin`, `ethereum`, `solana`)

**Example Request:**
```bash
curl -H "X402-Payment: $PAYMENT" \
  https://api.example.com/v1/crypto/bitcoin
```

**Response:**
```json
{
  "source": "CoinGecko",
  "symbol": "bitcoin",
  "price": 67432.50,
  "currency": "USD",
  "timestamp": "2026-02-24T14:00:00.000Z"
}
```

### GET /v1/weather

Returns current weather data for a location.

**Query Parameters:**
- `latitude` (optional): Latitude coordinate (default: 40.7128)
- `longitude` (optional): Longitude coordinate (default: -74.0060)

**Example Request:**
```bash
curl -H "X402-Payment: $PAYMENT" \
  "https://api.example.com/v1/weather?latitude=35.68&longitude=139.76"
```

**Response:**
```json
{
  "source": "Open-Meteo",
  "location": {
    "latitude": 35.68,
    "longitude": 139.76
  },
  "weather": {
    "temperature": 18.5,
    "windspeed": 12.3,
    "winddirection": 245,
    "weathercode": 0
  },
  "timestamp": "2026-02-24T14:00:00.000Z"
}
```

### GET /v1/forex/:base

Returns foreign exchange rates.

**Parameters:**
- `base` (path): Base currency code (default: USD)

**Example Request:**
```bash
curl -H "X402-Payment: $PAYMENT" \
  https://api.example.com/v1/forex/EUR
```

**Response:**
```json
{
  "source": "ExchangeRate.host",
  "base": "EUR",
  "rates": {
    "USD": 1.0856,
    "GBP": 0.8567,
    "JPY": 162.34
  },
  "timestamp": "2026-02-24T14:00:00.000Z"
}
```

## Health Check

### GET /health

Returns service health and available endpoints.

**Response:**
```json
{
  "status": "healthy",
  "service": "x402-gateway",
  "version": "1.0.0",
  "routes": [
    {
      "path": "/v1/crypto/*",
      "price": "$0.0001",
      "backend": "Crypto Prices",
      "description": "Real-time cryptocurrency prices"
    }
  ],
  "networks": ["eip155:8453", "eip155:1"],
  "payment": {
    "settlement": "local",
    "networks": [
      {
        "network": "eip155:8453",
        "vm": "evm",
        "chainId": 8453,
        "token": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
      }
    ]
  }
}
```

## Idempotency

Include `payment-identifier` header to prevent double-charging on retries:

```http
payment-identifier: unique-request-id-12345
```

The gateway caches successful payment verifications. Subsequent requests with the same identifier return cached results without recharging.

## Credit System

For backend errors (500, 502, 503, 504), users may receive credits:

- Credits are stored per-payer per-route
- Max 10 credits per payer per route
- Credits expire after 24 hours
- Credits are automatically applied to future requests

## Error Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 400 | Bad request |
| 402 | Payment Required |
| 404 | Not found |
| 429 | Rate limited |
| 500 | Backend error (may earn credit) |
| 502 | Bad gateway |
| 503 | Service unavailable |
| 504 | Gateway timeout |
