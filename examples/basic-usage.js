// Basic usage example for x402-agent-toolkit
// Note: This is a conceptual example since the actual package is in TypeScript

const { X402Client } = require('x402-agent-toolkit');

// Initialize client with your wallet
const client = new X402Client({
  privateKey: process.env.PRIVATE_KEY, // Your wallet private key
  network: 'base', // 'base' or 'mainnet'
  apiBaseUrl: 'https://allium-x402.vercel.app/api'
});

async function exampleUsage() {
  console.log('=== x402 Agent Toolkit Examples ===\n');

  // Example 1: Get Bitcoin price
  console.log('1. Getting Bitcoin price...');
  try {
    const btcPrice = await client.call('crypto/price/bitcoin', {
      amount: 0.0001, // 0.0001 USDC
      asset: 'USDC'
    });
    
    if (btcPrice.success) {
      console.log(`   Bitcoin price: $${btcPrice.data.price}`);
      console.log(`   Cost: ${btcPrice.metadata.cost} ${btcPrice.metadata.asset}`);
      console.log(`   TX: ${btcPrice.metadata.txHash}`);
    } else {
      console.log(`   Error: ${btcPrice.error.message}`);
    }
  } catch (error) {
    console.log(`   Error: ${error.message}`);
  }

  // Example 2: Get weather forecast (free coordinates)
  console.log('\n2. Getting weather forecast for New York...');
  try {
    const weather = await client.call('weather/forecast/40.7128,-74.0060', {
      amount: 0.00005, // 0.00005 USDC
      asset: 'USDC'
    });
    
    if (weather.success) {
      console.log(`   Weather data received`);
      console.log(`   Cost: ${weather.metadata.cost} ${weather.metadata.asset}`);
    } else {
      console.log(`   Error: ${weather.error.message}`);
    }
  } catch (error) {
    console.log(`   Error: ${error.message}`);
  }

  // Example 3: Free endpoint - Hacker News
  console.log('\n3. Getting top Hacker News stories (FREE)...');
  try {
    const news = await client.call('news/hacker', { free: true });
    
    if (news.success) {
      console.log(`   Got ${news.data.news.length} stories`);
      console.log(`   First story: ${news.data.news[0]?.title}`);
    } else {
      console.log(`   Error: ${news.error.message}`);
    }
  } catch (error) {
    console.log(`   Error: ${error.message}`);
  }

  // Example 4: Gift recommendations (FREE for first 100 users)
  console.log('\n4. Getting gift recommendations...');
  try {
    const gifts = await client.call('gift/recommend?who=tech+lover&budget=50', {
      free: true // Free during beta
    });
    
    if (gifts.success) {
      console.log(`   Got ${gifts.data.recommendations.length} gift ideas`);
      gifts.data.recommendations.forEach((gift, i) => {
        console.log(`   ${i + 1}. ${gift.name} - ${gift.price}`);
      });
    } else {
      console.log(`   Error: ${gifts.error.message}`);
    }
  } catch (error) {
    console.log(`   Error: ${error.message}`);
  }

  // Example 5: Batch requests
  console.log('\n5. Making batch requests...');
  try {
    const batch = client.createBatch();
    
    batch.add('crypto/price/ethereum', { amount: 0.0001 });
    batch.add('crypto/price/solana', { amount: 0.0001 });
    batch.add('crypto/trending', { amount: 0.0001 });
    
    const results = await batch.execute();
    
    console.log(`   Batch completed: ${results.length} requests`);
    results.forEach((result, i) => {
      console.log(`   ${i + 1}. ${result.endpoint}: ${result.response.success ? '✓' : '✗'}`);
    });
  } catch (error) {
    console.log(`   Error: ${error.message}`);
  }

  // Example 6: Check usage statistics
  console.log('\n6. Usage statistics:');
  const stats = client.getStats();
  console.log(`   Total calls: ${stats.totalCalls}`);
  console.log(`   Total spent: ${stats.totalSpent} USDC`);
  console.log(`   Success rate: ${(stats.successRate * 100).toFixed(1)}%`);

  console.log('\n=== Examples Complete ===');
}

// Run examples if this file is executed directly
if (require.main === module) {
  if (!process.env.PRIVATE_KEY) {
    console.error('Error: PRIVATE_KEY environment variable is required');
    console.error('Set it with: export PRIVATE_KEY=your_private_key_here');
    process.exit(1);
  }
  
  exampleUsage().catch(console.error);
}

module.exports = { exampleUsage };