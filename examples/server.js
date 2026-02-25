// ============================================================
// Example: Complete x402 Gateway Server
// ============================================================
// This example shows how to build a paid API using x402 protocol
// for USDC micropayments across multiple blockchain networks.

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

// Trust proxy headers (Cloudflare, Cloud Run, load balancers)
app.set('trust proxy', true);

// Middleware
app.use(cors());
app.use(express.json());

// ============================================================
// ROUTE CONFIGURATION
// ============================================================
// Each route becomes a paid endpoint at /v1/{key}/*
//
// Required fields:
//   path             — Express route pattern
//   backendName      — Display name for health/discovery
//   backendUrl       — Your backend service URL
//   price            — Human-readable price (e.g., '$0.0001')
//   priceAtomic      — Price in USDC atomic units (6 decimals)
//   payTo            — EVM address to receive payments
//   description      — Used in 402 responses and discovery

const ROUTE_CONFIG = {
  crypto: {
    path: '/v1/crypto/*',
    backendName: 'Crypto Prices',
    backendUrl: 'https://api.coingecko.com',
    price: '$0.0001',
    priceAtomic: '100',
    payTo: process.env.PAY_TO_ADDRESS,  // Set in .env
    description: 'Real-time cryptocurrency prices from CoinGecko',
    mimeType: 'application/json',
  },
  weather: {
    path: '/v1/weather/*',
    backendName: 'Weather Data',
    backendUrl: 'https://api.open-meteo.com',
    price: '$0.00005',
    priceAtomic: '50',
    payTo: process.env.PAY_TO_ADDRESS,
    description: 'Real-time weather data from Open-Meteo',
    mimeType: 'application/json',
  },
  forex: {
    path: '/v1/forex/*',
    backendName: 'Forex Rates',
    backendUrl: 'https://api.exchangerate.host',
    price: '$0.00005',
    priceAtomic: '50',
    payTo: process.env.PAY_TO_ADDRESS,
    description: 'Real-time forex exchange rates',
    mimeType: 'application/json',
  },
  news: {
    path: '/v1/news/*',
    backendName: 'News API',
    backendUrl: 'https://newsapi.org',
    price: '$0.001',
    priceAtomic: '1000',
    payTo: process.env.PAY_TO_ADDRESS,
    description: 'Latest news headlines',
    mimeType: 'application/json',
  },
};

// ============================================================
// SUPPORTED NETWORKS CONFIGURATION
// ============================================================
// Configure which blockchains to accept payments from.
// Only networks with RPC URLs in .env will be active.

const SUPPORTED_NETWORKS = {
  // Base (recommended - lowest fees)
  'eip155:8453': {
    vm: 'evm',
    chainId: 8453,
    rpcEnvVar: 'BASE_RPC_URL',
    token: {
      address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
      name: 'USD Coin',
      decimals: 6,
    },
  },
  // Ethereum
  'eip155:1': {
    vm: 'evm',
    chainId: 1,
    rpcEnvVar: 'ETHEREUM_RPC_URL',
    token: {
      address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      name: 'USD Coin',
      decimals: 6,
    },
  },
  // Arbitrum
  'eip155:42161': {
    vm: 'evm',
    chainId: 42161,
    rpcEnvVar: 'ARBITRUM_RPC_URL',
    token: {
      address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
      name: 'USD Coin',
      decimals: 6,
    },
  },
  // Optimism
  'eip155:10': {
    vm: 'evm',
    chainId: 10,
    rpcEnvVar: 'OPTIMISM_RPC_URL',
    token: {
      address: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85',
      name: 'USD Coin',
      decimals: 6,
    },
  },
  // Polygon
  'eip155:137': {
    vm: 'evm',
    chainId: 137,
    rpcEnvVar: 'POLYGON_RPC_URL',
    token: {
      address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
      name: 'USD Coin',
      decimals: 6,
    },
  },
  // Avalanche
  'eip155:43114': {
    vm: 'evm',
    chainId: 43114,
    rpcEnvVar: 'AVALANCHE_RPC_URL',
    token: {
      address: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E',
      name: 'USD Coin',
      decimals: 6,
    },
  },
  // Solana
  'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp': {
    vm: 'svm',
    rpcEnvVar: 'SOLANA_RPC_URL',
    token: {
      address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      name: 'USDC',
      decimals: 6,
    },
  },
};

// ============================================================
// x402 PAYMENT MIDDLEWARE
// ============================================================
// In production, import from 'x402-agent-toolkit'
// This is a simplified version showing the concept

function x402PaymentMiddleware(routeConfig, networks) {
  return async (req, res, next) => {
    // Find matching route
    const path = req.path;
    let matchedRoute = null;
    let routeKey = null;
    
    for (const [key, config] of Object.entries(routeConfig)) {
      if (path.startsWith(config.path.replace('/*', ''))) {
        matchedRoute = config;
        routeKey = key;
        break;
      }
    }
    
    if (!matchedRoute) {
      return next(); // Not a paid route
    }
    
    // Check for payment header
    const paymentHeader = req.headers['x402-payment'] || req.headers['payment-signature'];
    
    if (!paymentHeader) {
      // Return 402 Payment Required
      res.status(402);
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('X402-Endpoint', matchedRoute.path);
      res.setHeader('X402-Amount', matchedRoute.price);
      res.setHeader('X402-Asset', 'USDC');
      res.setHeader('X402-Networks', Object.keys(networks).join(','));
      
      return res.json({
        error: 'Payment Required',
        message: `This endpoint requires payment via x402 protocol`,
        payment: {
          endpoint: matchedRoute.path,
          price: matchedRoute.price,
          asset: 'USDC',
          networks: Object.keys(networks),
          instructions: 'Include X402-Payment header with valid credential',
        },
        accepted: {
          path: matchedRoute.path,
          backend: matchedRoute.backendName,
          price: matchedRoute.price,
          description: matchedRoute.description,
        },
      });
    }
    
    // In production: Verify payment on-chain using viem
    // This is where you'd validate the x402 payment credential
    
    next();
  };
}

// ============================================================
// HEALTH & DISCOVERY ENDPOINTS
// ============================================================

app.get('/health', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  
  res.json({
    status: 'healthy',
    service: 'x402-gateway-example',
    version: '1.0.0',
    routes: Object.entries(ROUTE_CONFIG).map(([key, route]) => ({
      path: route.path,
      price: route.price,
      backend: route.backendName,
      description: route.description,
    })),
    networks: Object.keys(SUPPORTED_NETWORKS),
    _links: {
      discovery: { href: '/.well-known/x402', method: 'GET' },
      accepted: { href: '/accepted', method: 'GET' },
    },
  });
});

// x402 Discovery Document
app.get('/.well-known/x402', (req, res) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const resources = Object.values(ROUTE_CONFIG).map(route => `${baseUrl}${route.path}`);
  
  res.json({
    version: 1,
    resources,
    instructions: '# x402 Payment Gateway\n\nPay-per-request APIs with USDC micropayments.',
  });
});

// Agent-friendly payment requirements
app.get('/accepted', (req, res) => {
  const routes = Object.entries(ROUTE_CONFIG).map(([key, route]) => ({
    path: route.path,
    backend: route.backendName,
    price: route.price,
    description: route.description,
    networks: Object.keys(SUPPORTED_NETWORKS),
  }));
  
  res.json({ routes });
});

// ============================================================
// EXAMPLE PAID ENDPOINTS
// ============================================================

// Crypto prices endpoint
app.get('/v1/crypto/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const response = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${symbol}&vs_currencies=usd`
    );
    const data = await response.json();
    
    res.json({
      source: 'CoinGecko',
      symbol,
      price: data[symbol]?.usd,
      currency: 'USD',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch crypto prices' });
  }
});

// Weather endpoint
app.get('/v1/weather', async (req, res) => {
  try {
    const { latitude = 40.7128, longitude = -74.0060 } = req.query;
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`
    );
    const data = await response.json();
    
    res.json({
      source: 'Open-Meteo',
      location: { latitude, longitude },
      weather: data.current_weather,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

// Forex rates endpoint
app.get('/v1/forex/:base', async (req, res) => {
  try {
    const { base = 'USD' = req.params.base;
    const response = await fetch(
      `https://api.exchangerate.host/latest?base=${base}`
    );
    const data = await response.json();
    
    res.json({
      source: 'ExchangeRate.host',
      base,
      rates: data.rates,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch forex rates' });
  }
});

// News endpoint
app.get('/v1/news', async (req, res) => {
  try {
    const { query = 'technology' } = req.query;
    const apiKey = process.env.NEWS_API_KEY;
    
    if (!apiKey) {
      return res.status(500).json({ error: 'News API key not configured' });
    }
    
    const response = await fetch(
      `https://newsapi.org/v2/everything?q=${query}&apiKey=${apiKey}&pageSize=10`
    );
    const data = await response.json();
    
    res.json({
      source: 'NewsAPI',
      query,
      articles: data.articles?.slice(0, 10).map(a => ({
        title: a.title,
        description: a.description,
        url: a.url,
        publishedAt: a.publishedAt,
      })),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch news' });
  }
});

// ============================================================
// APPLY MIDDLEWARE AND START SERVER
// ============================================================

app.use(x402PaymentMiddleware(ROUTE_CONFIG, SUPPORTED_NETWORKS));

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║  x402 Gateway Server                                       ║
║  ─────────────────────────────────────────────────────────  ║
║  Server running on port ${PORT}                              ║
║                                                            ║
║  Endpoints:                                                ║
║  • GET /health          - Service health & routes         ║
║  • GET /.well-known/x402 - x402 discovery                  ║
║  • GET /accepted        - Agent payment requirements      ║
║  • GET /v1/crypto/*     - Paid crypto prices              ║
║  • GET /v1/weather/*    - Paid weather data               ║
║  • GET /v1/forex/*      - Paid forex rates                ║
║  • GET /v1/news/*       - Paid news API                   ║
║                                                            ║
║  Networks: ${Object.keys(SUPPORTED_NETWORKS).join(', ').slice(0, 50)}...║
╚════════════════════════════════════════════════════════════╝
  `);
});
