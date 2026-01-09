import React, { useState, useEffect, useMemo, useRef } from 'react';
import TopBar from './components/TopBar';
import BottomNav from './components/BottomNav';
import DesktopSidebar from './components/DesktopSidebar';
import LearnView from './views/LearnView';
import TradingView from './views/TradingView';
import ScenarioView from './views/ScenarioView';
import LessonView from './views/LessonView';
import PremiumModal from './views/PremiumModal';
import OnboardingOverlay from './components/OnboardingOverlay';
import AccountModal from './components/AccountModal';
import HeartModal from './components/HeartModal';
import MilestoneModal from './components/MilestoneModal';
import { ViewState, User, UserProgress, Portfolio, Order, Lesson, Instrument, Venue, OrderType, UnlockableFeature } from './types';
import { INITIAL_CASH, INSTRUMENTS as INITIAL_INSTRUMENTS, regenerateInstrumentHistory } from './constants';

// --- Simulation Types ---
type MarketPhase = 'BULL' | 'BEAR' | 'CRASH' | 'STAGNATION' | 'RECOVERY';

interface GlobalMarketState {
    phase: MarketPhase;
    ticksRemaining: number;
    lastTickTimestamp: number;
}

const App: React.FC = () => {
  // --- Global State ---
  const [view, setView] = useState<ViewState>(ViewState.LEARN);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showHeartModal, setShowHeartModal] = useState(false);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [justUnlocked, setJustUnlocked] = useState<UnlockableFeature | null>(null);
  const [activeMilestone, setActiveMilestone] = useState<number | null>(null);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(true);

  // --- Initial Data Factories ---
  const getInitialUser = (): User => ({
    userId: 'guest_' + Date.now(),
    name: 'Guest',
    isLoggedIn: false, // Default to Guest
    subscriptionType: 'free',
    level: 1,
    createdAt: new Date().toISOString()
  });

  const getInitialProgress = (): UserProgress => ({
    userId: 'guest_init',
    completedLessons: [],
    completedChapters: [],
    unlockedFeatures: [],
    xp: 0,
    streakDays: 0,
    hearts: 5,
    onboardingCompleted: false,
    lastHeartRefillDate: new Date().toISOString(),
    lastStreakUpdateDate: '',
    lessonsCompletedToday: 0,
    lastActiveDate: new Date().toISOString(),
    reachedMilestones: []
  });

  const getInitialPortfolio = (): Portfolio => ({
    portfolioId: 'pf_01',
    userId: 'guest_init',
    cashBalance: INITIAL_CASH,
    positions: [],
    createdAt: new Date().toISOString()
  });

  const getInitialMarketState = (): GlobalMarketState => ({
      phase: 'STAGNATION',
      ticksRemaining: 10,
      lastTickTimestamp: Date.now()
  });

  // --- State Definitions ---
  const [user, setUser] = useState<User>(getInitialUser());
  const [progress, setProgress] = useState<UserProgress>(getInitialProgress());
  const [portfolio, setPortfolio] = useState<Portfolio>(getInitialPortfolio());
  const [orders, setOrders] = useState<Order[]>([]);
  
  // Market Simulation State
  const [instruments, setInstruments] = useState<Instrument[]>(INITIAL_INSTRUMENTS);
  const [globalMarketState, setGlobalMarketState] = useState<GlobalMarketState>(getInitialMarketState());

  // --- Persistence & Lifecycle Logic ---

  // 1. Load Data from LocalStorage on Mount
  useEffect(() => {
    const savedUser = localStorage.getItem('investlingo_user');
    const savedProgress = localStorage.getItem('investlingo_progress');
    const savedPortfolio = localStorage.getItem('investlingo_portfolio');
    const savedOrders = localStorage.getItem('investlingo_orders');
    
    // Market Data
    const savedMarketData = localStorage.getItem('investlingo_market_data');
    const savedMarketState = localStorage.getItem('investlingo_market_state');
    
    const disclaimerSeen = localStorage.getItem('investlingo_disclaimer');

    if (savedUser) setUser(JSON.parse(savedUser));
    if (savedProgress) {
        const p = JSON.parse(savedProgress);
        if (!p.reachedMilestones) p.reachedMilestones = [];
        setProgress(p);
    }
    if (savedPortfolio) setPortfolio(JSON.parse(savedPortfolio));
    if (savedOrders) setOrders(JSON.parse(savedOrders));
    
    let loadedInstruments = INITIAL_INSTRUMENTS;

    if (savedMarketData) {
        const marketData = JSON.parse(savedMarketData); // { [id]: price }
        loadedInstruments = INITIAL_INSTRUMENTS.map(inst => {
            const savedPrice = marketData[inst.instrumentId];
            if (savedPrice) {
                return regenerateInstrumentHistory(inst, savedPrice);
            }
            return inst;
        });
        setInstruments(loadedInstruments);
    }

    let currentMarketState = getInitialMarketState();
    if (savedMarketState) {
        currentMarketState = JSON.parse(savedMarketState);
        setGlobalMarketState(currentMarketState);
    }
    
    if (disclaimerSeen) setShowDisclaimer(false);

    // CLEANUP
    localStorage.removeItem('investlingo_instruments');
    
    // --- Catch-Up Simulation ---
    // If app was closed, simulate passed time to ensure charts and values don't have gaps
    const TICK_RATE = 5 * 60 * 1000;
    const now = Date.now();
    const timeDiff = now - currentMarketState.lastTickTimestamp;
    const ticksMissed = Math.floor(timeDiff / TICK_RATE);
    
    // Cap catch-up to prevent freezing (e.g. max 100 ticks = ~8 hours)
    const ticksToSimulate = Math.min(ticksMissed, 100);

    if (ticksToSimulate > 0) {
        console.log(`Catching up: Simulating ${ticksToSimulate} missed market ticks...`);
        let simState = { ...currentMarketState };
        let simInstruments = [...loadedInstruments];

        for (let i = 0; i < ticksToSimulate; i++) {
             const result = processMarketTick(simState, simInstruments);
             simState = result.nextState;
             simInstruments = result.nextInstruments;
        }
        
        // Update timestamp to now after catchup
        simState.lastTickTimestamp = now;
        
        setGlobalMarketState(simState);
        setInstruments(simInstruments);
    }

    setIsDataLoaded(true);
  }, []);

  // 2. Save Data on Change
  useEffect(() => {
    if (!isDataLoaded) return;
    localStorage.setItem('investlingo_user', JSON.stringify(user));
    localStorage.setItem('investlingo_progress', JSON.stringify(progress));
    localStorage.setItem('investlingo_portfolio', JSON.stringify(portfolio));
    localStorage.setItem('investlingo_orders', JSON.stringify(orders));
    
    // Updated: Save only current prices to minimize storage usage
    const marketData = instruments.reduce((acc, inst) => ({
        ...acc,
        [inst.instrumentId]: inst.basePrice0801
    }), {});
    localStorage.setItem('investlingo_market_data', JSON.stringify(marketData));
    localStorage.setItem('investlingo_market_state', JSON.stringify(globalMarketState));

  }, [user, progress, portfolio, orders, instruments, globalMarketState, isDataLoaded]);

  // 3. Daily Reset Logic (Hearts & Streaks & Notifications)
  useEffect(() => {
    if (!isDataLoaded) return;

    const checkDailyUpdates = () => {
      const today = new Date();
      const todayStr = today.toDateString();
      let newProgress = { ...progress };
      let updated = false;

      // Heart Refill (24h Logic)
      const lastRefill = new Date(newProgress.lastHeartRefillDate);
      const timeDiff = today.getTime() - lastRefill.getTime();
      const hoursDiff = timeDiff / (1000 * 3600);

      if (hoursDiff >= 24) {
        if (newProgress.hearts < 5) {
            newProgress.hearts = 5;
            updated = true;
        }
        newProgress.lastHeartRefillDate = today.toISOString();
      }

      // Daily Counter Reset
      if (new Date(newProgress.lastActiveDate).toDateString() !== todayStr) {
           if (newProgress.lessonsCompletedToday > 0) {
               newProgress.lessonsCompletedToday = 0;
               updated = true;
           }
      }
      
      // Streak Broken Check
      if (newProgress.streakDays > 0 && newProgress.lastStreakUpdateDate) {
          const lastStreakDate = new Date(newProgress.lastStreakUpdateDate);
          const t1 = new Date(todayStr).getTime();
          const t2 = new Date(lastStreakDate.toDateString()).getTime();
          const daysDiff = (t1 - t2) / (1000 * 60 * 60 * 24);

          if (daysDiff > 1) {
              newProgress.streakDays = 0;
              updated = true;
          }
      }

      if (updated) {
        newProgress.lastActiveDate = today.toISOString();
        setProgress(newProgress);
      }

      // --- Daily Notification Check (7 PM / 19:00) ---
      // Check if permission is granted
      if ('Notification' in window && Notification.permission === 'granted') {
          // Check Time (19:00 or later)
          if (today.getHours() >= 19) {
              const lastNotifDate = localStorage.getItem('investlingo_last_notif_date');
              
              // Only if we haven't notified today
              if (lastNotifDate !== todayStr) {
                  // Only if streak is not completed (less than 2 lessons)
                  if (newProgress.lessonsCompletedToday < 2) {
                      try {
                        new Notification("Don’t forget your streak! 🔥", {
                            body: "Just 2 lessons to keep your daily streak alive.",
                            tag: 'daily_reminder' // Prevent stacking
                        });
                        localStorage.setItem('investlingo_last_notif_date', todayStr);
                      } catch (e) {
                        console.error("Notification failed", e);
                      }
                  }
              }
          }
      }
    };

    checkDailyUpdates();
    const interval = setInterval(checkDailyUpdates, 60000);
    return () => clearInterval(interval);
  }, [isDataLoaded, progress]);

  // --- 4. GLOBAL MARKET SIMULATION ENGINE ---
  
  // Pure function to process one tick
  const processMarketTick = (currentState: GlobalMarketState, currentInstruments: Instrument[]) => {
      let nextState = { ...currentState };
      
      // 1. Phase Transition Logic
      if (nextState.ticksRemaining <= 0) {
          const rand = Math.random();
          let nextPhase: MarketPhase = 'STAGNATION';
          let duration = 24; // Default approx 2 hours

          switch (currentState.phase) {
              case 'BULL':
                  if (rand < 0.6) nextPhase = 'STAGNATION';
                  else if (rand < 0.9) nextPhase = 'BEAR';
                  else nextPhase = 'CRASH'; // Small chance of crash after bull
                  duration = 20 + Math.floor(Math.random() * 30);
                  break;
              case 'BEAR':
                  if (rand < 0.5) nextPhase = 'STAGNATION';
                  else if (rand < 0.8) nextPhase = 'RECOVERY';
                  else nextPhase = 'BULL';
                  duration = 20 + Math.floor(Math.random() * 30);
                  break;
              case 'STAGNATION':
                  if (rand < 0.4) nextPhase = 'BULL';
                  else if (rand < 0.8) nextPhase = 'BEAR';
                  else nextPhase = 'STAGNATION';
                  duration = 10 + Math.floor(Math.random() * 20);
                  break;
              case 'CRASH':
                  nextPhase = 'RECOVERY'; // Crash almost always leads to recovery
                  duration = 10 + Math.floor(Math.random() * 10);
                  break;
              case 'RECOVERY':
                  if (rand < 0.5) nextPhase = 'BULL';
                  else nextPhase = 'STAGNATION';
                  duration = 15 + Math.floor(Math.random() * 20);
                  break;
          }
          
          nextState.phase = nextPhase;
          nextState.ticksRemaining = duration;
      } else {
          nextState.ticksRemaining -= 1;
      }

      // 2. Define Market Factor based on Phase
      // Factors are per-tick (5 min). 1 simulated day = 1 tick.
      let marketFactor = 0; // % change
      let volatility = 0.01;

      switch (nextState.phase) {
          case 'BULL': 
              marketFactor = 0.002; // +0.2%
              volatility = 0.008;
              break;
          case 'BEAR':
              marketFactor = -0.0015; // -0.15%
              volatility = 0.01;
              break;
          case 'STAGNATION':
              marketFactor = 0.0001; // Flat
              volatility = 0.005;
              break;
          case 'CRASH':
              marketFactor = -0.03; // -3% per tick (Huge)
              volatility = 0.04;
              break;
          case 'RECOVERY':
              marketFactor = 0.005; // +0.5% (Bounce back)
              volatility = 0.015;
              break;
      }

      // 3. Update Instruments
      const nextInstruments = currentInstruments.map(inst => {
           // Beta adjustment: High beta moves more with market
           const betaImpact = marketFactor * inst.beta;
           
           // Idiosyncratic Noise (Stock specific deviation)
           // Defensive stocks (low beta) have less noise variance
           const noise = (Math.random() - 0.5) * 2 * volatility * (0.5 + 0.5 * inst.beta);
           
           const totalChange = betaImpact + noise;
           let newPrice = inst.basePrice0801 * (1 + totalChange);
           
           // Safety: Price cannot be negative or zero
           if (newPrice < 0.01) newPrice = 0.01;

           // Update History
           const lastHistory = inst.history[inst.history.length - 1];
           const lastDate = new Date(lastHistory.time);
           const newDate = new Date(lastDate);
           newDate.setDate(newDate.getDate() + 1); // 1 Tick = 1 Day simulation scaling

           const newHistoryPoint = {
               time: newDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
               value: newPrice
           };
           
           // Keep history fixed size (optional, currently slicing in constants so unbounded is okay for now, 
           // but practical app would slice. Let's keep last 5 years approx 1800 pts)
           // If we add 1, remove 1 if > 1825
           let newHistory = [...inst.history, newHistoryPoint];
           if (newHistory.length > 1825) {
               newHistory = newHistory.slice(newHistory.length - 1825);
           }

           // Update 24h Change (vs tick yesterday)
           const prevVal = newHistory[Math.max(0, newHistory.length - 2)].value;
           const newChangePercent = parseFloat(((newPrice - prevVal) / prevVal * 100).toFixed(2));

           return {
               ...inst,
               basePrice0801: newPrice,
               changePercent: newChangePercent,
               history: newHistory
           };
      });

      return { nextState, nextInstruments };
  };

  // --- 4b. CORRECTED SIMULATION INTERVAL ---
  useEffect(() => {
      if (!isDataLoaded) return;
      const TICK_RATE = 5 * 60 * 1000;

      const tick = () => {
          const { nextState, nextInstruments } = processMarketTick(globalMarketState, instruments);
          nextState.lastTickTimestamp = Date.now();
          setGlobalMarketState(nextState);
          setInstruments(nextInstruments);
      };

      const timer = setInterval(tick, TICK_RATE);
      return () => clearInterval(timer);
  }, [isDataLoaded, globalMarketState, instruments]); // Re-creates timer on state change. 
  // This is safe because TICK_RATE is 5 mins. The slight drift of re-creation overhead is negligible compared to 5 mins.

  // --- Handlers ---

  const handleOnboardingComplete = () => {
      setProgress(prev => ({ ...prev, onboardingCompleted: true }));
      // Request notification permission on first launch (onboarding complete)
      if ('Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission();
      }
  };

  const handleLessonStart = (lesson: Lesson) => {
      if (progress.hearts <= 0 && user.subscriptionType !== 'premium') {
          setShowHeartModal(true);
          return;
      }
      setActiveLesson(lesson);
  };

  const handleWrongAnswer = () => {
      if (user.subscriptionType === 'premium') return; // Unlimited hearts

      setProgress(prev => {
          const newHearts = Math.max(0, prev.hearts - 1);
          if (newHearts === 0) {
              setTimeout(() => {
                setActiveLesson(null);
                setShowHeartModal(true);
              }, 500); 
          }
          return { ...prev, hearts: newHearts };
      });
  };

  const handleCompleteLesson = (xpReward: number) => {
    if (!activeLesson) return;

    // --- Hardened Daily Logic ---
    const today = new Date();
    const todayStr = today.toDateString();
    
    // Check if we are in a new day compared to last active
    const lastActive = new Date(progress.lastActiveDate);
    const isNewDay = lastActive.toDateString() !== todayStr;
    const currentDailyCount = isNewDay ? 0 : progress.lessonsCompletedToday;
    
    const newLessonsCompletedToday = currentDailyCount + 1;
    
    // --- Streak Logic ---
    let newStreak = progress.streakDays;
    let newLastStreakUpdate = progress.lastStreakUpdateDate;

    // Check broken streak
    if (newStreak > 0 && newLastStreakUpdate) {
        const lastStreakDate = new Date(newLastStreakUpdate);
        const t1 = new Date(todayStr).getTime();
        const t2 = new Date(lastStreakDate.toDateString()).getTime();
        const daysDiff = (t1 - t2) / (1000 * 60 * 60 * 24);
        
        if (daysDiff > 1) {
            newStreak = 0; 
        }
    }

    if (newLessonsCompletedToday >= 2 && newLastStreakUpdate !== todayStr) {
        newStreak += 1;
        newLastStreakUpdate = todayStr;
    }

    // --- Feature Unlock ---
    let newFeature: UnlockableFeature | null = null;
    if (activeLesson.unlocksFeature && !progress.unlockedFeatures.includes(activeLesson.unlocksFeature)) {
        newFeature = activeLesson.unlocksFeature;
        setJustUnlocked(newFeature);
    }

    setProgress(prev => ({
        ...prev,
        xp: prev.xp + xpReward,
        completedLessons: Array.from(new Set([...prev.completedLessons, activeLesson.lessonId])),
        unlockedFeatures: newFeature ? [...prev.unlockedFeatures, newFeature] : prev.unlockedFeatures,
        lessonsCompletedToday: newLessonsCompletedToday,
        streakDays: newStreak,
        lastStreakUpdateDate: newLastStreakUpdate,
        lastActiveDate: today.toISOString()
    }));

    setActiveLesson(null);
  };

  const handleExecuteOrder = (instrument: Instrument, quantity: number, venue: Venue, orderType: OrderType, side: 'buy' | 'sell') => {
      const price = instrument.basePrice0801;
      const volume = price * quantity;
      const fee = venue.feeModel.baseFee + (volume * venue.feeModel.percentageFee);
      const totalAmount = side === 'buy' ? volume + fee : volume - fee;

      const newOrder: Order = {
          orderId: `ord_${Date.now()}`,
          portfolioId: portfolio.portfolioId,
          instrumentId: instrument.instrumentId,
          venueId: venue.venueId,
          orderType,
          quantity,
          pricePerShare: price,
          feePaid: fee,
          totalAmount,
          side,
          executedAt: new Date().toISOString()
      };
      setOrders(prev => [newOrder, ...prev]);

      setPortfolio(prev => {
          let newCash = prev.cashBalance;
          let newPositions = [...prev.positions];
          const existingPosIndex = newPositions.findIndex(p => p.instrumentId === instrument.instrumentId);

          if (side === 'buy') {
              newCash -= totalAmount;
              if (existingPosIndex >= 0) {
                  const pos = newPositions[existingPosIndex];
                  const totalCostOld = pos.quantity * pos.avgBuyPrice;
                  const totalCostNew = totalCostOld + totalAmount; 
                  const newQuantity = pos.quantity + quantity;
                  newPositions[existingPosIndex] = { ...pos, quantity: newQuantity, avgBuyPrice: totalCostNew / newQuantity };
              } else {
                  newPositions.push({ instrumentId: instrument.instrumentId, quantity, avgBuyPrice: totalAmount / quantity });
              }
          } else {
              newCash += totalAmount;
              if (existingPosIndex >= 0) {
                  const pos = newPositions[existingPosIndex];
                  const newQuantity = pos.quantity - quantity;
                  if (newQuantity <= 0) {
                      newPositions.splice(existingPosIndex, 1);
                  } else {
                      newPositions[existingPosIndex] = { ...pos, quantity: newQuantity };
                  }
              }
          }
          return { ...prev, cashBalance: newCash, positions: newPositions };
      });
  };

  const handleViewChange = (newView: ViewState) => {
    if (newView === ViewState.PREMIUM) {
      setShowPremiumModal(true);
    } else {
      setView(newView);
    }
  };

  // --- Auth Handlers ---
  
  const handleLogin = (email: string, password: string) => {
      // Mock Login
      setUser(prev => ({ ...prev, email, name: email.split('@')[0], isLoggedIn: true }));
      setShowAccountModal(false);
  };

  const handleRegister = (email: string, password: string, name: string) => {
      // Mock Register
      setUser(prev => ({ ...prev, email, name, isLoggedIn: true }));
      setShowAccountModal(false);
  };

  const handleLogout = () => {
      // Reset to Guest
      localStorage.clear();
      window.location.reload();
  };

  const handleDeleteAccount = () => {
      localStorage.clear();
      window.location.reload();
  };

  const closeDisclaimer = () => {
      setShowDisclaimer(false);
      localStorage.setItem('investlingo_disclaimer', 'true');
  };

  // --- Computed Values ---
  const currentPortfolioValue = useMemo(() => {
    return portfolio.positions.reduce((total, pos) => {
      const inst = instruments.find(i => i.instrumentId === pos.instrumentId);
      return total + (pos.quantity * (inst?.basePrice0801 || 0));
    }, 0);
  }, [portfolio.positions, instruments]);

  // --- Milestones Effect ---
  useEffect(() => {
    if (!isDataLoaded) return;

    const totalBalance = portfolio.cashBalance + currentPortfolioValue;
    const MILESTONES = [15000, 50000, 100000, 500000, 1000000];
    const reached = progress.reachedMilestones || [];
    
    // Find milestones crossed that haven't been recorded yet
    const newlyReached = MILESTONES.filter(m => totalBalance >= m && !reached.includes(m));
    
    if (newlyReached.length > 0) {
        // Take the highest one to show in popup
        const highestNew = Math.max(...newlyReached);
        
        setProgress(prev => ({
            ...prev,
            reachedMilestones: [...(prev.reachedMilestones || []), ...newlyReached]
        }));
        
        setActiveMilestone(highestNew);
    }
  }, [currentPortfolioValue, portfolio.cashBalance, isDataLoaded, progress.reachedMilestones]);

  // --- Render ---

  if (!isDataLoaded) return <div className="h-screen bg-gray-50" />; 

  const userProfileMapper = {
      ...user,
      ...progress,
      id: user.userId,
      email: user.email,
      balance: portfolio.cashBalance,
      portfolioValue: currentPortfolioValue,
      isPremium: user.subscriptionType !== 'free',
      unlockedFeatures: progress.unlockedFeatures
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 w-full shadow-2xl overflow-hidden relative">
      
      {!progress.onboardingCompleted && (
          <OnboardingOverlay onComplete={handleOnboardingComplete} />
      )}
      
      {showDisclaimer && progress.onboardingCompleted && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in">
             <div className="bg-white max-w-sm w-full p-6 rounded-2xl shadow-2xl text-center">
                 <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4 text-yellow-600 font-bold text-2xl">!</div>
                 <h2 className="text-xl font-black text-gray-900 mb-2">Important Disclaimer</h2>
                 <p className="text-gray-600 mb-6 text-sm">
                     This app is a <strong>simulation</strong> for educational purposes only. 
                     No real money is involved, and this is <strong>not investment advice</strong>.
                 </p>
                 <button onClick={closeDisclaimer} className="w-full py-3 bg-gray-900 text-white font-bold rounded-xl">
                     I Understand
                 </button>
             </div>
        </div>
      )}

      <TopBar 
        user={userProfileMapper} 
        isTradingView={view === ViewState.TRADE} 
        onPremiumClick={() => setShowPremiumModal(true)}
        onProfileClick={() => setShowAccountModal(true)}
        onHeartClick={() => setShowPremiumModal(true)}
      />

      <div className="flex flex-1 overflow-hidden">
          <DesktopSidebar currentView={view} onChangeView={handleViewChange} />

          <main className="flex-1 overflow-y-auto no-scrollbar scroll-smooth relative">
            <div className="max-w-6xl mx-auto h-full">
                {view === ViewState.LEARN && (
                    <LearnView progress={progress} onStartLesson={handleLessonStart} />
                )}
                {view === ViewState.TRADE && (
                    <TradingView 
                        progress={progress} 
                        portfolio={portfolio}
                        orders={orders}
                        instruments={instruments}
                        onExecuteOrder={handleExecuteOrder}
                    />
                )}
                {view === ViewState.SCENARIO && (
                    <ScenarioView user={userProfileMapper} />
                )}
                
                <div className="py-8 text-center px-6">
                    <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">
                        Not Financial Advice • Educational Simulation Only
                    </p>
                </div>
            </div>
          </main>
      </div>

      <BottomNav currentView={view} onChangeView={handleViewChange} />

      {activeLesson && (
        <LessonView 
            lesson={activeLesson} 
            onClose={() => setActiveLesson(null)} 
            onComplete={handleCompleteLesson}
            onWrongAnswer={handleWrongAnswer}
            currentHearts={user.subscriptionType === 'premium' ? 999 : progress.hearts}
        />
      )}

      {showPremiumModal && (
        <PremiumModal 
            onClose={() => setShowPremiumModal(false)} 
            onUpgrade={() => {
                setUser(prev => ({ ...prev, subscriptionType: 'premium' }));
                setShowPremiumModal(false);
            }}
        />
      )}

      {showAccountModal && (
          <AccountModal 
            user={userProfileMapper}
            onClose={() => setShowAccountModal(false)}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onLogout={handleLogout}
            onDeleteAccount={handleDeleteAccount}
          />
      )}

      {showHeartModal && (
          <HeartModal 
            hearts={progress.hearts}
            onClose={() => setShowHeartModal(false)}
            onUpgrade={() => {
                setShowHeartModal(false);
                setShowPremiumModal(true);
            }}
          />
      )}

      {justUnlocked && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
              <div className="bg-white p-8 rounded-3xl max-w-sm text-center m-4 animate-in zoom-in duration-300">
                  <div className="text-4xl mb-4">🔓</div>
                  <h2 className="text-2xl font-black text-gray-900 mb-2">Feature Unlocked!</h2>
                  <p className="text-gray-600 font-medium mb-6">
                      You have unlocked: <span className="font-mono text-indigo-600 font-bold">{justUnlocked}</span>
                  </p>
                  <button 
                    onClick={() => setJustUnlocked(null)}
                    className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg active:scale-95 transition-transform"
                  >
                      Awesome!
                  </button>
              </div>
          </div>
      )}

      {activeMilestone && (
          <MilestoneModal 
            amount={activeMilestone}
            onClose={() => setActiveMilestone(null)}
          />
      )}

    </div>
  );
};

export default App;