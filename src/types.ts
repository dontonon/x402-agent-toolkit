export interface X402Config {
  /** Private key for wallet operations */
  privateKey: string;
  /** Network: 'base' or 'mainnet' */
  network: 'base' | 'mainnet';
  /** API base URL */
  apiBaseUrl?: string;
  /** Payment configuration */
  paymentConfig?: PaymentConfig;
  /** Maximum daily spend in USDC */
  maxDailySpend?: number;
}

export interface PaymentConfig {
  /** Default asset for payments */
  defaultAsset: string;
  /** Gas limit for transactions */
  gasLimit: number;
  /** Max fee per gas (gwei) */
  maxFeePerGas: string;
  /** Max priority fee per gas (gwei) */
  maxPriorityFeePerGas: string;
}

export interface CallOptions {
  /** Payment amount in USDC */
  amount: number;
  /** Asset for payment (default: USDC) */
  asset?: string;
  /** Skip payment for free endpoints */
  free?: boolean;
  /** Additional headers */
  headers?: Record<string, string>;
  /** Timeout in milliseconds */
  timeout?: number;
}

export interface X402Response {
  /** Whether the call was successful */
  success: boolean;
  /** Response data */
  data?: any;
  /** Error information */
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  /** Metadata about the call */
  metadata?: {
    cost: string;
    asset: string;
    txHash?: string;
    timestamp: string;
  };
}

export interface Payment {
  /** Recipient address */
  to: string;
  /** Amount in USDC */
  amount: number;
  /** Asset for payment */
  asset: string;
  /** Network */
  network: string;
  /** Transaction hash (if sent) */
  txHash?: string;
}

export interface BatchRequest {
  endpoint: string;
  options: CallOptions;
}

export interface BatchResult {
  endpoint: string;
  response: X402Response;
}

export interface Stats {
  totalCalls: number;
  totalSpent: number;
  successRate: number;
  byEndpoint: Record<string, { calls: number; spent: number }>;
}

export interface WebhookConfig {
  url: string;
  events: string[];
  secret: string;
}

export interface WebhookEvent {
  type: string;
  data: any;
  timestamp: string;
  signature?: string;
}