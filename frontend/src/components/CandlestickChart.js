import React from 'react';
import { ResponsiveContainer, ComposedChart, Line, XAxis, YAxis, Tooltip, Cell } from 'recharts';

const CandlestickChart = ({ data, timeframe }) => {
  if (!data || data.length === 0) {
    return <div className="text-gray-400 text-sm">Sem dados</div>;
  }

  // Preparar dados para o gráfico
  const chartData = data.map((candle, index) => ({
    index: index + 1,
    open: candle.open,
    close: candle.close,
    high: candle.high,
    low: candle.low,
    color: candle.cor === 'verde' ? '#10b981' : '#ef4444',
    isGreen: candle.cor === 'verde'
  }));

  // Calcular min e max para o eixo Y
  const allPrices = data.flatMap(d => [d.high, d.low]);
  const minPrice = Math.min(...allPrices);
  const maxPrice = Math.max(...allPrices);
  const margin = (maxPrice - minPrice) * 0.1;

  // Custom Candlestick
  const CustomCandlestick = (props) => {
    const { x, y, width, payload, index } = props;
    if (!payload) return null;

    const { open, close, high, low, color } = payload;
    
    const yOpen = y - ((open - minPrice) / (maxPrice - minPrice)) * 100;
    const yClose = y - ((close - minPrice) / (maxPrice - minPrice)) * 100;
    const yHigh = y - ((high - minPrice) / (maxPrice - minPrice)) * 100;
    const yLow = y - ((low - minPrice) / (maxPrice - minPrice)) * 100;
    
    const candleWidth = 6;
    const candleX = x - candleWidth / 2;

    return (
      <g>
        {/* Linha vertical (high-low) */}
        <line
          x1={x}
          y1={yHigh}
          x2={x}
          y2={yLow}
          stroke={color}
          strokeWidth={1}
        />
        {/* Corpo da vela */}
        <rect
          x={candleX}
          y={Math.min(yOpen, yClose)}
          width={candleWidth}
          height={Math.abs(yOpen - yClose) || 1}
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      </g>
    );
  };

  return (
    <div className="w-full h-32">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          margin={{ top: 5, right: 5, left: 0, bottom: 5 }}
        >
          <XAxis
            dataKey="index"
            tick={{ fill: '#9ca3af', fontSize: 10 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={{ stroke: '#374151' }}
          />
          <YAxis
            domain={[minPrice - margin, maxPrice + margin]}
            tick={{ fill: '#9ca3af', fontSize: 10 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={{ stroke: '#374151' }}
            width={60}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '8px',
              padding: '8px'
            }}
            labelStyle={{ color: '#9ca3af', fontSize: '12px' }}
            itemStyle={{ color: '#fff', fontSize: '12px' }}
            formatter={(value, name) => {
              if (name === 'open') return [`Abertura: $${value.toFixed(2)}`, ''];
              if (name === 'close') return [`Fechamento: $${value.toFixed(2)}`, ''];
              if (name === 'high') return [`Máxima: $${value.toFixed(2)}`, ''];
              if (name === 'low') return [`Mínima: $${value.toFixed(2)}`, ''];
              return [value, name];
            }}
          />
          {/* Renderizar velas customizadas */}
          <Line
            dataKey="close"
            stroke="none"
            dot={false}
            shape={<CustomCandlestick />}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default CandlestickChart;
