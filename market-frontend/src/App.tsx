import { useEffect, useRef } from 'react';
import './index.css';

function App() {
  // Refs for the text DOM elements
  const ethRef = useRef<HTMLSpanElement>(null);
  const solRef = useRef<HTMLSpanElement>(null);

  // Refs for the Canvas DOM elements
  const ethCanvasRef = useRef<HTMLCanvasElement>(null);
  const solCanvasRef = useRef<HTMLCanvasElement>(null);

  // Refs to hold the data history (bypassing React state)
  const ethHistory = useRef<number[]>([]);
  const solHistory = useRef<number[]>([]);

  // The core GPU drawing engine
  const drawChart = (canvas: HTMLCanvasElement, prices: number[], color: string) => {
    const ctx = canvas.getContext('2d');
    if (!ctx || prices.length < 2) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear the previous frame
    ctx.clearRect(0, 0, width, height);

    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1; // Prevent division by zero

    ctx.beginPath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;

    // Map the prices to X and Y pixels on the canvas
    prices.forEach((price, index) => {
      const x = (index / (prices.length - 1)) * width;
      // Scale Y to fit inside the canvas, leaving 10px padding on top and bottom
      const y = height - 10 - ((price - min) / range) * (height - 20);

      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.stroke();
  };

  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8080');

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'ticker') {
        
        // 1. Explicitly define the types upfront so TS doesn't panic
        let textEl: HTMLSpanElement | null = null;
        let canvasEl: HTMLCanvasElement | null = null;
        let history: number[] | null = null;

        // 2. Assign them using standard if/else logic
        if (data.product_id === 'ETH-USD') {
          textEl = ethRef.current;
          canvasEl = ethCanvasRef.current;
          history = ethHistory.current;
        } else if (data.product_id === 'SOL-USD') {
          textEl = solRef.current;
          canvasEl = solCanvasRef.current;
          history = solHistory.current;
        }

        // 3. Execute the rendering logic
        if (textEl && canvasEl && history) {
          const oldPrice = parseFloat(textEl.textContent?.replace('$', '') || '0');
          const newPrice = parseFloat(data.price);

          textEl.textContent = `$${newPrice.toFixed(2)}`;
          
          textEl.classList.remove('flash-up', 'flash-down');
          void textEl.offsetWidth; 
          
          let color = '#f8fafc'; 
          if (newPrice > oldPrice) {
            textEl.classList.add('flash-up');
            color = '#22c55e'; 
          } else if (newPrice < oldPrice) {
            textEl.classList.add('flash-down');
            color = '#ef4444'; 
          }

          history.push(newPrice);
          if (history.length > 50) history.shift(); 
          
          drawChart(canvasEl, history, color);
        }
      }
    };

    return () => ws.close(); 
  }, []);

  return (
    <div style={{ display: 'flex' }}>
      <div className="ticker-card">
        <h2>Ethereum</h2>
        <span ref={ethRef} className="price">Loading...</span>
        <canvas ref={ethCanvasRef} className="chart" width={300} height={100} />
      </div>
      
      <div className="ticker-card">
        <h2>Solana</h2>
        <span ref={solRef} className="price">Loading...</span>
        <canvas ref={solCanvasRef} className="chart" width={300} height={100} />
      </div>
    </div>
  );
}

export default App;