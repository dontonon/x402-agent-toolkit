import { ethers } from 'ethers';
import axios from 'axios';
import {
  X402Config,
  CallOptions,
  X402Response,
  Payment,
  BatchRequest,
  BatchResult,
  Stats,
  WebhookConfig,
  WebhookEvent,
} from './types';

export class X402Client {
  private config: X402Config;
  private wallet: ethers.Wallet;
  private provider: ethers.JsonRpcProvider;
  private stats: Stats;
  private webhooks: WebhookConfig[] = [];

  constructor(config: X402Config) {
    this.config = {
      apiBaseUrl: 'https://allium-x402.vercel.app/api',
      maxDailySpend: 0.1,
      paymentConfig: {
        defaultAsset: 'USDC',
        gasLimit: 21000,
        maxFeePerGas: '2',
        maxPriorityFeePerGas: '1',
      },
      ...config,
    };

    // Initialize provider based on network
    const rpcUrl = this.config.network === 'base' 
      ? 'https://mainnet.base.org'
      : 'https://eth.llamarpc.com';

    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(this.config.privateKey, this.provider);

    // Initialize stats
    this.stats = {
      totalCalls: 0,
      totalSpent: 0,
      successRate: 0,
      byEndpoint: {},
    };
  }

  /**
   * Make a call to an x402-protected API endpoint
   */
  async call(endpoint: string, options: CallOptions): Promise<X402Response> {
    const startTime = Date.now();
    
    try {
      // Check if endpoint is free
      if (options.free) {
        return await this.makeFreeCall(endpoint);
      }

      // Check daily spending limit
      await this.checkSpendingLimit(options.amount);

      // Create payment
      const payment = await this.createPayment({
        to: '0x483AE22AaEc52c0a1871C07E631d325bF5C8A08', // Default x402 payment address
        amount: options.amount,
        asset: options.asset || this.config.paymentConfig!.defaultAsset,
        network: this.config.network,
      });

      // Send payment
      const txHash = await this.sendPayment(payment);
      payment.txHash = txHash;

      // Make API call with payment proof
      const response = await this.makePaidCall(endpoint, payment, options);

      // Update stats
      this.updateStats(endpoint, true, options.amount);

      // Trigger webhooks
      await this.triggerWebhook('payment_success', {
        endpoint,
        payment,
        response,
      });

      return {
        success: true,
        data: response.data,
        metadata: {
          cost: options.amount.toString(),
          asset: options.asset || this.config.paymentConfig!.defaultAsset,
          txHash,
          timestamp: new Date().toISOString(),
        },
      };

    } catch (error: any) {
      // Update stats
      this.updateStats(endpoint, false, 0);

      // Trigger webhooks
      await this.triggerWebhook('payment_failed', {
        endpoint,
        error: error.message,
      });

      return {
        success: false,
        error: {
          code: this.getErrorCode(error),
          message: error.message,
          details: error.response?.data || error,
        },
      };
    }
  }

  /**
   * Make a call with existing payment
   */
  async callWithPayment(endpoint: string, payment: Payment): Promise<X402Response> {
    try {
      const response = await this.makePaidCall(endpoint, payment, {});
      return {
        success: true,
        data: response.data,
        metadata: {
          cost: payment.amount.toString(),
          asset: payment.asset,
          txHash: payment.txHash,
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: this.getErrorCode(error),
          message: error.message,
          details: error.response?.data || error,
        },
      };
    }
  }

  /**
   * Create a batch of requests
   */
  createBatch(): Batch {
    return new Batch(this);
  }

  /**
   * Create a payment object
   */
  async createPayment(payment: Omit<Payment, 'txHash'>): Promise<Payment> {
    // Validate payment amount
    if (payment.amount <= 0) {
      throw new Error('Payment amount must be greater than 0');
    }

    // Check balance
    const balance = await this.getBalance(payment.asset);
    if (balance < payment.amount) {
      throw new Error(`Insufficient ${payment.asset} balance`);
    }

    return {
      ...payment,
      txHash: undefined,
    };
  }

  /**
   * Send a payment transaction
   */
  async sendPayment(payment: Payment): Promise<string> {
    const tx = {
      to: payment.to,
      value: ethers.parseEther(payment.amount.toString()),
      gasLimit: this.config.paymentConfig!.gasLimit,
      maxFeePerGas: ethers.parseUnits(this.config.paymentConfig!.maxFeePerGas, 'gwei'),
      maxPriorityFeePerGas: ethers.parseUnits(this.config.paymentConfig!.maxPriorityFeePerGas, 'gwei'),
    };

    const txResponse = await this.wallet.sendTransaction(tx);
    return txResponse.hash;
  }

  /**
   * Get wallet balance
   */
  async getBalance(asset: string = 'USDC'): Promise<number> {
    if (asset === 'ETH') {
      const balance = await this.provider.getBalance(this.wallet.address);
      return parseFloat(ethers.formatEther(balance));
    }

    // For USDC, you would need to query the token contract
    // This is a simplified version
    return 100; // Mock balance
  }

  /**
   * Get usage statistics
   */
  getStats(): Stats {
    return { ...this.stats };
  }

  /**
   * Set up webhook
   */
  setupWebhook(config: WebhookConfig): void {
    this.webhooks.push(config);
  }

  /**
   * Monitor an endpoint
   */
  monitor(
    endpoint: string,
    handlers: {
      onSuccess: (data: any, cost: number) => void;
      onError: (error: Error) => void;
    }
  ): void {
    // Implementation would set up periodic monitoring
    // This is a placeholder for the actual implementation
    console.log(`Monitoring endpoint: ${endpoint}`);
  }

  private async makeFreeCall(endpoint: string): Promise<X402Response> {
    const response = await axios.get(`${this.config.apiBaseUrl}/${endpoint}`);
    return {
      success: true,
      data: response.data,
      metadata: {
        cost: '0',
        asset: 'FREE',
        timestamp: new Date().toISOString(),
      },
    };
  }

  private async makePaidCall(
    endpoint: string,
    payment: Payment,
    options: CallOptions
  ): Promise<any> {
    const headers = {
      'x402-response': Buffer.from(
        JSON.stringify({
          amount: payment.amount,
          asset: payment.asset,
          network: payment.network,
          payTo: payment.to,
          txHash: payment.txHash,
        })
      ).toString('base64'),
      ...options.headers,
    };

    const config = {
      headers,
      timeout: options.timeout || 30000,
    };

    const response = await axios.get(
      `${this.config.apiBaseUrl}/${endpoint}`,
      config
    );

    return response;
  }

  private async checkSpendingLimit(amount: number): Promise<void> {
    // Check if adding this amount would exceed daily limit
    const today = new Date().toDateString();
    const todaySpent = 0; // This would be calculated from actual spending

    if (todaySpent + amount > (this.config.maxDailySpend || 0.1)) {
      throw new Error(`Daily spending limit exceeded. Limit: ${this.config.maxDailySpend} USDC`);
    }
  }

  private updateStats(endpoint: string, success: boolean, amount: number): void {
    this.stats.totalCalls++;
    this.stats.totalSpent += amount;

    if (!this.stats.byEndpoint[endpoint]) {
      this.stats.byEndpoint[endpoint] = { calls: 0, spent: 0 };
    }

    this.stats.byEndpoint[endpoint].calls++;
    this.stats.byEndpoint[endpoint].spent += amount;

    // Calculate success rate
    const successfulCalls = Object.values(this.stats.byEndpoint).reduce(
      (sum, ep) => sum + ep.calls,
      0
    );
    this.stats.successRate = successfulCalls / this.stats.totalCalls;
  }

  private getErrorCode(error: any): string {
    if (error.response?.status === 402) {
      return 'PAYMENT_REQUIRED';
    }
    if (error.code === 'INSUFFICIENT_FUNDS') {
      return 'INSUFFICIENT_FUNDS';
    }
    if (error.code === 'NETWORK_ERROR') {
      return 'NETWORK_ERROR';
    }
    return 'UNKNOWN_ERROR';
  }

  private async triggerWebhook(type: string, data: any): Promise<void> {
    const event: WebhookEvent = {
      type,
      data,
      timestamp: new Date().toISOString(),
    };

    for (const webhook of this.webhooks) {
      if (webhook.events.includes(type)) {
        try {
          // Add signature if secret is provided
          if (webhook.secret) {
            event.signature = this.signWebhookEvent(event, webhook.secret);
          }

          await axios.post(webhook.url, event, {
            headers: { 'Content-Type': 'application/json' },
          });
        } catch (error) {
          console.error('Failed to trigger webhook:', error);
        }
      }
    }
  }

  private signWebhookEvent(event: WebhookEvent, secret: string): string {
    // Simple HMAC signature for webhook verification
    const payload = JSON.stringify(event);
    // In a real implementation, you would use crypto.createHmac
    return 'signature-placeholder';
  }
}

export class Batch {
  private client: X402Client;
  private requests: BatchRequest[] = [];

  constructor(client: X402Client) {
    this.client = client;
  }

  add(endpoint: string, options: CallOptions): void {
    this.requests.push({ endpoint, options });
  }

  async execute(): Promise<BatchResult[]> {
    const results: BatchResult[] = [];

    for (const request of this.requests) {
      try {
        const response = await this.client.call(
          request.endpoint,
          request.options
        );
        results.push({
          endpoint: request.endpoint,
          response,
        });
      } catch (error: any) {
        results.push({
          endpoint: request.endpoint,
          response: {
            success: false,
            error: {
              code: 'BATCH_ERROR',
              message: error.message,
            },
          },
        });
      }
    }

    return results;
  }
}