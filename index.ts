import { WebSocketServer } from 'ws';

// 1. Start the local WebSocket Server
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8080;
const wss = new WebSocketServer({ port: PORT });
console.log(`📡 Server running on port ${PORT}`);

// Keep track of how many frontends are connected
wss.on('connection', (clientWs) => {
  console.log(`💻 New React client connected. Total clients: ${wss.clients.size}`);
  
  clientWs.on('close', () => {
    console.log(`💻 React client disconnected. Total clients: ${wss.clients.size}`);
  });
});

// 2. Connect to Coinbase
const url = 'wss://ws-feed.exchange.coinbase.com';
let coinbaseWs: WebSocket;
let reconnectTimeout = 1000;

function connectToCoinbase() {
  console.log(`\n🔄 Attempting connection to Coinbase...`);
  coinbaseWs = new WebSocket(url);

  coinbaseWs.onopen = () => {
    console.log('✅ Connected to Coinbase');
    reconnectTimeout = 1000;
    
    coinbaseWs.send(JSON.stringify({
      type: 'subscribe',
      product_ids: ['ETH-USD', 'SOL-USD'],
      channels: ['ticker']
    }));
  };

  coinbaseWs.onmessage = (event) => {
    const data = JSON.parse(event.data as string);
    
    if (data.type === 'ticker') {
      const payload = JSON.stringify({
        type: 'ticker',
        product_id: data.product_id,
        price: data.price
      });

      // 3. Broadcast to all connected React clients
      wss.clients.forEach((client) => {
        if (client.readyState === 1) { // 1 means OPEN
          client.send(payload);
        }
      });
    }
  };

  coinbaseWs.onclose = () => {
    console.log(`🔌 Coinbase connection closed. Reconnecting in ${reconnectTimeout / 1000}s...`);
    setTimeout(connectToCoinbase, reconnectTimeout);
    reconnectTimeout = Math.min(reconnectTimeout * 2, 30000); 
  };

  coinbaseWs.onerror = () => coinbaseWs.close();
}

connectToCoinbase();