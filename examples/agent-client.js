// ============================================================
// Example: Agent Paying for x402 Endpoints
// ============================================================
// This example shows how an AI agent can discover and pay for
// x402-enabled API endpoints using USDC micropayments.

/**
 * Example: Agent Payment Flow
 * 
 * 1. Discover available endpoints via /health or /.well-known/x402
 * 2. Select desired endpoint and check /accepted for payment details
 * 3. Create payment credential using x402 client library
 * 4. Make request with X402-Payment header
 * 5. Handle 402 response or receive data
 */

// ============================================================
// DISCOVERY: Finding Available Paid Endpoints
// ============================================================

async function discoverEndpoints(gatewayUrl) {
  // Get health info with available routes
  const healthRes = await fetch(`${gatewayUrl}/health`);
  const health = await healthRes.json();
  
  console.log('Available paid endpoints:');
  health.routes.forEach(route => {
    console.log(`  ${route.path} - ${route.price} (${route.backend})`);
  });
  
  return health;
}

// Example output:
// Available paid endpoints:
//   /v1/crypto/* - $0.0001 (Crypto Prices)
//   /v1/weather/* - $0.00005 (Weather Data)
//   /v1/forex/* - $0.00005 (Forex Rates)


// ============================================================
// CHECK PAYMENT REQUIREMENTS
// ============================================================

async function getPaymentRequirements(gatewayUrl, endpoint) {
  const res = await fetch(`${gatewayUrl}/accepted`);
  const data = await res.json();
  
  // Find specific endpoint
  const route = data.routes.find(r => endpoint.startsWith(r.path));
  return route;
}

// Example output:
// {
//   path: '/v1/crypto/*',
//   backend: 'Crypto Prices',
//   price: '$0.0001',
//   networks: ['eip155:8453', 'eip155:1', 'solana:...'],
// }


/**
 * ============================================================
 * CREATING A PAYMENT (simplified - see x402 SDK for full impl)
 * ============================================================
 * 
 * The x402 payment credential is created as follows:
 * 
 * 1. Build payment payload:
 * {
 *   scheme: 'x402',
 *   payload: {
 *     channel: '/v1/crypto/bitcoin',
 *     maxAmount: '100',  // atomic units
 *     asset: 'USDC',
 *     network: 'eip155:8453',  // Base
 *     payTo: '0x...',  // recipient address
 *     from: '0x...',  // payer address
 *     nonce: Date.now().toString(),
 *   }
 * }
 * 
 * 2. Sign with payer's private key using EIP-712
 * 
 * 3. Encode as base64 and include in X402-Payment header
 */

// ============================================================
// MAKING A PAID REQUEST
// ============================================================

async function makePaidRequest(gatewayUrl, endpoint, payment) {
  const response = await fetch(`${gatewayUrl}${endpoint}`, {
    headers: {
      'X402-Payment': payment,  // Base64-encoded payment credential
      'Accept': 'application/json',
    },
  });
  
  if (response.status === 402) {
    // Payment required - parse requirements from response
    const error = await response.json();
    console.log('Payment required:', error.payment);
    return { needsPayment: true, requirements: error.payment };
  }
  
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  
  return { needsPayment: false, data: await response.json() };
}


// ============================================================
// COMPLETE AGENT EXAMPLE
// ============================================================

async function agentExample() {
  const GATEWAY_URL = process.env.X402_GATEWAY || 'https://your-gateway.com';
  
  // Step 1: Discover what endpoints are available
  const health = await discoverEndpoints(GATEWAY_URL);
  
  // Step 2: I want crypto prices, check payment requirements
  const cryptoReqs = await getPaymentRequirements(GATEWAY_URL, '/v1/crypto/bitcoin');
  console.log('\nCrypto endpoint requirements:', cryptoReqs);
  
  // Step 3: Create payment (this would use x402 SDK)
  // In production: const payment = await createX402Payment(cryptoReqs);
  const payment = 'eyJzY2hlbWVW...'; // base64 encoded
  
  // Step 4: Make the paid request
  const result = await makePaidRequest(GATEWAY_URL, '/v1/crypto/bitcoin', payment);
  
  if (result.needsPayment) {
    console.log('Oops, need to set up payment first!');
  } else {
    console.log('Got data:', result.data);
  }
}

// ============================================================
// USING THE X402 CLIENT LIBRARY
// ============================================================

/**
 * In production, use the @x402/client library:
 * 
 * import { X402Client } from '@x402/client';
 * 
 * const client = new X402Client({
 *   privateKey: '0x...',  // Agent's wallet private key
 *   gateway: 'https://your-gateway.com',
 * });
 * 
 * // Make a paid request
 * const data = await client.request('/v1/crypto/bitcoin', {
 *   maxAmount: 100,  // atomic units
 *   network: 'eip155:8453',  // Base
 * });
 */

// ============================================================
// IDEMPOTENCY: SAFE RETRIES
// ============================================================

/**
 * To prevent double-charging on retries, include payment-identifier:
 * 
 * const response = await fetch(`${gatewayUrl}/v1/crypto/bitcoin`, {
 *   headers: {
 *     'X402-Payment': payment,
 *     'payment-identifier': 'req-12345',  // Same ID for retries
 *   },
 * });
 * 
 * The gateway will cache the first successful payment and
 * return cached results for requests with the same identifier.
 */

// ============================================================
// ERROR HANDLING
// ============================================================

/**
 * Possible response codes:
 * 
 * 200 - Success, data returned
 * 402 - Payment required (check payment.* in response)
 * 429 - Rate limited (too many requests)
 * 500 - Backend error (may earn credit - see credit system)
 * 502 - Bad gateway
 * 503 - Service unavailable
 * 504 - Gateway timeout
 * 
 * For 500-504 errors, you may be eligible for a credit.
 * Credits are stored per-payer per-route and automatically
 * applied to future requests.
 */

// Run example if executed directly
// agentExample().catch(console.error);

export {
  discoverEndpoints,
  getPaymentRequirements,
  makePaidRequest,
};
