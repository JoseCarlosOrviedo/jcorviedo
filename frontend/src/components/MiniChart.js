import React from 'react';
import { ResponsiveContainer, ComposedChart, XAxis, YAxis, Tooltip, Bar } from 'recharts';

const MiniChart = ({ data, timeframe }) => {
  if (!data || data.length === 0) {
    return <div className="text-gray-400 text-sm">Sem dados</div>;
  }

  // Preparar dados para candlestick
  const chartData = data.map((candle, index) => ({
    index: index + 1,
    open: candle.open,
    close: candle.close,
    high: candle.high,
    low: candle.low,
    isGreen: candle.cor === 'verde',
    color: candle.cor === 'verde' ? '#10b981' : '#ef4444',
    // Para a barra do corpo
    bodyLow: Math.min(candle.open, candle.close),
    bodyHigh: Math.max(candle.open, candle.close),
    bodySize: Math.abs(candle.close - candle.open)
  }));

  // Calcular range de preços
  const allPrices = data.flatMap(d => [d.high, d.low]);
  const minPrice = Math.min(...allPrices);
  const maxPrice = Math.max(...allPrices);
  const margin = (maxPrice - minPrice) * 0.05;

  // Componente customizado de candlestick
  const CustomCandlestick = (props) => {
    const { x, y, width, height, payload } = props;
    if (!payload) return null;

    const { open, close, high, low, color, isGreen } = payload;
    
    // Escala vertical baseada no range
    const scale = height / (maxPrice - minPrice + 2 * margin);
    
    const yHigh = y + height - ((high - minPrice + margin) * scale);
    const yLow = y + height - ((low - minPrice + margin) * scale);
    const yOpen = y + height - ((open - minPrice + margin) * scale);
    const yClose = y + height - ((close - minPrice + margin) * scale);
    
    const candleWidth = Math.max(width * 0.6, 4);
    const candleX = x + (width - candleWidth) / 2;
    
    const bodyTop = Math.min(yOpen, yClose);
    const bodyHeight = Math.abs(yOpen - yClose) || 1;

    return (
      <g>
        {/* Linha vertical (pavio superior e inferior) */}
        <line
          x1={x + width / 2}
          y1={yHigh}
          x2={x + width / 2}
          y2={yLow}
          stroke={color}
          strokeWidth={1.5}
        />
        {/* Corpo da vela */}
        <rect
          x={candleX}
          y={bodyTop}
          width={candleWidth}
          height={bodyHeight}
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      </g>
    );
  };

  return (
    <div className="w-full h-24 mt-2">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
          <XAxis
            dataKey="index"
            tick={{ fill: '#6b7280', fontSize: 9 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={false}
          />
          <YAxis
            domain={[minPrice - margin, maxPrice + margin]}
            tick={{ fill: '#6b7280', fontSize: 9 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '6px',
              padding: '8px',
              fontSize: '11px'
            }}
            labelStyle={{ color: '#9ca3af', marginBottom: '4px' }}
            formatter={(value, name) => {
              if (name === 'open') return [`$${value.toFixed(2)}`, 'Abertura'];
              if (name === 'close') return [`$${value.toFixed(2)}`, 'Fechamento'];
              if (name === 'high') return [`$${value.toFixed(2)}`, 'Máxima'];
              if (name === 'low') return [`$${value.toFixed(2)}`, 'Mínima'];
              return null;
            }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-gray-800 border border-gray-700 rounded-lg p-2 text-xs">
                    <p className="text-gray-400 mb-1">Vela #{data.index}</p>
                    <p className={data.isGreen ? 'text-green-400' : 'text-red-400'}>
                      {data.isGreen ? '▲ Alta' : '▼ Baixa'}
                    </p>
                    <p className="text-white">A: ${data.open.toFixed(2)}</p>
                    <p className="text-white">F: ${data.close.toFixed(2)}</p>
                    <p className="text-gray-400">H: ${data.high.toFixed(2)}</p>
                    <p className="text-gray-400">L: ${data.low.toFixed(2)}</p>
                  </div>
                );
              }
              return null;
            }}
          />
          {/* Renderizar candlesticks usando Bar com shape customizado */}
          <Bar
            dataKey="bodySize"
            shape={<CustomCandlestick />}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MiniChart;
