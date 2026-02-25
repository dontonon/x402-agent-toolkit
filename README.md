# x402 Agent Toolkit

A comprehensive toolkit for building and deploying x402 (HTTP 402 Payment Required) enabled APIs that accept USDC micropayments across multiple blockchain networks.

## Overview

The x402 Protocol enables agents and applications to pay for API requests using USDC cryptocurrency. This toolkit provides:

- **Gateway Server**: Express middleware for handling x402 payments
- **Multi-chain Support**: EVM (Base, Ethereum, Arbitrum, Optimism, Polygon, Avalanche, Unichain, Linea, Sonic, HyperEVM, Ink, Monad) and Solana
- **Agent-Ready Discovery**: Built-in endpoints for agents to discover and pay for services
- **Idempotency**: Safe retries without double-charging

## Features

- 🚀 **Micropayments**: Pay-per-request with sub-cent pricing
- 🌐 **Multi-chain**: 14+ blockchain networks supported
- 🔒 **Secure**: Native USDC with EIP-3009 (EVM) and SPL tokens (Solana)
- 🤖 **Agent-Friendly**: Automatic service discovery for AI agents
- 📊 **Credit System**: Compensate users for backend errors
- ⚡ **Fast Settlement**: Local or facilitator-based settlement options

## Supported Networks

### EVM Chains (Native USDC)
| Chain | CAIP-2 | Decimals |
|-------|--------|----------|
| Base | `eip155:8453` | 6 |
| Ethereum | `eip155:1` | 6 |
| Arbitrum | `eip155:42161` | 6 |
| Optimism | `eip155:10` | 6 |
| Polygon | `eip155:137` | 6 |
| Avalanche | `eip155:43114` | 6 |
| Unichain | `eip155:130` | 6 |
| Linea | `eip155:59144` | 6 |
| Sonic | `eip155:146` | 6 |
| HyperEVM | `eip155:999` | 6 |
| Ink | `eip155:57073` | 6 |
| Monad | `eip155:143` | 6 |

### SVM Chains
| Chain | CAIP-2 |
|-------|--------|
| Solana | `solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp` |

### Facilitator Networks
| Chain | CAIP-2 | Token |
|-------|--------|-------|
| MegaETH | `eip155:4326` | USDM (18 decimals) |

## Installation

```bash
npm install x402-agent-toolkit
```

## Quick Start

```javascript
import { x402PaymentMiddleware } from 'x402-agent-toolkit';
import express from 'express';

const app = express();

// Configure your paid endpoint
const ROUTE_CONFIG = {
  crypto: {
    path: '/v1/crypto/*',
    backendName: 'Crypto Prices',
    backendUrl: 'https://your-backend.com',
    price: '$0.0001',
    priceAtomic: '100',  // 0.0001 USDC = 100 atomic units
    payTo: '0x...',      // Your payment address
    description: 'Real-time cryptocurrency prices',
  }
};

// Add x402 middleware
app.use(x402PaymentMiddleware(ROUTE_CONFIG));

// Your backend endpoint
app.get('/v1/crypto/:symbol', async (req, res) => {
  const data = await fetchCryptoPrice(req.params.symbol);
  res.json(data);
});
```

## API Reference

### Middleware: `x402PaymentMiddleware(config)`

Returns Express middleware that:
1. Checks for valid x402 payment header
2. Verifies payment on-chain (or via facilitator)
3. Forwards authenticated requests to your backend
4. Returns 402 if payment is missing/invalid

### Discovery Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Service health and available routes |
| `GET /.well-known/x402` | x402 discovery document |
| `GET /accepted` | Agent-friendly payment requirements |

### Request Headers

| Header | Description |
|--------|-------------|
| `X402-Payment` | Base64-encoded payment credential |
| `Payment-Signature` | Alternative payment header |
| `payment-identifier` | Idempotency key for retries |

### Response Codes

| Code | Description |
|------|-------------|
| 200 | Success - payment verified |
| 402 | Payment Required |
| 500 | Backend error (may earn credit) |

## Example: Creating a Paid API

```javascript
// server.js
import express from 'express';
import { x402PaymentMiddleware } from 'x402-agent-toolkit';

const app = express();
const PORT = process.env.PORT || 8080;

const ROUTE_CONFIG = {
  weather: {
    path: '/v1/weather/*',
    backendName: 'Weather Data',
    backendUrl: 'https://api.open-meteo.com',
    price: '$0.00005',
    priceAtomic: '50',
    payTo: process.env.PAY_TO_ADDRESS,
    description: 'Real-time weather data',
    mimeType: 'application/json',
  }
};

app.use(x402PaymentMiddleware(ROUTE_CONFIG));

app.get('/v1/weather', async (req, res) => {
  // Your paid logic here
  const weather = await fetchWeather(req.query);
  res.json(weather);
});

app.listen(PORT, () => {
  console.log(`x402 server running on port ${PORT}`);
});
```

## Environment Variables

```bash
# Required for each network you want to support
BASE_RPC_URL=https://mainnet.base.org
ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com
ARBITRUM_RPC_URL=https://arb1.arbitrum.io
# ... etc

# Payment settlement
PAY_TO_ADDRESS=0x...           # Your EVM payment address
SOLANA_PAY_TO_ADDRESS=...       # Your Solana payment address (for SVM)

# Optional: Solana facilitator (for SVM payments)
SOLANA_FACILITATOR_PRIVATE_KEY=...

# Optional: RPC overrides
MY_BACKEND_URL=https://your-backend.com
MY_BACKEND_API_KEY=your-api-key
```

## Pricing Guide

Prices are in USDC atomic units (6 decimals for standard USDC, 18 for USDM):

| Price (USD) | Atomic Units |
|-------------|--------------|
| $0.00001    | 10           |
| $0.00005    | 50           |
| $0.0001     | 100          |
| $0.001      | 1,000        |
| $0.01       | 10,000       |
| $0.10       | 100,000      |
| $1.00       | 1,000,000    |

## Credit System

When enabled, users who receive backend errors (500, 502, 503, 504) earn credits that can be redeemed on future requests without additional payment.

Configure in `CREDIT_DEFAULTS`:
```javascript
const CREDIT_DEFAULTS = {
  creditOnStatusCodes: [500, 502, 503, 504],
  maxCreditsPerPayer: 10,
  creditTtl: 86400,  // 24 hours
};
```

## Deployment

### Vercel
```bash
npm i -g vercel
vercel
```

### Docker
```bash
docker build -t x402-gateway .
docker run -p 8080:8080 x402-gateway
```

### Cloud Run
```bash
gcloud run deploy x402-gateway --source .
```

## License

MIT License - see [LICENSE](LICENSE) for details.

## Resources

- [x402 Protocol Specification](https://x402.org)
- [Circle USDC](https://www.circle.com/usdc)
- [EIP-3009](https://eips.ethereum.org/EIPS/eip-3009)
