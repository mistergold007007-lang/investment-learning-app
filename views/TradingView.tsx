import React, { useState, useMemo, useEffect } from 'react';
import { TrendingUp, TrendingDown, Briefcase, Search, Lock, Info, ArrowUpRight, ArrowDownRight, CreditCard, Building2, Wallet, AlertTriangle, Shield, Activity, PieChart } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { VENUES, INITIAL_CASH } from '../constants';
import { Instrument, UserProgress, Portfolio, Venue, OrderType, Order } from '../types';

interface TradingViewProps {
  progress: UserProgress;
  portfolio: Portfolio;
  orders: Order[]; 
  instruments: Instrument[]; // Now receives live data from App
  onExecuteOrder: (instrument: Instrument, quantity: number, venue: Venue, orderType: OrderType, side: 'buy' | 'sell') => void;
}

type ChartRange = '1D' | '1W' | '1M' | '3M' | '1Y' | '5Y';

const generateIntradayData = (prevClose: number, currentPrice: number) => {
    // Generate data from 09:00 to 17:30 (approx 34 points for 15 min intervals)
    const points = 34;
    const data = [];
    let price = prevClose;
    
    // Linear interpolation target step
    const targetChange = currentPrice - prevClose;
    const step = targetChange / points;
    
    // Volatility for intraday
    const intradayVol = prevClose * 0.002; 

    for (let i = 0; i < points; i++) {
        // Random walk towards target
        const noise = (Math.random() - 0.5) * intradayVol;
        price += step + noise;
        
        // Ensure we don't drift too wildly
        if (i === points - 1) price = currentPrice;

        const hour = 9 + Math.floor(i / 4);
        const min = (i % 4) * 15;
        const timeLabel = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
        
        data.push({ label: timeLabel, value: price });
    }
    return data;
};

const TradingView: React.FC<TradingViewProps> = ({ progress, portfolio, orders, instruments, onExecuteOrder }) => {
  // If trading isn't unlocked yet
  if (!progress.unlockedFeatures.includes('TRADING_ACCESS')) {
      return (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-in fade-in">
              <div className="bg-gray-100 p-6 rounded-full mb-6">
                  <Lock size={48} className="text-gray-400" />
              </div>
              <h2 className="text-2xl font-black text-gray-800 mb-2">Depot Locked</h2>
              <p className="text-gray-500 mb-6">Complete Chapter 1 to open your brokerage account.</p>
          </div>
      );
  }

  const [selectedInstrument, setSelectedInstrument] = useState<Instrument | null>(null);
  const [activeTab, setActiveTab] = useState<'PORTFOLIO' | 'MARKET'>('PORTFOLIO');
  
  // Chart State
  const [chartRange, setChartRange] = useState<ChartRange>('1M');

  // Trade Modal State
  const [tradeSide, setTradeSide] = useState<'buy' | 'sell' | null>(null);
  const [orderType, setOrderType] = useState<OrderType>('market');
  const [selectedVenueId, setSelectedVenueId] = useState<string>(''); // Default will be set on open
  const [quantityStr, setQuantityStr] = useState<string>('1');

  // Sync selected instrument with live updates
  useEffect(() => {
    if (selectedInstrument) {
        const liveInstrument = instruments.find(i => i.instrumentId === selectedInstrument.instrumentId);
        if (liveInstrument) {
            setSelectedInstrument(liveInstrument);
        }
    }
  }, [instruments]);

  // Helpers
  const quantity = parseInt(quantityStr) || 0;
  
  // Get available venues based on unlocks
  const availableVenues = VENUES.filter(v => 
      !v.requiredFeature || progress.unlockedFeatures.includes(v.requiredFeature)
  );
  
  // If no venues unlocked yet (shouldn't happen if Trading Access is granted properly), fallback
  const currentVenue = availableVenues.find(v => v.venueId === selectedVenueId) || availableVenues[0] || VENUES[0];

  const price = selectedInstrument?.basePrice0801 || 0;
  const orderVolume = quantity * price;
  
  // Fee Calc
  const fee = currentVenue.feeModel.baseFee + (orderVolume * currentVenue.feeModel.percentageFee);
  const totalCost = orderVolume + fee;
  const totalProceeds = orderVolume - fee;

  // Chart Data Calculation
  const chartData = useMemo(() => {
      if (!selectedInstrument) return [];
      
      if (chartRange === '1D') {
           const hist = selectedInstrument.history;
           // Use yesterday's close as start point. If history < 2 days, use current.
           const prevClose = hist.length > 1 ? hist[hist.length - 2].value : selectedInstrument.basePrice0801;
           return generateIntradayData(prevClose, selectedInstrument.basePrice0801);
      }

      // Slice logic for history
      const total = selectedInstrument.history.length;
      let sliceDays = 30;
      
      switch (chartRange) {
          case '1W': sliceDays = 7; break;
          case '1M': sliceDays = 30; break;
          case '3M': sliceDays = 90; break;
          case '1Y': sliceDays = 365; break;
          case '5Y': sliceDays = total; break;
          default: sliceDays = 30;
      }
      
      const slice = selectedInstrument.history.slice(Math.max(0, total - sliceDays));
      return slice.map(h => ({ label: h.time, value: h.value }));
  }, [selectedInstrument, chartRange]);

  const isPositiveTrend = chartData.length > 0 && chartData[chartData.length - 1].value >= chartData[0].value;
  const chartColor = isPositiveTrend ? '#16a34a' : '#dc2626'; // green-600 vs red-600

  const handleInstrumentSelect = (inst: Instrument) => {
      setSelectedInstrument(inst);
      setTradeSide(null);
      setSelectedVenueId(availableVenues[0]?.venueId || '');
      setChartRange('1M'); // Reset chart to default
  };

  const handleTrade = () => {
      if (selectedInstrument && tradeSide) {
          onExecuteOrder(selectedInstrument, quantity, currentVenue, orderType, tradeSide);
          setTradeSide(null);
          setQuantityStr('1');
      }
  };

  const getPortfolioValue = () => {
      return portfolio.positions.reduce((acc, pos) => {
          const inst = instruments.find(i => i.instrumentId === pos.instrumentId);
          return acc + (pos.quantity * (inst?.basePrice0801 || 0));
      }, 0);
  };
  
  const portfolioValue = getPortfolioValue();
  const totalBalance = portfolio.cashBalance + portfolioValue;

  // --- ANALYSIS ENGINE ---
  const analysis = useMemo(() => {
      // 1. Performance
      const startCapital = INITIAL_CASH;
      const totalGain = totalBalance - startCapital;
      const percentGain = (totalGain / startCapital) * 100;

      // 2. Risk Metrics
      let riskLevel: 'Low' | 'Moderate' | 'High' = 'Low';
      const insights: { icon: any, text: string, color: string }[] = [];

      // Concentration Check
      const maxPosition = Math.max(0, ...portfolio.positions.map(p => {
          const inst = instruments.find(i => i.instrumentId === p.instrumentId);
          const val = p.quantity * (inst?.basePrice0801 || 0);
          return val;
      }));
      const concentrationRatio = totalBalance > 0 ? maxPosition / totalBalance : 0;
      const cashRatio = portfolio.cashBalance / totalBalance;

      // Determine Risk Level
      if (concentrationRatio > 0.4 || (portfolio.positions.length < 2 && cashRatio < 0.5 && portfolio.positions.length > 0)) {
          riskLevel = 'High';
          insights.push({ icon: AlertTriangle, text: "High concentration in a single asset increases risk.", color: "text-red-500" });
      } else if (concentrationRatio > 0.2 || portfolio.positions.length < 4) {
          riskLevel = 'Moderate';
          if (portfolio.positions.length < 4 && portfolio.positions.length > 0) {
             insights.push({ icon: PieChart, text: "Diversifying into more assets can stabilize returns.", color: "text-yellow-600" });
          }
      } else {
          riskLevel = 'Low';
          insights.push({ icon: Shield, text: "Good diversification helps protect your capital.", color: "text-green-600" });
      }

      // Cash Drag Check
      if (cashRatio > 0.75 && totalBalance > 9000) {
          insights.push({ icon: Wallet, text: "High cash balance. Inflation may reduce your purchasing power.", color: "text-gray-500" });
      }

      // 3. Behavioral
      const tradeCount = orders.length;
      let activityLabel = "Observer";
      if (tradeCount > 15) activityLabel = "Active Trader";
      else if (tradeCount > 3) activityLabel = "Investor";
      
      if (tradeCount > 20) {
          insights.push({ icon: Activity, text: "Frequent trading can increase costs and taxes.", color: "text-orange-500" });
      } else if (tradeCount > 0 && tradeCount < 5 && percentGain > 0) {
          insights.push({ icon: TrendingUp, text: "Buy & Hold strategy is working well for you.", color: "text-green-600" });
      }

      // Market Context Insight (Simulated)
      if (percentGain < -5) {
          insights.push({ icon: TrendingDown, text: "Markets fluctuate. Panic selling locks in losses.", color: "text-indigo-500" });
      }

      return {
          totalGain,
          percentGain,
          riskLevel,
          activityLabel,
          insights: insights.slice(0, 3) // Limit to top 3 insights
      };

  }, [portfolio, totalBalance, orders, instruments]);

  // --- Render Components ---

  const InstrumentCard = ({ inst, position }: { inst: Instrument, position?: any }) => (
      <div 
        onClick={() => handleInstrumentSelect(inst)}
        className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex justify-between items-center active:scale-[0.99] transition-transform cursor-pointer"
      >
        <div className="flex items-center gap-3">
             <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-xs ${inst.type === 'etf' ? 'bg-indigo-600' : 'bg-gray-900'}`}>
                {inst.ticker.substring(0,2)}
             </div>
             <div>
                <h3 className="font-bold text-gray-900 leading-tight">{inst.name}</h3>
                <div className="flex gap-2 text-xs text-gray-500 mt-0.5">
                    <span className="font-mono">{inst.isin}</span>
                    {position && <span className="text-indigo-600 font-bold">• {position.quantity} pcs</span>}
                </div>
             </div>
        </div>
        <div className="text-right">
             <p className="font-bold text-gray-900">€{inst.basePrice0801.toFixed(2)}</p>
             <p className={`text-xs font-bold ${inst.changePercent >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {inst.changePercent > 0 ? '+' : ''}{inst.changePercent}%
             </p>
        </div>
      </div>
  );

  return (
    <div className="bg-gray-50 min-h-full pb-32">
      
      {/* --- Bank Header --- */}
      <div className="bg-white px-6 py-8 border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="flex justify-between items-start max-w-5xl mx-auto">
            <div>
                <p className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Total Balance</p>
                <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-gray-900 tracking-tight">
                        €{totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                </div>
                <div className="flex items-center gap-4 mt-2">
                   <div className="text-xs font-bold text-gray-500">
                       Cash: <span className="text-gray-900">€{portfolio.cashBalance.toFixed(2)}</span>
                   </div>
                   <div className="text-xs font-bold text-gray-500">
                       Depot: <span className="text-gray-900">€{portfolioValue.toFixed(2)}</span>
                   </div>
                </div>
            </div>
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                <Wallet className="text-gray-600" size={24} />
            </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto">
        {/* --- Tabs --- */}
        <div className="px-4 py-6">
            <div className="flex p-1 bg-gray-200/50 rounded-xl max-w-md">
                <button 
                    onClick={() => setActiveTab('PORTFOLIO')}
                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === 'PORTFOLIO' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}
                >
                    Depot
                </button>
                <button 
                    onClick={() => setActiveTab('MARKET')}
                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === 'MARKET' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}
                >
                    Market
                </button>
            </div>
        </div>

        {/* --- Content --- */}
        <div className="px-4 space-y-3">
             
             {/* Analysis Card (Only in Portfolio) */}
             {activeTab === 'PORTFOLIO' && portfolio.positions.length > 0 && (
                 <div className="bg-white rounded-2xl border border-indigo-100 shadow-sm p-5 mb-6 animate-in fade-in slide-in-from-bottom-2">
                     <div className="flex justify-between items-center mb-4">
                         <div className="flex items-center gap-2">
                             <div className="bg-indigo-50 p-1.5 rounded-lg text-indigo-600"><Activity size={16} /></div>
                             <h3 className="font-bold text-gray-900">Portfolio Insights</h3>
                         </div>
                         <div className={`text-sm font-black ${analysis.percentGain >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                             {analysis.percentGain >= 0 ? '+' : ''}{analysis.percentGain.toFixed(2)}%
                         </div>
                     </div>
                     
                     <div className="flex gap-2 mb-4">
                         <div className={`px-2 py-1 rounded-md text-xs font-bold border ${analysis.riskLevel === 'High' ? 'bg-red-50 border-red-100 text-red-700' : analysis.riskLevel === 'Moderate' ? 'bg-yellow-50 border-yellow-100 text-yellow-700' : 'bg-green-50 border-green-100 text-green-700'}`}>
                             {analysis.riskLevel} Risk
                         </div>
                         <div className="px-2 py-1 rounded-md text-xs font-bold border bg-gray-50 border-gray-100 text-gray-600">
                             {analysis.activityLabel}
                         </div>
                     </div>

                     <div className="space-y-2">
                         {analysis.insights.map((insight, idx) => (
                             <div key={idx} className="flex items-start gap-2.5 text-xs font-medium text-gray-600">
                                 <insight.icon className={`shrink-0 mt-0.5 ${insight.color}`} size={14} />
                                 <span>{insight.text}</span>
                             </div>
                         ))}
                     </div>
                 </div>
             )}

             {activeTab === 'PORTFOLIO' && portfolio.positions.length === 0 && (
                 <div className="text-center py-12 text-gray-400">
                     <Briefcase className="mx-auto mb-2 opacity-50" size={48} />
                     <p className="text-sm font-medium">No open positions.</p>
                     <button onClick={() => setActiveTab('MARKET')} className="text-indigo-600 text-sm font-bold mt-2">Start Investing</button>
                 </div>
             )}

             {activeTab === 'PORTFOLIO' && portfolio.positions.map(pos => {
                 const inst = instruments.find(i => i.instrumentId === pos.instrumentId);
                 if (!inst) return null;
                 return <InstrumentCard key={inst.instrumentId} inst={inst} position={pos} />;
             })}

             {activeTab === 'MARKET' && instruments.map(inst => {
                 const pos = portfolio.positions.find(p => p.instrumentId === inst.instrumentId);
                 return <InstrumentCard key={inst.instrumentId} inst={inst} position={pos} />;
             })}
        </div>
      </div>

      {/* --- Order Mask (Modal) --- */}
      {selectedInstrument && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end sm:justify-center bg-black/40 backdrop-blur-sm animate-in fade-in p-0 sm:p-8">
              <div className="bg-white w-full max-w-xl mx-auto rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-300 flex flex-col max-h-[95vh]">
                  
                  {/* Header */}
                  <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
                       <h3 className="text-sm font-bold text-gray-400 uppercase">Order Instrument</h3>
                       <button onClick={() => setSelectedInstrument(null)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200"><Search className="rotate-45" size={16} /></button>
                  </div>

                  <div className="p-6 overflow-y-auto custom-scrollbar">
                       <div className="flex justify-between items-start mb-6">
                           <div>
                                <h2 className="text-2xl font-black text-gray-900">{selectedInstrument.name}</h2>
                                <p className="text-sm text-gray-500 font-medium">{selectedInstrument.isin}</p>
                           </div>
                           <div className="text-right">
                                <div className="text-2xl font-black text-gray-900">€{selectedInstrument.basePrice0801.toFixed(2)}</div>
                                <div className={`text-sm font-bold ${isPositiveTrend ? 'text-green-600' : 'text-red-500'}`}>
                                    {((chartData[chartData.length - 1].value - chartData[0].value) / chartData[0].value * 100).toFixed(2)}%
                                </div>
                           </div>
                       </div>

                       {/* Interactive Chart */}
                       <div className="mb-8">
                           <div className="h-48 w-full mb-4">
                               <ResponsiveContainer width="100%" height="100%">
                                   <AreaChart data={chartData}>
                                       <defs>
                                           <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                               <stop offset="5%" stopColor={chartColor} stopOpacity={0.2}/>
                                               <stop offset="95%" stopColor={chartColor} stopOpacity={0}/>
                                           </linearGradient>
                                       </defs>
                                       <XAxis dataKey="label" hide />
                                       <YAxis hide domain={['auto', 'auto']} />
                                       <Tooltip 
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                            formatter={(value: number) => [`€${value.toFixed(2)}`, 'Price']}
                                       />
                                       <Area 
                                            type="monotone" 
                                            dataKey="value" 
                                            stroke={chartColor} 
                                            fillOpacity={1} 
                                            fill="url(#chartGradient)" 
                                            strokeWidth={2} 
                                       />
                                   </AreaChart>
                               </ResponsiveContainer>
                           </div>

                           {/* Range Selectors */}
                           <div className="flex justify-between bg-gray-50 p-1 rounded-lg">
                               {(['1D', '1W', '1M', '3M', '1Y', '5Y'] as ChartRange[]).map(r => (
                                   <button 
                                        key={r}
                                        onClick={() => setChartRange(r)}
                                        className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${chartRange === r ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
                                   >
                                       {r}
                                   </button>
                               ))}
                           </div>
                       </div>
                       
                       {!tradeSide ? (
                           <div className="flex gap-3 mt-4">
                               <button onClick={() => setTradeSide('sell')} className="flex-1 py-4 bg-gray-100 text-gray-900 font-bold rounded-xl">Sell</button>
                               <button onClick={() => setTradeSide('buy')} className="flex-1 py-4 bg-gray-900 text-white font-bold rounded-xl shadow-lg">Buy</button>
                           </div>
                       ) : (
                           <div className="mt-6 space-y-5 animate-in slide-in-from-bottom-4">
                               <div className="flex justify-between items-center border-t border-gray-100 pt-4">
                                   <span className={`font-black uppercase text-sm ${tradeSide === 'buy' ? 'text-green-600' : 'text-red-600'}`}>{tradeSide} ORDER</span>
                                   <button onClick={() => setTradeSide(null)} className="text-gray-400 text-xs font-bold uppercase hover:text-gray-600">Cancel</button>
                               </div>

                               {/* 1. Venue Selection */}
                               <div>
                                   <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Stock Exchange</label>
                                   <div className="relative mt-1">
                                       <select 
                                           value={selectedVenueId}
                                           onChange={(e) => setSelectedVenueId(e.target.value)}
                                           className="w-full p-3 rounded-xl bg-gray-50 border border-gray-200 font-bold text-gray-800 appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                       >
                                           {availableVenues.map(v => (
                                               <option key={v.venueId} value={v.venueId}>
                                                   {v.name} (Fees: {v.feeModel.baseFee}€ + {(v.feeModel.percentageFee * 100)}%)
                                               </option>
                                           ))}
                                       </select>
                                       <Building2 className="absolute right-3 top-3.5 text-gray-400 pointer-events-none" size={16} />
                                   </div>
                               </div>

                               {/* 2. Order Type */}
                               <div className="flex gap-2">
                                   {['market', 'limit', 'stop'].map(t => {
                                       const isLocked = (t === 'limit' && !progress.unlockedFeatures.includes('LIMIT_ORDER')) || 
                                                        (t === 'stop' && !progress.unlockedFeatures.includes('STOP_ORDER'));
                                       
                                       return (
                                           <button 
                                            key={t}
                                            disabled={isLocked}
                                            onClick={() => setOrderType(t as OrderType)}
                                            className={`flex-1 py-2.5 rounded-lg text-xs font-bold border capitalize transition-all ${isLocked ? 'opacity-50 cursor-not-allowed bg-gray-50 text-gray-400' : orderType === t ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                                           >
                                               {isLocked && <Lock size={10} className="inline mr-1 mb-0.5"/>}
                                               {t}
                                           </button>
                                       )
                                   })}
                               </div>

                               {/* 3. Quantity */}
                               <div>
                                   <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Quantity</label>
                                   <div className="flex items-center gap-2 mt-1">
                                        <input 
                                            type="number" min="1" value={quantityStr} onChange={e => setQuantityStr(e.target.value)}
                                            className="flex-1 p-3 rounded-xl border border-gray-200 font-bold text-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                        <div className="px-4 py-3 bg-gray-50 rounded-xl border border-gray-200 font-bold text-gray-500 min-w-[100px] text-right">
                                            €{orderVolume.toFixed(2)}
                                        </div>
                                   </div>
                               </div>

                               {/* Summary */}
                               <div className="bg-gray-50 p-4 rounded-xl space-y-1 text-xs font-medium text-gray-500">
                                   <div className="flex justify-between"><span>Venue Fee</span><span>€{fee.toFixed(2)}</span></div>
                                   <div className="flex justify-between border-t border-gray-200 pt-2 mt-2 text-sm font-bold text-gray-900">
                                       <span>Total</span>
                                       <span>€{(tradeSide === 'buy' ? totalCost : totalProceeds).toFixed(2)}</span>
                                   </div>
                               </div>

                               <button 
                                onClick={handleTrade}
                                disabled={tradeSide === 'buy' && totalCost > portfolio.cashBalance}
                                className={`w-full py-4 rounded-xl font-black text-white text-lg shadow-lg active:scale-95 transition-all ${tradeSide === 'buy' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} disabled:opacity-50 disabled:cursor-not-allowed`}
                               >
                                   {tradeSide === 'buy' ? 'Buy Now' : 'Sell Now'}
                               </button>
                               
                               {tradeSide === 'buy' && totalCost > portfolio.cashBalance && (
                                   <div className="text-center text-red-500 text-xs font-bold">Insufficient funds</div>
                               )}
                           </div>
                       )}
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default TradingView;
