# x402 Agent Toolkit

A comprehensive toolkit for building AI agents that can interact with x402 payment-protected APIs. This toolkit provides easy access to 18+ monetized API endpoints across crypto, stocks, weather, forex, data, games, and more.

## 🚀 Features

- **18+ x402 API Endpoints** - Access premium data with micro-payments
- **Payment Integration** - Built-in x402 payment handling
- **Multi-Provider Support** - Aggregates data from multiple sources
- **Agent-Friendly** - Designed for AI agent workflows
- **MIT Licensed** - Free to use and modify

## 📦 Installation

```bash
npm install x402-agent-toolkit
# or
yarn add x402-agent-toolkit
```

## 🎯 Quick Start

```javascript
const { X402Client } = require('x402-agent-toolkit');

// Initialize client with your wallet
const client = new X402Client({
  privateKey: process.env.WALLET_PRIVATE_KEY, // Your wallet private key
  network: 'base', // Base network (default)
});

// Fetch crypto price (requires 0.0001 USDC payment)
const btcPrice = await client.getCryptoPrice('bitcoin');
console.log(`BTC Price: $${btcPrice.usd}`);

// Get weather forecast (requires 0.00005 USDC payment)
const forecast = await client.getWeatherForecast(40.7128, -74.0060);
console.log(`NYC Forecast: ${forecast.current.temperature_2m}°C`);
```

## 🔌 Available Endpoints

### Crypto & Blockchain (0.0001 USDC each)
- `crypto/trending` - Trending cryptocurrencies
- `crypto/markets` - Top crypto markets
- `crypto/fear-greed` - Crypto Fear & Greed Index
- `crypto/alternative/listings` - Alternative coin listings
- `crypto/gainers` - Top gainers (24h)
- `crypto/losers` - Top losers (24h)
- `crypto/global` - Global crypto market data
- `crypto/binance-all` - Binance market data

### Forex & Commodities (0.00005 USDC each)
- `forex/latest` - Latest forex rates
- `forex/gold` - Gold price data
- `forex/nbp-rates` - NBP exchange rates

### Data & Utilities (0.00005 USDC each)
- `data/countries` - Country information
- `data/hackernews/top` - Hacker News top stories

### Sports & Entertainment (0.00005 USDC each)
- `sports/teams` - Sports teams information
- `football/live` - Live football scores
- `games/list` - Games list and details

### Images & Media (0.00002 USDC)
- `img/placeholder` - Placeholder images

### News & Information (0.00005 USDC)
- `news/top` - Top news headlines
- `news/hacker` - Hacker News (FREE)

### Fun & Entertainment (0.00002 USDC)
- `fun/dog` - Random dog pictures
- `fun/fox` - Random fox pictures
- `fun/joke` - Random jokes
- `fun/trivia` - Trivia questions

### Science & Space (0.0001 USDC)
- `space/apod` - NASA Astronomy Picture of the Day

### Development & Testing (FREE)
- `dev/httpbin` - HTTP testing endpoint
- `dev/ip` - IP address information

### Gift Recommendations (FREE during beta)
- `gift/recommend` - Personalized gift recommendations
- `gift/test` - Gift recommendation testing
- `gift/trending` - Trending gifts
- `gift/popular` - Popular gifts
- `gift/by-occasion` - Gifts by occasion
- `gift/by-persona` - Gifts by persona type
- `gift/by-twitter` - Gifts based on Twitter profile
- `gift/by-age` - Gifts by age group
- `gift/by-price` - Gifts by price range
- `gift/by-relationship` - Gifts by relationship
- `gift/under` - Gifts under specific price

### DeFi & OnChain Data (0.0001-0.0002 USDC)
- `defi/yields` - Best yield farming rates (0.0002 USDC)
- `defi/tvl` - Total Value Locked stats (0.0001 USDC)
- `onchain/gas` - Current gas prices (0.00005 USDC)
- `onchain/whales` - Whale wallet movements (0.0002 USDC)

### Market Signals (0.0001 USDC)
- `signals/crypto` - Crypto trading signals
- `signals/forex` - Forex trading signals

### Premium Services (Higher Pricing)
- `services/dex-scout` - DEX liquidity scouting (0.02 USDC)
- `services/alpha-signals` - AI trading signals (0.025 USDC)
- `services/agent-memory` - Persistent key-value store (0.005 USDC)

### Migrant Game APIs (FREE)
- `migrant-info/pricing` - Migrant game pricing
- `migrant-info/origins` - Migrant origins information
- `migrant-info/goals` - Migrant goals data
- `migrant-debug/status` - Migrant debug status
- `migrant/mint` - Migrant minting
- `migrant/adventure` - Migrant adventure data

### Swap & Trading (0.0001 USDC)
- `swap/quote` - Swap quote calculation
- `swap/execute` - Execute swap transactions

### Health & Monitoring (FREE)
- `health` - Health check endpoint

## 💰 Payment System

All paid endpoints use the x402 payment standard (HTTP 402 Payment Required). Payments are made in USDC on the Base network.

### Payment Flow
1. Request an endpoint
2. Receive HTTP 402 with payment details
3. Sign and send payment transaction
4. Include payment proof in `x402-response` header
5. Receive data

### Example Payment Response
```json
{
  "error": "Payment Required",
  "accepts": [{
    "scheme": "exact",
    "amount": "0.0001",
    "asset": "USDC",
    "network": "eip155:8453",
    "payTo": "0x21C48C3A7bea1702Da473598733295CeC409A1Bc"
  }],
  "description": "Access crypto/price/bitcoin - 0.0001 USDC on Base"
}
```

## 🛠️ Advanced Usage

### Custom API Client
```javascript
const { X402Client } = require('x402-agent-toolkit');

class MyAgentClient extends X402Client {
  async getCryptoAnalysis(coin) {
    const price = await this.getCryptoPrice(coin);
    const fearGreed = await this.getFearGreedIndex();
    const gainers = await this.getTopGainers();
    
    return {
      coin,
      price: price.usd,
      sentiment: fearGreed.value_classification,
      marketTrend: gainers[0]?.price_change_percentage_24h > 0 ? 'bullish' : 'bearish',
      timestamp: new Date().toISOString()
    };
  }
}
```

### Batch Requests
```javascript
// Fetch multiple data points in parallel
const [weather, stocks, crypto] = await Promise.all([
  client.getWeatherForecast(40.7128, -74.0060),
  client.getStockQuote('AAPL'),
  client.getCryptoPrice('ethereum')
]);
```

### Error Handling
```javascript
try {
  const data = await client.getCryptoPrice('bitcoin');
} catch (error) {
  if (error.status === 402) {
    console.log('Payment required:', error.accepts);
    // Handle payment flow
  } else if (error.status === 429) {
    console.log('Rate limited - try again later');
  } else {
    console.error('API Error:', error.message);
  }
}
```

## 🔧 Configuration

### Environment Variables
```bash
WALLET_PRIVATE_KEY=your_private_key_here
X402_API_KEY=optional_api_key
NETWORK=base  # or polygon, arbitrum, optimism
RPC_URL=your_custom_rpc_url
```

### Client Options
```javascript
const client = new X402Client({
  privateKey: process.env.WALLET_PRIVATE_KEY,
  network: 'base', // 'base', 'polygon', 'arbitrum', 'optimism'
  rpcUrl: process.env.RPC_URL, // Optional custom RPC
  apiKey: process.env.X402_API_KEY, // For premium features
  autoPay: true, // Automatically handle payments
  gasLimit: 300000, // Custom gas limit
  gasPrice: 'auto', // 'auto' or specific gwei
});
```

## 📊 Example Agent Integration

```javascript
// AI Agent using x402 APIs
class TradingAgent {
  constructor(x402Client) {
    this.client = x402Client;
  }
  
  async analyzeMarket() {
    const analysis = {
      crypto: await this.analyzeCrypto(),
      stocks: await this.analyzeStocks(),
      forex: await this.analyzeForex(),
      sentiment: await this.getMarketSentiment()
    };
    
    return this.generateRecommendation(analysis);
  }
  
  async analyzeCrypto() {
    const [btc, eth, fearGreed, gainers] = await Promise.all([
      this.client.getCryptoPrice('bitcoin'),
      this.client.getCryptoPrice('ethereum'),
      this.client.getFearGreedIndex(),
      this.client.getTopGainers()
    ]);
    
    return {
      btcPrice: btc.usd,
      ethPrice: eth.usd,
      sentiment: fearGreed.value_classification,
      topMover: gainers[0]?.name
    };
  }
  
  // ... more analysis methods
}
```

## 🚨 Security Notes

⚠️ **Important Security Practices:**
1. **Never commit private keys** to version control
2. **Use environment variables** for sensitive data
3. **Test with small amounts** first
4. **Keep wallet funds minimal** for API usage
5. **Use separate wallets** for development vs production

## 📈 Pricing & Costs

| Category | Price (USDC) | Example Endpoint |
|----------|--------------|------------------|
| Crypto Data | 0.0001 | `crypto/trending` |
| Forex Data | 0.00005 | `forex/latest` |
| Sports & Games | 0.00005 | `football/live` |
| Images | 0.00002 | `img/placeholder` |
| Fun & Entertainment | 0.00002 | `fun/joke` |
| DeFi & OnChain | 0.0001-0.0002 | `defi/yields` |
| Premium Services | 0.005-0.025 | `services/alpha-signals` |
| Gift Recommendations | FREE (beta) | `gift/recommend` |
| Migrant Game APIs | FREE | `migrant-info/pricing` |

**Estimated costs:** ~$0.05 for 1000 API calls (mixed endpoints)

## 🔗 Links & Resources

- **Live API**: https://allium-x402.vercel.app
- **x402 Standard**: https://x402.org
- **Base Network**: https://base.org
- **GitHub Issues**: https://github.com/yourusername/x402-agent-toolkit/issues
- **Documentation**: https://docs.x402.org

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built on [x402](https://x402.org) payment standard
- Powered by [Base](https://base.org) network
- Data from multiple free APIs (CoinGecko, Open-Meteo, Frankfurter, etc.)
- Inspired by the need for monetizable AI agent APIs

---

**Need help?** Open an issue or join our Discord community!