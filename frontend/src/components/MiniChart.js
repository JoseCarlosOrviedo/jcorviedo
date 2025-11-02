import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const MiniChart = ({ data, timeframe }) => {
  if (!data || data.length === 0) {
    return <div className="text-gray-400 text-sm">Sem dados</div>;
  }

  // Preparar dados para o gráfico
  const chartData = data.map((candle, index) => ({
    index: index + 1,
    price: candle.close,
    high: candle.high,
    low: candle.low,
  }));

  // Calcular média
  const avgPrice = data.reduce((sum, c) => sum + c.close, 0) / data.length;

  return (
    <div className="w-full h-24 mt-2">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
          <XAxis
            dataKey="index"
            tick={{ fill: '#6b7280', fontSize: 9 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#6b7280', fontSize: 9 }}
            axisLine={{ stroke: '#374151' }}
            tickLine={false}
            domain={['auto', 'auto']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '6px',
              padding: '6px',
              fontSize: '11px'
            }}
            labelStyle={{ color: '#9ca3af' }}
            formatter={(value) => [`$${value.toFixed(2)}`, 'Preço']}
          />
          <ReferenceLine
            y={avgPrice}
            stroke="#fbbf24"
            strokeDasharray="3 3"
            strokeWidth={1}
          />
          <Line
            type="monotone"
            dataKey="price"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={false}
            animationDuration={300}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MiniChart;
