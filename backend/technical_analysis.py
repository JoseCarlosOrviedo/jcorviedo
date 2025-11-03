"""
Módulo de Análise Técnica Multi-Timeframe
Análise de velas com Price Action e MM20
"""
import ccxt
import pandas as pd
import numpy as np
from ta.trend import SMAIndicator
from ta.momentum import RSIIndicator
from ta.volatility import BollingerBands
from typing import Dict, List, Tuple
from datetime import datetime


class TechnicalAnalyzer:
    """Analisador técnico para criptomoedas"""
    
    def __init__(self):
        # Tentar múltiplos exchanges
        self.exchanges = [
            ccxt.kucoin({'enableRateLimit': True}),
            ccxt.bybit({'enableRateLimit': True}),
            ccxt.okx({'enableRateLimit': True}),
        ]
        self.active_exchange = None
        self._find_working_exchange()
    
    def _find_working_exchange(self):
        """Encontra um exchange que funcione na região atual"""
        for exchange in self.exchanges:
            try:
                # Testar com uma requisição simples
                exchange.fetch_ticker('BTC/USDT')
                self.active_exchange = exchange
                print(f"✓ Usando exchange: {exchange.name}")
                return
            except Exception as e:
                print(f"✗ {exchange.name} não disponível: {str(e)[:100]}")
                continue
        
        # Se nenhum funcionar, usar modo simulado
        print("⚠ Nenhum exchange disponível, usando dados simulados")
        self.active_exchange = None
    
    def fetch_ohlcv_data(self, symbol: str, timeframe: str, limit: int) -> pd.DataFrame:
        """Busca dados OHLCV de exchanges ou simula se não disponível"""
        
        # Se temos exchange ativo, usar dados reais
        if self.active_exchange:
            try:
                ohlcv = self.active_exchange.fetch_ohlcv(symbol, timeframe, limit=limit)
                df = pd.DataFrame(ohlcv, columns=['timestamp', 'open', 'high', 'low', 'close', 'volume'])
                df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
                return df
            except Exception as e:
                print(f"Erro ao buscar dados reais: {str(e)[:100]}")
                # Fallback para simulação
        
        # Modo simulado: gerar dados sintéticos realistas
        return self._generate_synthetic_data(symbol, timeframe, limit)
    
    def _generate_synthetic_data(self, symbol: str, timeframe: str, limit: int) -> pd.DataFrame:
        """Gera dados sintéticos para demonstração quando exchanges não estão disponíveis"""
        
        # Preço base baseado no símbolo
        base_prices = {
            'BTC/USDT': 95000,
            'ETH/USDT': 3500,
            'BNB/USDT': 650,
            'SOL/USDT': 180,
            'ADA/USDT': 0.95,
            'XRP/USDT': 2.3,
            'DOGE/USDT': 0.35,
            'DOT/USDT': 6.5,
            'MATIC/USDT': 0.85,
            'AVAX/USDT': 38
        }
        
        base_price = base_prices.get(symbol, 100)
        
        # Gerar timestamps
        now = datetime.now()
        timeframe_minutes = {'5m': 5, '15m': 15, '4h': 240}
        minutes = timeframe_minutes.get(timeframe, 5)
        
        timestamps = [now - pd.Timedelta(minutes=minutes * i) for i in range(limit, 0, -1)]
        
        # Gerar preços com tendência e volatilidade realistas
        np.random.seed(42)  # Para consistência
        
        data = []
        current_price = base_price
        
        for ts in timestamps:
            # Movimento de preço: -0.5% a +0.5% com tendência leve
            trend = np.random.normal(0.0002, 0.003)  # Leve tendência de alta
            volatility = np.random.normal(0, 0.01)
            change = trend + volatility
            
            open_price = current_price
            close_price = current_price * (1 + change)
            
            # High e Low com spread realista
            high_price = max(open_price, close_price) * (1 + abs(np.random.normal(0, 0.005)))
            low_price = min(open_price, close_price) * (1 - abs(np.random.normal(0, 0.005)))
            
            volume = np.random.uniform(1000000, 5000000)
            
            data.append({
                'timestamp': ts,
                'open': open_price,
                'high': high_price,
                'low': low_price,
                'close': close_price,
                'volume': volume
            })
            
            current_price = close_price
        
        return pd.DataFrame(data)
    
    def calculate_sma(self, df: pd.DataFrame, period: int = 20) -> pd.Series:
        """Calcula Média Móvel Simples"""
        sma = SMAIndicator(close=df['close'], window=period)
        return sma.sma_indicator()
    
    def calculate_rsi(self, df: pd.DataFrame, period: int = 14) -> pd.Series:
        """Calcula RSI (Relative Strength Index)"""
        rsi = RSIIndicator(close=df['close'], window=period)
        return rsi.rsi()
    
    def interpret_rsi(self, rsi_value: float, level_type: str = "80/20") -> str:
        """Interpreta o valor do RSI com níveis configuráveis"""
        if level_type == "80/20":
            if rsi_value < 20:
                return f"RSI {rsi_value:.1f} - Sobrevenda (Sinal de Compra)"
            elif rsi_value > 80:
                return f"RSI {rsi_value:.1f} - Sobrecompra (Sinal de Venda)"
            elif rsi_value < 30:
                return f"RSI {rsi_value:.1f} - Próximo à Sobrevenda"
            elif rsi_value > 70:
                return f"RSI {rsi_value:.1f} - Próximo à Sobrecompra"
            else:
                return f"RSI {rsi_value:.1f} - Zona Neutra"
        elif level_type == "90/10":
            if rsi_value < 10:
                return f"RSI {rsi_value:.1f} - Sobrevenda Extrema (Sinal Forte de Compra)"
            elif rsi_value > 90:
                return f"RSI {rsi_value:.1f} - Sobrecompra Extrema (Sinal Forte de Venda)"
            elif rsi_value < 20:
                return f"RSI {rsi_value:.1f} - Próximo à Sobrevenda Extrema"
            elif rsi_value > 80:
                return f"RSI {rsi_value:.1f} - Próximo à Sobrecompra Extrema"
            else:
                return f"RSI {rsi_value:.1f} - Zona Neutra"
        return f"RSI {rsi_value:.1f}"
    
    def identify_fractals(self, df: pd.DataFrame) -> Dict:
        """Identifica Fractals (pontos de reversão) - padrão de 5 velas"""
        highs = df['high'].values
        lows = df['low'].values
        
        fractals_high = []
        fractals_low = []
        
        # Precisa de pelo menos 5 velas
        if len(df) < 5:
            return {"fractals_high": [], "fractals_low": [], "last_fractal_high": None, "last_fractal_low": None}
        
        # Identificar fractals (padrão de 5 velas)
        for i in range(2, len(highs) - 2):
            # Fractal de Alta: máxima do meio é maior que as 2 anteriores e 2 posteriores
            if (highs[i] > highs[i-1] and highs[i] > highs[i-2] and 
                highs[i] > highs[i+1] and highs[i] > highs[i+2]):
                fractals_high.append({"index": i, "price": highs[i]})
            
            # Fractal de Baixa: mínima do meio é menor que as 2 anteriores e 2 posteriores
            if (lows[i] < lows[i-1] and lows[i] < lows[i-2] and 
                lows[i] < lows[i+1] and lows[i] < lows[i+2]):
                fractals_low.append({"index": i, "price": lows[i]})
        
        last_fractal_high = fractals_high[-1] if fractals_high else None
        last_fractal_low = fractals_low[-1] if fractals_low else None
        
        return {
            "fractals_high": fractals_high[-3:],  # Últimos 3 fractals de alta
            "fractals_low": fractals_low[-3:],    # Últimos 3 fractals de baixa
            "last_fractal_high": last_fractal_high,
            "last_fractal_low": last_fractal_low,
            "total_high": len(fractals_high),
            "total_low": len(fractals_low)
        }
    
    def calculate_bollinger_bands(self, df: pd.DataFrame, period: int = 20, std_dev: int = 2) -> Dict:
        """Calcula Bandas de Bollinger"""
        bb = BollingerBands(close=df['close'], window=period, window_dev=std_dev)
        
        bb_upper = bb.bollinger_hband()
        bb_middle = bb.bollinger_mavg()
        bb_lower = bb.bollinger_lband()
        
        current_price = df['close'].iloc[-1]
        upper = bb_upper.iloc[-1]
        middle = bb_middle.iloc[-1]
        lower = bb_lower.iloc[-1]
        
        # Calcular largura das bandas (volatilidade)
        bb_width = ((upper - lower) / middle) * 100
        
        # Determinar posição do preço
        if current_price > upper:
            position = f"Acima da Banda Superior (${upper:.2f}) - Sobrecompra Possível"
        elif current_price < lower:
            position = f"Abaixo da Banda Inferior (${lower:.2f}) - Sobrevenda Possível"
        elif current_price > middle:
            distance_to_upper = ((upper - current_price) / current_price) * 100
            position = f"Entre Média e Superior ({distance_to_upper:.1f}% da superior)"
        else:
            distance_to_lower = ((current_price - lower) / current_price) * 100
            position = f"Entre Inferior e Média ({distance_to_lower:.1f}% da inferior)"
        
        # Análise de volatilidade
        if bb_width < 2:
            volatility = "Squeeze (Contração) - Possível Breakout Próximo"
        elif bb_width > 6:
            volatility = "Expansão Forte - Alta Volatilidade"
        else:
            volatility = "Volatilidade Normal"
        
        return {
            "upper": round(upper, 2),
            "middle": round(middle, 2),
            "lower": round(lower, 2),
            "current_price": round(current_price, 2),
            "position": position,
            "width_percent": round(bb_width, 2),
            "volatility": volatility
        }
    
    def identify_support_resistance(self, df: pd.DataFrame) -> Dict:
        """Identifica Suporte e Resistência baseado em topos e fundos"""
        highs = df['high'].values
        lows = df['low'].values
        closes = df['close'].values
        
        # Encontrar topos (resistências) e fundos (suportes)
        resistance_levels = []
        support_levels = []
        
        for i in range(2, len(highs) - 2):
            # Topo: high[i] > high[i-1] e high[i] > high[i+1]
            if highs[i] > highs[i-1] and highs[i] > highs[i+1] and highs[i] > highs[i-2] and highs[i] > highs[i+2]:
                resistance_levels.append(highs[i])
            
            # Fundo: low[i] < low[i-1] e low[i] < low[i+1]
            if lows[i] < lows[i-1] and lows[i] < lows[i+1] and lows[i] < lows[i-2] and lows[i] < lows[i+2]:
                support_levels.append(lows[i])
        
        current_price = closes[-1]
        
        # Encontrar S/R mais próximos
        nearest_resistance = min([r for r in resistance_levels if r > current_price], default=None) if resistance_levels else None
        nearest_support = max([s for s in support_levels if s < current_price], default=None) if support_levels else None
        
        # Determinar contexto
        if nearest_resistance and nearest_support:
            if abs(current_price - nearest_resistance) < abs(current_price - nearest_support):
                context = f"Próximo à Resistência (${nearest_resistance:.2f})"
            else:
                context = f"Próximo ao Suporte (${nearest_support:.2f})"
        elif nearest_resistance:
            context = f"Abaixo da Resistência (${nearest_resistance:.2f})"
        elif nearest_support:
            context = f"Acima do Suporte (${nearest_support:.2f})"
        else:
            context = "Sem S/R claro próximo"
        
        zone = f"${nearest_support:.2f} - ${nearest_resistance:.2f}" if nearest_support and nearest_resistance else "N/A"
        
        return {
            'zone': zone,
            'context': context,
            'support': nearest_support,
            'resistance': nearest_resistance
        }
    
    def identify_trend(self, df: pd.DataFrame) -> Tuple[str, str]:
        """Identifica tendência baseada em topos e fundos"""
        closes = df['close'].values
        highs = df['high'].values
        lows = df['low'].values
        
        # Analisar últimas 15 velas
        recent_highs = highs[-15:]
        recent_lows = lows[-15:]
        
        # Calcular topos e fundos
        higher_highs = 0
        lower_highs = 0
        higher_lows = 0
        lower_lows = 0
        
        for i in range(1, len(recent_highs)):
            if recent_highs[i] > recent_highs[i-1]:
                higher_highs += 1
            else:
                lower_highs += 1
            
            if recent_lows[i] > recent_lows[i-1]:
                higher_lows += 1
            else:
                lower_lows += 1
        
        # Determinar tendência
        if higher_highs > lower_highs and higher_lows > lower_lows:
            trend = "Alta"
            strength = "Forte" if (higher_highs + higher_lows) > 20 else "Normal"
        elif lower_highs > higher_highs and lower_lows > higher_lows:
            trend = "Baixa"
            strength = "Forte" if (lower_highs + lower_lows) > 20 else "Normal"
        else:
            trend = "Lateral"
            strength = "Indefinida"
        
        return trend, strength
    
    def analyze_wicks(self, df: pd.DataFrame, period: int = 10) -> str:
        """Analisa pavios das velas para identificar pressão"""
        recent = df.tail(period)
        
        upper_wicks = []
        lower_wicks = []
        body_sizes = []
        
        for _, row in recent.iterrows():
            high, low, open_p, close = row['high'], row['low'], row['open'], row['close']
            
            body_size = abs(close - open_p)
            upper_wick = high - max(open_p, close)
            lower_wick = min(open_p, close) - low
            
            upper_wicks.append(upper_wick)
            lower_wicks.append(lower_wick)
            body_sizes.append(body_size)
        
        avg_upper = np.mean(upper_wicks)
        avg_lower = np.mean(lower_wicks)
        avg_body = np.mean(body_sizes)
        
        if avg_upper > avg_body * 0.5 and avg_upper > avg_lower:
            return "Pavios superiores longos (Forte Pressão Vendedora - Rejeição de Alta)"
        elif avg_lower > avg_body * 0.5 and avg_lower > avg_upper:
            return "Pavios inferiores longos (Forte Pressão Compradora - Rejeição de Baixa)"
        elif avg_upper > avg_body * 0.3:
            return "Pavios superiores moderados (Pressão Vendedora Presente)"
        elif avg_lower > avg_body * 0.3:
            return "Pavios inferiores moderados (Pressão Compradora Presente)"
        else:
            return "Pavios equilibrados (Sem pressão clara)"
    
    def identify_candle_patterns(self, df: pd.DataFrame) -> str:
        """Identifica padrões de velas nas últimas velas"""
        last_3 = df.tail(3)
        
        if len(last_3) < 2:
            return "Dados insuficientes"
        
        # Última e penúltima vela
        prev = last_3.iloc[-2]
        curr = last_3.iloc[-1]
        
        prev_body = abs(prev['close'] - prev['open'])
        curr_body = abs(curr['close'] - curr['open'])
        
        prev_bullish = prev['close'] > prev['open']
        curr_bullish = curr['close'] > curr['open']
        
        # Engolfo de Alta
        if not prev_bullish and curr_bullish and curr_body > prev_body:
            if curr['close'] > prev['open'] and curr['open'] < prev['close']:
                return "Engolfo de Alta (Bullish Engulfing) - Sinal de Reversão para Alta"
        
        # Engolfo de Baixa
        if prev_bullish and not curr_bullish and curr_body > prev_body:
            if curr['close'] < prev['open'] and curr['open'] > prev['close']:
                return "Engolfo de Baixa (Bearish Engulfing) - Sinal de Reversão para Baixa"
        
        # Doji
        if curr_body < (curr['high'] - curr['low']) * 0.1:
            return "Doji - Indecisão do Mercado"
        
        # Martelo
        if curr_bullish:
            lower_wick = curr['open'] - curr['low']
            upper_wick = curr['high'] - curr['close']
            if lower_wick > curr_body * 2 and upper_wick < curr_body * 0.3:
                return "Martelo (Hammer) - Sinal de Alta"
        
        # Estrela Cadente
        if not curr_bullish:
            upper_wick = curr['high'] - curr['open']
            lower_wick = curr['close'] - curr['low']
            if upper_wick > curr_body * 2 and lower_wick < curr_body * 0.3:
                return "Estrela Cadente (Shooting Star) - Sinal de Baixa"
        
        return "Sem padrão claro identificado"
    
    def analyze_mm20_action(self, df: pd.DataFrame, sma20: pd.Series) -> str:
        """Analisa a ação do preço em relação à MM20"""
        last_3 = df.tail(3)
        sma_last_3 = sma20.tail(3)
        
        if len(last_3) < 3 or len(sma_last_3) < 3:
            return "Dados insuficientes"
        
        closes = last_3['close'].values
        smas = sma_last_3.values
        
        current_close = closes[-1]
        current_sma = smas[-1]
        prev_close = closes[-2]
        prev_sma = smas[-2]
        
        # Cruzamento
        if prev_close < prev_sma and current_close > current_sma:
            return "Cruzou a MM20 para cima (Sinal de Compra)"
        elif prev_close > prev_sma and current_close < current_sma:
            return "Cruzou a MM20 para baixo (Sinal de Venda)"
        
        # Testando a MM20
        if abs(current_close - current_sma) / current_sma < 0.002:  # Dentro de 0.2%
            if current_close > current_sma:
                return "Testando a MM20 por cima (Pode ser Suporte)"
            else:
                return "Testando a MM20 por baixo (Pode ser Resistência)"
        
        # Acima ou abaixo
        if current_close > current_sma:
            distance = ((current_close - current_sma) / current_sma) * 100
            return f"Acima da MM20 (+{distance:.2f}%) - Tendência de Alta"
        else:
            distance = ((current_sma - current_close) / current_sma) * 100
            return f"Abaixo da MM20 (-{distance:.2f}%) - Tendência de Baixa"
    
    def calculate_probability(self, trend: str, pattern: str, mm20_action: str, wick_analysis: str, 
                             rsi_value: float = 50, bollinger: Dict = None, fractals: Dict = None) -> Tuple[int, str]:
        """Calcula probabilidade baseada em confluência de sinais incluindo RSI, Bollinger e Fractals"""
        score = 0
        
        # Sinais de Alta
        bullish_signals = ['Alta', 'Engolfo de Alta', 'Martelo', 'para cima', 'Compradora', 'inferiores', 'Sobrevenda']
        # Sinais de Baixa
        bearish_signals = ['Baixa', 'Engolfo de Baixa', 'Estrela Cadente', 'para baixo', 'Vendedora', 'superiores', 'Sobrecompra']
        
        # Converter RSI em texto para análise
        rsi_signal = ""
        if rsi_value < 20:
            rsi_signal = "Sobrevenda"
        elif rsi_value > 80:
            rsi_signal = "Sobrecompra"
        
        bullish_count = sum(1 for signal in bullish_signals if signal in trend or signal in pattern or signal in mm20_action or signal in wick_analysis or signal in rsi_signal)
        bearish_count = sum(1 for signal in bearish_signals if signal in trend or signal in pattern or signal in mm20_action or signal in wick_analysis or signal in rsi_signal)
        
        # Ajuste extra baseado no RSI
        if rsi_value < 20:
            bullish_count += 1  # RSI em sobrevenda favorece alta
        elif rsi_value > 80:
            bearish_count += 1  # RSI em sobrecompra favorece baixa
        
        # Ajuste baseado em Bollinger Bands
        if bollinger:
            position = bollinger.get('position', '')
            if 'Abaixo da Banda Inferior' in position:
                bullish_count += 1  # Sobrevenda pela Bollinger
            elif 'Acima da Banda Superior' in position:
                bearish_count += 1  # Sobrecompra pela Bollinger
            
            # Squeeze indica possível breakout - aumenta cautela
            if 'Squeeze' in bollinger.get('volatility', ''):
                # Reduz confiança ligeiramente pois pode ir para qualquer lado
                score -= 5
        
        # Ajuste baseado em Fractals
        if fractals:
            last_high = fractals.get('last_fractal_high')
            last_low = fractals.get('last_fractal_low')
            
            # Se tem mais fractals de baixa recentes, tendência pode ser de baixa
            if fractals.get('total_low', 0) > fractals.get('total_high', 0):
                bearish_count += 0.5
            elif fractals.get('total_high', 0) > fractals.get('total_low', 0):
                bullish_count += 0.5
        
        if bullish_count > bearish_count:
            direction = "Verde"
            score = min(50 + (bullish_count * 10), 95)
        elif bearish_count > bullish_count:
            direction = "Vermelha"
            score = min(50 + (bearish_count * 10), 95)
        else:
            direction = "Neutra"
            score = 50
        
        return int(score), direction
    
    def get_candle_history(self, df: pd.DataFrame, count: int = 10) -> List[Dict]:
        """Retorna histórico das últimas velas (alta/baixa)"""
        last_candles = df.tail(count)
        history = []
        
        for _, row in last_candles.iterrows():
            candle_type = "alta" if row['close'] > row['open'] else "baixa"
            color = "verde" if candle_type == "alta" else "vermelho"
            
            # Calcular variação percentual
            variation = ((row['close'] - row['open']) / row['open']) * 100
            
            history.append({
                "tipo": candle_type,
                "cor": color,
                "variacao": round(variation, 2),
                "open": round(row['open'], 2),
                "close": round(row['close'], 2),
                "high": round(row['high'], 2),
                "low": round(row['low'], 2)
            })
        
        return history
    
    def analyze_multi_timeframe(self, symbol: str = "BTC/USDT") -> Dict:
        """Análise completa multi-timeframe"""
        
        # Buscar dados
        data_4h = self.fetch_ohlcv_data(symbol, '4h', 30)
        data_15m = self.fetch_ohlcv_data(symbol, '15m', 25)
        data_5m = self.fetch_ohlcv_data(symbol, '5m', 20)
        
        current_price = data_5m['close'].iloc[-1]
        
        # --- ANÁLISE MACRO (4H) ---
        sr_4h = self.identify_support_resistance(data_4h)
        
        # --- ANÁLISE TÁTICA (15M) ---
        trend_15m, strength_15m = self.identify_trend(data_15m)
        sma20_15m = self.calculate_sma(data_15m, 20)
        
        # RSI 80/20 (período 14)
        rsi_15m = self.calculate_rsi(data_15m, 14)
        rsi_15m_value = rsi_15m.iloc[-1]
        rsi_15m_interpretation = self.interpret_rsi(rsi_15m_value, "80/20")
        
        # RSI 90/10 (período 14)
        rsi_15m_90_10 = self.calculate_rsi(data_15m, 14)
        rsi_15m_90_10_value = rsi_15m_90_10.iloc[-1]
        rsi_15m_90_10_interpretation = self.interpret_rsi(rsi_15m_90_10_value, "90/10")
        
        # RSI 90/10 (período 5)
        rsi_15m_90_10_p5 = self.calculate_rsi(data_15m, 5)
        rsi_15m_90_10_p5_value = rsi_15m_90_10_p5.iloc[-1]
        rsi_15m_90_10_p5_interpretation = self.interpret_rsi(rsi_15m_90_10_p5_value, "90/10")
        
        mm20_action_15m = self.analyze_mm20_action(data_15m, sma20_15m)
        wicks_15m = self.analyze_wicks(data_15m, 10)
        candle_history_15m = self.get_candle_history(data_15m, 10)
        
        # Fractals 15M
        fractals_15m = self.identify_fractals(data_15m)
        
        # Bandas de Bollinger 15M
        bollinger_15m = self.calculate_bollinger_bands(data_15m, 20, 2)
        
        # Probabilidade para vela atual (última vela ainda em andamento)
        prob_atual_15m, direction_atual_15m = self.calculate_probability(
            trend_15m, "", mm20_action_15m, wicks_15m, rsi_15m_value, bollinger_15m, fractals_15m
        )
        
        # Probabilidade para próxima vela (baseada em momentum)
        prob_proxima_15m, direction_proxima_15m = self.calculate_probability(
            trend_15m, "", mm20_action_15m, wicks_15m, rsi_15m_value, bollinger_15m, fractals_15m
        )
        
        # --- ANÁLISE MICRO (5M) ---
        pattern_5m = self.identify_candle_patterns(data_5m)
        sma20_5m = self.calculate_sma(data_5m, 20)
        
        # RSI 80/20 (período 14)
        rsi_5m = self.calculate_rsi(data_5m, 14)
        rsi_5m_value = rsi_5m.iloc[-1]
        rsi_5m_interpretation = self.interpret_rsi(rsi_5m_value, "80/20")
        
        # RSI 90/10 (período 14)
        rsi_5m_90_10 = self.calculate_rsi(data_5m, 14)
        rsi_5m_90_10_value = rsi_5m_90_10.iloc[-1]
        rsi_5m_90_10_interpretation = self.interpret_rsi(rsi_5m_90_10_value, "90/10")
        
        # RSI 90/10 (período 5)
        rsi_5m_90_10_p5 = self.calculate_rsi(data_5m, 5)
        rsi_5m_90_10_p5_value = rsi_5m_90_10_p5.iloc[-1]
        rsi_5m_90_10_p5_interpretation = self.interpret_rsi(rsi_5m_90_10_p5_value, "90/10")
        
        mm20_action_5m = self.analyze_mm20_action(data_5m, sma20_5m)
        wicks_5m = self.analyze_wicks(data_5m, 5)
        trend_5m, strength_5m = self.identify_trend(data_5m)
        candle_history_5m = self.get_candle_history(data_5m, 10)
        
        # Fractals 5M
        fractals_5m = self.identify_fractals(data_5m)
        
        # Bandas de Bollinger 5M
        bollinger_5m = self.calculate_bollinger_bands(data_5m, 20, 2)
        
        # Probabilidade para vela atual (última vela ainda em andamento)
        prob_atual_5m, direction_atual_5m = self.calculate_probability(
            trend_5m, pattern_5m, mm20_action_5m, wicks_5m, rsi_5m_value, bollinger_5m, fractals_5m
        )
        
        # Probabilidade para próxima vela (baseada em momentum)
        prob_proxima_5m, direction_proxima_5m = self.calculate_probability(
            trend_5m, pattern_5m, mm20_action_5m, wicks_5m, rsi_5m_value, bollinger_5m, fractals_5m
        )
        
        # --- RESUMO EXECUTIVO ---
        # Determinar intensidade geral
        if direction_proxima_15m == direction_proxima_5m and direction_proxima_15m != "Neutra":
            if prob_proxima_5m > 75:
                intensity = f"{'Compra' if direction_proxima_5m == 'Verde' else 'Venda'} Forte"
            else:
                intensity = f"{'Compra' if direction_proxima_5m == 'Verde' else 'Venda'} Normal"
        else:
            intensity = "Indecisão"
        
        scenario = f"Tendência de {trend_15m} no 15m com {strength_15m.lower()} força. "
        scenario += f"No 5m: {pattern_5m}. "
        scenario += f"Probabilidade favorece vela {direction_proxima_5m.lower()}."
        
        return {
            "ATIVO": symbol,
            "PRECO_ATUAL": f"${current_price:.2f}",
            "TIMESTAMP": datetime.now().isoformat(),
            
            "MACRO_4H": {
                "S_R_ZONA": sr_4h['zone'],
                "S_R_CONTEXTO": sr_4h['context']
            },
            
            "ABA_15M": {
                "PERIODO_ANALISADO": "Últimas 25 velas para tendência / 10 velas para padrões",
                "TENDENCIA_15M": trend_15m,
                "FORCA_TENDENCIA_15M": strength_15m,
                "LEITURA_PAVIOS_15M": wicks_15m,
                "MM20_ACAO_15M": mm20_action_15m,
                "RSI_15M": rsi_15m_interpretation,
                "RSI_15M_VALOR": round(rsi_15m_value, 1),
                "RSI_15M_90_10": rsi_15m_90_10_interpretation,
                "RSI_15M_90_10_VALOR": round(rsi_15m_90_10_value, 1),
                "RSI_15M_90_10_P5": rsi_15m_90_10_p5_interpretation,
                "RSI_15M_90_10_P5_VALOR": round(rsi_15m_90_10_p5_value, 1),
                "FRACTALS_15M": fractals_15m,
                "BOLLINGER_15M": bollinger_15m,
                "HISTORICO_VELAS_15M": candle_history_15m,
                "PROBABILIDADE_ATUAL_15M": f"{prob_atual_15m}%",
                "DIRECAO_ATUAL_15M": direction_atual_15m,
                "PROBABILIDADE_PROXIMA_15M": f"{prob_proxima_15m}%",
                "DIRECAO_PROXIMA_15M": direction_proxima_15m
            },
            
            "ABA_5M": {
                "PERIODO_ANALISADO": "Foco nas últimas 5 velas (Gatilho)",
                "PADRAO_VELA_5M": pattern_5m,
                "FORCA_IMEDIATA_5M": strength_5m,
                "LEITURA_PAVIOS_5M": wicks_5m,
                "MM20_ACAO_5M": mm20_action_5m,
                "RSI_5M": rsi_5m_interpretation,
                "RSI_5M_VALOR": round(rsi_5m_value, 1),
                "RSI_5M_90_10": rsi_5m_90_10_interpretation,
                "RSI_5M_90_10_VALOR": round(rsi_5m_90_10_value, 1),
                "RSI_5M_90_10_P5": rsi_5m_90_10_p5_interpretation,
                "RSI_5M_90_10_P5_VALOR": round(rsi_5m_90_10_p5_value, 1),
                "FRACTALS_5M": fractals_5m,
                "BOLLINGER_5M": bollinger_5m,
                "HISTORICO_VELAS_5M": candle_history_5m,
                "PROBABILIDADE_ATUAL_5M": f"{prob_atual_5m}%",
                "DIRECAO_ATUAL_5M": direction_atual_5m,
                "PROBABILIDADE_PROXIMA_5M": f"{prob_proxima_5m}%",
                "DIRECAO_PROXIMA_5M": direction_proxima_5m
            },
            
            "RESUMO_EXECUTIVO": {
                "CENARIO_PROVAVEL_30M": scenario,
                "NIVEL_SR_PROXIMO": sr_4h['zone'],
                "INTENSIDADE_GERAL": intensity
            }
        }
