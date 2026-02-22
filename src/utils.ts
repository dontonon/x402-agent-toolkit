import { ethers } from 'ethers';

/**
 * Convert various address formats to checksum address
 */
export function toChecksumAddress(address: string): string {
  try {
    return ethers.getAddress(address);
  } catch {
    throw new Error(`Invalid address: ${address}`);
  }
}

/**
 * Format amount with proper decimals
 */
export function formatAmount(amount: number, decimals: number = 6): string {
  return amount.toFixed(decimals);
}

/**
 * Parse amount from string with proper decimals
 */
export function parseAmount(amount: string, decimals: number = 6): number {
  return parseFloat(parseFloat(amount).toFixed(decimals));
}

/**
 * Validate endpoint URL
 */
export function validateEndpoint(endpoint: string): boolean {
  // Remove leading/trailing slashes
  const cleanEndpoint = endpoint.replace(/^\/+|\/+$/g, '');
  
  // Check for valid characters
  const validChars = /^[a-zA-Z0-9\-_\/\.:]+$/;
  if (!validChars.test(cleanEndpoint)) {
    return false;
  }

  // Check for path traversal attempts
  if (cleanEndpoint.includes('..') || cleanEndpoint.includes('//')) {
    return false;
  }

  return true;
}

/**
 * Extract coordinates from string
 */
export function extractCoordinates(input: string): { lat: number; lon: number } | null {
  const coordRegex = /(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)/;
  const match = input.match(coordRegex);
  
  if (match) {
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);
    
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return { lat, lon };
    }
  }
  
  return null;
}

/**
 * Extract cryptocurrency symbol from query
 */
export function extractCryptoSymbol(query: string): string | null {
  const symbols = [
    'btc', 'bitcoin', 'eth', 'ethereum', 'sol', 'solana', 
    'usdc', 'usdt', 'dai', 'matic', 'polygon', 'avax', 'avalanche',
    'bnb', 'xrp', 'ada', 'cardano', 'doge', 'dogecoin', 'shib', 'shiba'
  ];
  
  const lowerQuery = query.toLowerCase();
  
  for (const symbol of symbols) {
    if (lowerQuery.includes(symbol)) {
      return symbol;
    }
  }
  
  return null;
}

/**
 * Extract stock symbol from query
 */
export function extractStockSymbol(query: string): string | null {
  const symbols = [
    'aapl', 'apple', 'msft', 'microsoft', 'googl', 'google', 'amzn', 'amazon',
    'tsla', 'tesla', 'nvda', 'nvidia', 'meta', 'facebook', 'nflx', 'netflix'
  ];
  
  const lowerQuery = query.toLowerCase();
  
  for (const symbol of symbols) {
    if (lowerQuery.includes(symbol)) {
      return symbol.toUpperCase();
    }
  }
  
  return null;
}

/**
 * Calculate cost for multiple calls
 */
export function calculateBatchCost(
  endpoints: string[],
  pricing: Record<string, number>
): number {
  return endpoints.reduce((total, endpoint) => {
    const price = pricing[endpoint] || 0.00005; // Default price
    return total + price;
  }, 0);
}

/**
 * Generate cache key for endpoint
 */
export function generateCacheKey(
  endpoint: string,
  params: Record<string, any> = {}
): string {
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join('&');
  
  return `${endpoint}?${sortedParams}`;
}

/**
 * Format error message for display
 */
export function formatErrorMessage(error: any): string {
  if (error.response?.data?.error) {
    return error.response.data.error.message || error.response.data.error;
  }
  
  if (error.message) {
    return error.message;
  }
  
  return 'Unknown error occurred';
}

/**
 * Delay execution
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry function with exponential backoff
 */
export async function retry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      // Don't retry on certain errors
      if (error.code === 'PAYMENT_REQUIRED' || error.code === 'INSUFFICIENT_FUNDS') {
        throw error;
      }
      
      // Exponential backoff
      const delayMs = baseDelay * Math.pow(2, i);
      await delay(delayMs);
    }
  }
  
  throw lastError!;
}

/**
 * Validate private key
 */
export function validatePrivateKey(privateKey: string): boolean {
  try {
    new ethers.Wallet(privateKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Generate random seed for avatar
 */
export function generateRandomSeed(): string {
  return Math.random().toString(36).substring(2, 15);
}

/**
 * Parse price from response
 */
export function parsePriceFromResponse(response: any): number | null {
  // Try different response formats
  if (response?.price !== undefined) {
    return parseFloat(response.price);
  }
  
  if (response?.data?.price !== undefined) {
    return parseFloat(response.data.price);
  }
  
  if (response?.quotes?.USD?.price !== undefined) {
    return parseFloat(response.quotes.USD.price);
  }
  
  if (Array.isArray(response) && response[0]?.price !== undefined) {
    return parseFloat(response[0].price);
  }
  
  return null;
}

/**
 * Format price for display
 */
export function formatPrice(price: number, currency: string = 'USD'): string {
  if (price >= 1) {
    return `${currency} ${price.toFixed(2)}`;
  } else if (price >= 0.01) {
    return `${currency} ${price.toFixed(4)}`;
  } else {
    return `${currency} ${price.toFixed(8)}`;
  }
}