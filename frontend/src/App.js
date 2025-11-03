import { useState, useEffect, useRef } from 'react';
import '@/App.css';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [symbol, setSymbol] = useState('BTC/USDT');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [timeToNextCandle, setTimeToNextCandle] = useState(null);
  const intervalRef = useRef(null);
  const autoUpdateRef = useRef(null);

  // Calcular tempo até a próxima vela de 5m
  const calculateTimeToNextCandle = () => {
    const now = new Date();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    
    // Calcular minutos até próxima vela de 5m (0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55)
    const currentCandleMinute = Math.floor(minutes / 5) * 5;
    const nextCandleMinute = currentCandleMinute + 5;
    
    // Segundos totais até a próxima vela
    const minutesToNext = nextCandleMinute - minutes - 1;
    const secondsToNext = 60 - seconds;
    const totalSeconds = (minutesToNext * 60) + secondsToNext;
    
    return totalSeconds;
  };

  const analyzeSymbol = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${API}/analyze`, { symbol });
      setAnalysis(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Erro ao analisar');
    } finally {
      setLoading(false);
    }
  };

  // Efeito para atualização automática
  useEffect(() => {
    if (autoUpdate) {
      // Atualizar o countdown a cada segundo
      intervalRef.current = setInterval(() => {
        const timeLeft = calculateTimeToNextCandle();
        setTimeToNextCandle(timeLeft);
        
        // Executar análise quando faltar 50 segundos
        if (timeLeft === 50) {
          analyzeSymbol();
        }
      }, 1000);
      
      // Inicializar o tempo
      setTimeToNextCandle(calculateTimeToNextCandle());
      
      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    } else {
      // Limpar intervalo quando desativar
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setTimeToNextCandle(null);
    }
  }, [autoUpdate, symbol]);

  // Formatar tempo para exibição
  const formatTime = (seconds) => {
    if (seconds === null) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getDirectionColor = (direction) => {
    if (direction === 'Verde') return 'text-green-400';
    if (direction === 'Vermelha') return 'text-red-400';
    return 'text-yellow-400';
  };

  const getIntensityColor = (intensity) => {
    if (intensity.includes('Compra Forte')) return 'bg-green-600';
    if (intensity.includes('Compra')) return 'bg-green-500';
    if (intensity.includes('Venda Forte')) return 'bg-red-600';
    if (intensity.includes('Venda')) return 'bg-red-500';
    return 'bg-yellow-500';
  };

  const getRSIColor = (rsiValue) => {
    if (rsiValue < 20) return 'text-green-400 bg-green-900/30 border-green-500';
    if (rsiValue > 80) return 'text-red-400 bg-red-900/30 border-red-500';
    if (rsiValue < 30) return 'text-green-300 bg-green-900/20 border-green-600';
    if (rsiValue > 70) return 'text-red-300 bg-red-900/20 border-red-600';
    return 'text-yellow-400 bg-yellow-900/20 border-yellow-600';
  };

  const getRSI9010Color = (rsiValue) => {
    if (rsiValue < 10) return 'text-green-500 bg-green-900/40 border-green-400';
    if (rsiValue > 90) return 'text-red-500 bg-red-900/40 border-red-400';
    if (rsiValue < 20) return 'text-green-300 bg-green-900/20 border-green-600';
    if (rsiValue > 80) return 'text-red-300 bg-red-900/20 border-red-600';
    return 'text-yellow-400 bg-yellow-900/20 border-yellow-600';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
      {/* Header */}
      <div className="border-b border-gray-700 bg-gray-900/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                📊 Análise Técnica Multi-Timeframe
              </h1>
              <p className="text-gray-400 mt-1">Price Action & MM20 - Criptomoedas</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Control Panel */}
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6 mb-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Selecione a Criptomoeda
                </label>
                <select
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  data-testid="symbol-select"
                >
                  <option value="BTC/USDT">Bitcoin (BTC/USDT)</option>
                  <option value="ETH/USDT">Ethereum (ETH/USDT)</option>
                  <option value="BNB/USDT">Binance Coin (BNB/USDT)</option>
                  <option value="SOL/USDT">Solana (SOL/USDT)</option>
                  <option value="ADA/USDT">Cardano (ADA/USDT)</option>
                  <option value="XRP/USDT">Ripple (XRP/USDT)</option>
                  <option value="DOGE/USDT">Dogecoin (DOGE/USDT)</option>
                  <option value="DOT/USDT">Polkadot (DOT/USDT)</option>
                  <option value="MATIC/USDT">Polygon (MATIC/USDT)</option>
                  <option value="AVAX/USDT">Avalanche (AVAX/USDT)</option>
                </select>
              </div>
              <button
                onClick={analyzeSymbol}
                disabled={loading}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-semibold px-8 py-3 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:scale-100 shadow-lg"
                data-testid="analyze-button"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Analisando...
                  </span>
                ) : (
                  '🔍 Analisar'
                )}
              </button>
            </div>
            
            {/* Auto Update Toggle */}
            <div className="flex items-center justify-between bg-gray-700/50 rounded-lg p-4 border border-gray-600">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setAutoUpdate(!autoUpdate)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    autoUpdate ? 'bg-blue-600' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      autoUpdate ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
                <div>
                  <p className="text-sm font-medium text-white">Atualização Automática</p>
                  <p className="text-xs text-gray-400">Atualiza 50s antes da vela 5m fechar</p>
                </div>
              </div>
              
              {autoUpdate && timeToNextCandle !== null && (
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Próxima atualização em:</p>
                    <p className={`text-lg font-bold ${
                      timeToNextCandle <= 50 ? 'text-green-400 animate-pulse' : 'text-blue-400'
                    }`}>
                      {formatTime(timeToNextCandle)}
                    </p>
                  </div>
                  {timeToNextCandle <= 50 && (
                    <div className="flex items-center gap-1">
                      <div className="animate-ping h-2 w-2 rounded-full bg-green-500"></div>
                      <span className="text-xs text-green-400 font-semibold">Atualizando...</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-900/20 border border-red-500 rounded-lg p-4 mb-8" data-testid="error-message">
            <p className="text-red-400">❌ {error}</p>
          </div>
        )}

        {/* Analysis Results */}
        {analysis && (
          <div className="space-y-6" data-testid="analysis-results">
            {/* Header Info */}
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">{analysis.ATIVO}</h2>
                  <p className="text-gray-400 text-sm mt-1">
                    {new Date(analysis.TIMESTAMP).toLocaleString('pt-BR')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-gray-400 text-sm">Preço Atual</p>
                  <p className="text-3xl font-bold text-blue-400">{analysis.PRECO_ATUAL}</p>
                </div>
              </div>
            </div>

            {/* Resumo Executivo */}
            <div className="bg-gradient-to-br from-purple-900/30 to-blue-900/30 backdrop-blur-sm rounded-2xl border border-purple-500/50 p-6">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <span>🎯</span> Resumo Executivo
              </h3>
              <div className="space-y-4">
                <div>
                  <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${getIntensityColor(analysis.RESUMO_EXECUTIVO.INTENSIDADE_GERAL)}`}>
                    {analysis.RESUMO_EXECUTIVO.INTENSIDADE_GERAL}
                  </span>
                </div>
                <p className="text-gray-300 leading-relaxed">
                  {analysis.RESUMO_EXECUTIVO.CENARIO_PROVAVEL_30M}
                </p>
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <p className="text-sm text-gray-400">Níveis S/R Próximos</p>
                  <p className="text-lg font-semibold text-yellow-400">
                    {analysis.RESUMO_EXECUTIVO.NIVEL_SR_PROXIMO}
                  </p>
                </div>
              </div>
            </div>

            {/* Grid de Análises */}
            <div className="grid md:grid-cols-3 gap-6">
              {/* Análise Macro 4H */}
              <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <span>📈</span> Macro (4H)
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Zona S/R</p>
                    <p className="text-sm font-semibold text-yellow-400">
                      {analysis.MACRO_4H.S_R_ZONA}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Contexto</p>
                    <p className="text-sm text-gray-300">{analysis.MACRO_4H.S_R_CONTEXTO}</p>
                  </div>
                </div>
              </div>

              {/* Análise Tática 15M */}
              <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <span>⚡</span> Tática (15M)
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Tendência</p>
                    <p className="text-sm font-semibold">
                      {analysis.ABA_15M.TENDENCIA_15M} ({analysis.ABA_15M.FORCA_TENDENCIA_15M})
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">MM20</p>
                    <p className="text-sm text-gray-300">{analysis.ABA_15M.MM20_ACAO_15M}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Pavios</p>
                    <p className="text-sm text-gray-300">{analysis.ABA_15M.LEITURA_PAVIOS_15M}</p>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">RSI 80/20 (14)</p>
                      <div className={`inline-block px-3 py-1 rounded-lg border ${getRSIColor(analysis.ABA_15M.RSI_15M_VALOR)}`}>
                        <p className="text-sm font-bold">{analysis.ABA_15M.RSI_15M}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">RSI 90/10 (14)</p>
                      <div className={`inline-block px-3 py-1 rounded-lg border ${getRSI9010Color(analysis.ABA_15M.RSI_15M_90_10_VALOR)}`}>
                        <p className="text-sm font-bold">{analysis.ABA_15M.RSI_15M_90_10}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">RSI 90/10 (5)</p>
                      <div className={`inline-block px-3 py-1 rounded-lg border ${getRSI9010Color(analysis.ABA_15M.RSI_15M_90_10_P5_VALOR)}`}>
                        <p className="text-sm font-bold">{analysis.ABA_15M.RSI_15M_90_10_P5}</p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Bandas de Bollinger</p>
                    <div className="bg-gray-700/30 rounded-lg p-3 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Superior:</span>
                        <span className="text-red-400 font-semibold">${analysis.ABA_15M.BOLLINGER_15M.upper}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Média:</span>
                        <span className="text-blue-400 font-semibold">${analysis.ABA_15M.BOLLINGER_15M.middle}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Inferior:</span>
                        <span className="text-green-400 font-semibold">${analysis.ABA_15M.BOLLINGER_15M.lower}</span>
                      </div>
                      <div className="pt-2 border-t border-gray-600">
                        <p className="text-gray-300">{analysis.ABA_15M.BOLLINGER_15M.position}</p>
                        <p className="text-yellow-400 mt-1">{analysis.ABA_15M.BOLLINGER_15M.volatility}</p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Fractals</p>
                    <div className="bg-gray-700/30 rounded-lg p-3 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Fractals de Alta:</span>
                        <span className="text-green-400 font-semibold">{analysis.ABA_15M.FRACTALS_15M.total_high}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Fractals de Baixa:</span>
                        <span className="text-red-400 font-semibold">{analysis.ABA_15M.FRACTALS_15M.total_low}</span>
                      </div>
                      {analysis.ABA_15M.FRACTALS_15M.last_fractal_high && (
                        <div className="pt-1 border-t border-gray-600">
                          <p className="text-green-400">↑ Último Alta: ${analysis.ABA_15M.FRACTALS_15M.last_fractal_high.price.toFixed(2)}</p>
                        </div>
                      )}
                      {analysis.ABA_15M.FRACTALS_15M.last_fractal_low && (
                        <div>
                          <p className="text-red-400">↓ Último Baixa: ${analysis.ABA_15M.FRACTALS_15M.last_fractal_low.price.toFixed(2)}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Últimas 10 Velas</p>
                    <div className="flex gap-1">
                      {analysis.ABA_15M.HISTORICO_VELAS_15M.map((vela, idx) => (
                        <div
                          key={idx}
                          className={`w-6 h-8 rounded ${
                            vela.cor === 'verde' ? 'bg-green-500' : 'bg-red-500'
                          } transition-all hover:scale-110 cursor-pointer`}
                          title={`${vela.tipo.toUpperCase()}: ${vela.variacao > 0 ? '+' : ''}${vela.variacao}%`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-gray-700 space-y-2">
                    {/* Vela Atual */}
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Vela Atual (em andamento)</p>
                      <div className="flex items-center gap-2">
                        <span className={`text-base font-bold ${getDirectionColor(analysis.ABA_15M.DIRECAO_ATUAL_15M)}`}>
                          {analysis.ABA_15M.DIRECAO_ATUAL_15M}
                        </span>
                        <span className="text-sm text-gray-400">
                          ({analysis.ABA_15M.PROBABILIDADE_ATUAL_15M})
                        </span>
                      </div>
                    </div>
                    {/* Próxima Vela */}
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Próxima Vela (projeção)</p>
                      <div className="flex items-center gap-2">
                        <span className={`text-base font-bold ${getDirectionColor(analysis.ABA_15M.DIRECAO_PROXIMA_15M)}`}>
                          {analysis.ABA_15M.DIRECAO_PROXIMA_15M}
                        </span>
                        <span className="text-sm text-gray-400">
                          ({analysis.ABA_15M.PROBABILIDADE_PROXIMA_15M})
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Análise Micro 5M */}
              <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <span>🎲</span> Micro (5M)
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Padrão</p>
                    <p className="text-sm font-semibold">{analysis.ABA_5M.PADRAO_VELA_5M}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">MM20</p>
                    <p className="text-sm text-gray-300">{analysis.ABA_5M.MM20_ACAO_5M}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Pavios</p>
                    <p className="text-sm text-gray-300">{analysis.ABA_5M.LEITURA_PAVIOS_5M}</p>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">RSI 80/20 (14)</p>
                      <div className={`inline-block px-3 py-1 rounded-lg border ${getRSIColor(analysis.ABA_5M.RSI_5M_VALOR)}`}>
                        <p className="text-sm font-bold">{analysis.ABA_5M.RSI_5M}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">RSI 90/10 (14)</p>
                      <div className={`inline-block px-3 py-1 rounded-lg border ${getRSI9010Color(analysis.ABA_5M.RSI_5M_90_10_VALOR)}`}>
                        <p className="text-sm font-bold">{analysis.ABA_5M.RSI_5M_90_10}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">RSI 90/10 (5)</p>
                      <div className={`inline-block px-3 py-1 rounded-lg border ${getRSI9010Color(analysis.ABA_5M.RSI_5M_90_10_P5_VALOR)}`}>
                        <p className="text-sm font-bold">{analysis.ABA_5M.RSI_5M_90_10_P5}</p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Bandas de Bollinger</p>
                    <div className="bg-gray-700/30 rounded-lg p-3 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Superior:</span>
                        <span className="text-red-400 font-semibold">${analysis.ABA_5M.BOLLINGER_5M.upper}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Média:</span>
                        <span className="text-blue-400 font-semibold">${analysis.ABA_5M.BOLLINGER_5M.middle}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Inferior:</span>
                        <span className="text-green-400 font-semibold">${analysis.ABA_5M.BOLLINGER_5M.lower}</span>
                      </div>
                      <div className="pt-2 border-t border-gray-600">
                        <p className="text-gray-300">{analysis.ABA_5M.BOLLINGER_5M.position}</p>
                        <p className="text-yellow-400 mt-1">{analysis.ABA_5M.BOLLINGER_5M.volatility}</p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Fractals</p>
                    <div className="bg-gray-700/30 rounded-lg p-3 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Fractals de Alta:</span>
                        <span className="text-green-400 font-semibold">{analysis.ABA_5M.FRACTALS_5M.total_high}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Fractals de Baixa:</span>
                        <span className="text-red-400 font-semibold">{analysis.ABA_5M.FRACTALS_5M.total_low}</span>
                      </div>
                      {analysis.ABA_5M.FRACTALS_5M.last_fractal_high && (
                        <div className="pt-1 border-t border-gray-600">
                          <p className="text-green-400">↑ Último Alta: ${analysis.ABA_5M.FRACTALS_5M.last_fractal_high.price.toFixed(2)}</p>
                        </div>
                      )}
                      {analysis.ABA_5M.FRACTALS_5M.last_fractal_low && (
                        <div>
                          <p className="text-red-400">↓ Último Baixa: ${analysis.ABA_5M.FRACTALS_5M.last_fractal_low.price.toFixed(2)}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Últimas 10 Velas</p>
                    <div className="flex gap-1">
                      {analysis.ABA_5M.HISTORICO_VELAS_5M.map((vela, idx) => (
                        <div
                          key={idx}
                          className={`w-6 h-8 rounded ${
                            vela.cor === 'verde' ? 'bg-green-500' : 'bg-red-500'
                          } transition-all hover:scale-110 cursor-pointer`}
                          title={`${vela.tipo.toUpperCase()}: ${vela.variacao > 0 ? '+' : ''}${vela.variacao}%`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-gray-700 space-y-2">
                    {/* Vela Atual */}
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Vela Atual (em andamento)</p>
                      <div className="flex items-center gap-2">
                        <span className={`text-base font-bold ${getDirectionColor(analysis.ABA_5M.DIRECAO_ATUAL_5M)}`}>
                          {analysis.ABA_5M.DIRECAO_ATUAL_5M}
                        </span>
                        <span className="text-sm text-gray-400">
                          ({analysis.ABA_5M.PROBABILIDADE_ATUAL_5M})
                        </span>
                      </div>
                    </div>
                    {/* Próxima Vela */}
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Próxima Vela (projeção)</p>
                      <div className="flex items-center gap-2">
                        <span className={`text-base font-bold ${getDirectionColor(analysis.ABA_5M.DIRECAO_PROXIMA_5M)}`}>
                          {analysis.ABA_5M.DIRECAO_PROXIMA_5M}
                        </span>
                        <span className="text-sm text-gray-400">
                          ({analysis.ABA_5M.PROBABILIDADE_PROXIMA_5M})
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Info Footer */}
            <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
              <p className="text-sm text-blue-300">
                ℹ️ <strong>Nota:</strong> Esta análise é baseada em indicadores técnicos e não constitui
                aconselhamento financeiro. Sempre faça sua própria pesquisa (DYOR) antes de tomar decisões de investimento.
              </p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!analysis && !loading && !error && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-xl font-semibold text-gray-300 mb-2">
              Pronto para Analisar
            </h3>
            <p className="text-gray-400">
              Selecione uma criptomoeda e clique em "Analisar" para começar
            </p>
          </div>
        )}
      </div>

      {/* Botão Flutuante para Atualizar */}
      {analysis && (
        <button
          onClick={analyzeSymbol}
          disabled={loading}
          className="fixed bottom-[3.25rem] right-8 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-bold p-4 rounded-full shadow-2xl transition-all duration-200 transform hover:scale-110 disabled:scale-100 z-50"
          title="Atualizar Análise"
        >
          {loading ? (
            <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          ) : (
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}

export default App;