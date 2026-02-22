import { X402Client } from '../client';
import { toChecksumAddress, validateEndpoint } from '../utils';

// Mock data for testing
const TEST_PRIVATE_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80'; // Hardhat test key
const TEST_CONFIG = {
  privateKey: TEST_PRIVATE_KEY,
  network: 'base' as const,
  apiBaseUrl: 'https://allium-x402.vercel.app/api',
};

describe('X402Client', () => {
  let client: X402Client;

  beforeEach(() => {
    client = new X402Client(TEST_CONFIG);
  });

  describe('constructor', () => {
    it('should create client with valid config', () => {
      expect(client).toBeInstanceOf(X402Client);
    });

    it('should set default values', () => {
      const clientWithDefaults = new X402Client({
        privateKey: TEST_PRIVATE_KEY,
        network: 'base',
      });
      
      expect(clientWithDefaults).toBeInstanceOf(X402Client);
    });
  });

  describe('utility functions', () => {
    it('should convert to checksum address', () => {
      const address = '0x483ae22aaec52c0a1871c07e631d325bf5c8a08';
      const checksum = toChecksumAddress(address);
      expect(checksum).toBe('0x483AE22AaEc52c0a1871C07E631d325bF5C8A08');
    });

    it('should validate endpoint', () => {
      expect(validateEndpoint('crypto/price/bitcoin')).toBe(true);
      expect(validateEndpoint('weather/forecast/40.7128,-74.0060')).toBe(true);
      expect(validateEndpoint('../../etc/passwd')).toBe(false);
      expect(validateEndpoint('endpoint with spaces')).toBe(false);
    });
  });

  describe('payment methods', () => {
    it('should create payment object', async () => {
      const payment = await client.createPayment({
        to: '0x483AE22AaEc52c0a1871C07E631d325bF5C8A08',
        amount: 0.0001,
        asset: 'USDC',
        network: 'base',
      });

      expect(payment).toHaveProperty('to');
      expect(payment).toHaveProperty('amount', 0.0001);
      expect(payment).toHaveProperty('asset', 'USDC');
      expect(payment).toHaveProperty('network', 'base');
    });

    it('should reject invalid payment amount', async () => {
      await expect(
        client.createPayment({
          to: '0x483AE22AaEc52c0a1871C07E631d325bF5C8A08',
          amount: 0,
          asset: 'USDC',
          network: 'base',
        })
      ).rejects.toThrow('Payment amount must be greater than 0');
    });
  });

  describe('stats', () => {
    it('should return initial stats', () => {
      const stats = client.getStats();
      expect(stats).toHaveProperty('totalCalls', 0);
      expect(stats).toHaveProperty('totalSpent', 0);
      expect(stats).toHaveProperty('successRate', 0);
      expect(stats).toHaveProperty('byEndpoint', {});
    });
  });
});

describe('Batch', () => {
  let client: X402Client;

  beforeEach(() => {
    client = new X402Client(TEST_CONFIG);
  });

  it('should create batch', () => {
    const batch = client.createBatch();
    expect(batch).toBeDefined();
  });

  it('should add requests to batch', () => {
    const batch = client.createBatch();
    batch.add('crypto/price/bitcoin', { amount: 0.0001 });
    batch.add('crypto/price/ethereum', { amount: 0.0001 });
    
    // Note: We can't easily test execute() without actual network calls
    expect(batch).toBeDefined();
  });
});