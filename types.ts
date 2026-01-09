
// --- Feature Flags & Enums ---

export type FeatureFlag = 
  // Basic (L1-30)
  | 'TRADING_ACCESS'
  | 'MARKET_ORDER'
  | 'LIMIT_ORDER'
  | 'STOP_ORDER'
  | 'MULTI_PORTFOLIO'
  | 'FEE_BREAKDOWN'
  | 'ADVANCED_MODE'
  // Venues
  | 'VENUE_XETRA'
  | 'VENUE_GETTEX'
  | 'VENUE_TRADEGATE'
  | 'VENUE_FRANKFURT' // New L34
  | 'VENUE_REGIONAL' 
  // Advanced Orders (L31-36)
  | 'STOP_LOSS_ORDER' // L32
  | 'STOP_LIMIT_ORDER' // L33
  | 'EXTENDED_TRADING_HOURS_VIEW' // L36
  // Portfolio Mgmt (L37-42)
  | 'PORTFOLIO_WEIGHT_VIEW' // L37
  | 'REBALANCING_HINTS' // L38
  | 'REBALANCING_ACTION' // L39
  | 'CASH_RATIO_DISPLAY' // L40
  | 'PORTFOLIO_COMPARISON' // L42
  // Risk & Analysis (L43-48)
  | 'VOLATILITY_METRIC' // L43
  | 'DRAWDOWN_VIEW' // L44
  | 'MAX_DRAWDOWN' // L45
  | 'RISK_RETURN_CHART' // L46
  | 'PERFORMANCE_DASHBOARD' // L47
  | 'DECISION_REVIEW' // L48
  // Macro (L49-54)
  | 'MACRO_INFLATION_LAYER' // L49
  | 'INTEREST_RATE_LAYER' // L50
  | 'ECONOMIC_INDICATORS' // L51
  | 'SECTOR_FILTER' // L52
  | 'HISTORICAL_MACRO_SCENARIOS' // L53
  | 'MACRO_REBALANCE_MODE' // L54
  // Pro Mode (L55-60)
  | 'LONG_TERM_VIEW' // L55
  | 'DIVIDEND_TRACKING' // L56
  | 'TAX_SIMULATION' // L57
  | 'STRESS_TEST_MODE' // L58
  | 'STRATEGY_TEMPLATE' // L59
  | 'PRO_MODE' // L60
  | 'ALL_FEATURES_UNLOCKED'; // L60

export type UnlockableFeature = FeatureFlag;

export enum ViewState {
  LEARN = 'LEARN',
  TRADE = 'TRADE',
  SCENARIO = 'SCENARIO',
  PREMIUM = 'PREMIUM',
  LESSON = 'LESSON',
  PROFILE = 'PROFILE'
}

// --- 1. User / Account ---

export interface User {
  userId: string;
  email?: string;
  password?: string; // Added for Auth simulation
  name: string;
  isLoggedIn: boolean;
  subscriptionType: 'free' | 'premium' | 'lifetime';
  level: number;
  createdAt: string; // ISO Timestamp
}

// --- 2. Learning Progress ---

export interface UserProgress {
  userId: string;
  completedLessons: string[]; // Lesson IDs
  completedChapters: string[]; // Chapter IDs
  unlockedFeatures: FeatureFlag[];
  xp: number;
  streakDays: number;
  hearts: number;
  onboardingCompleted: boolean;
  
  // New Tracking Fields
  lastHeartRefillDate: string; // ISO Date String (YYYY-MM-DD)
  lastStreakUpdateDate: string; // ISO Date String (YYYY-MM-DD)
  lessonsCompletedToday: number;
  lastActiveDate: string; // ISO Date String

  // Milestones
  reachedMilestones: number[]; // Array of reached portfolio values
}

// --- Composite Types ---

export interface UserProfile extends User, UserProgress {
  balance: number;
  portfolioValue: number;
  isPremium: boolean;
}

// --- 3. Content ---

export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  TRUE_FALSE = 'TRUE_FALSE',
  DECISION = 'DECISION',
  MULTI_SELECT = 'MULTI_SELECT', // New
  MATCHING = 'MATCHING',         // New
  CLOZE = 'CLOZE',               // New
  CHART = 'CHART'                // New
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  // Options used for MC, Multi-Select, Chart, Cloze (as word bank)
  options?: { id: string; text: string; isCorrect?: boolean; feedback?: string }[];
  
  // New: Matching Pairs
  pairs?: { left: string; right: string }[];
  
  // New: Chart Data
  chartData?: { label: string; value: number }[];
}

export interface Lesson {
  lessonId: string;
  chapterId: string;
  title: string;
  learningGoal: string;
  xpReward: number;
  questions: Question[];
  requiredFeature?: FeatureFlag;
  unlocksFeature?: FeatureFlag;
}

export interface Chapter {
  chapterId: string;
  title: string;
  description: string;
  order: number;
  lessons: Lesson[];
}

// --- 4. Instruments ---

export interface Instrument {
  instrumentId: string;
  name: string;
  isin: string;
  ticker: string;
  type: 'stock' | 'etf';
  currency: 'EUR' | 'USD';
  basePrice0801: number; // Snapshot price
  history: { time: string; value: number }[];
  changePercent: number; // Daily change from snapshot
  beta: number; // Volatility factor (1 = market avg)
}

// --- 5. Venues & 6. Fees ---

export interface FeeModel {
  baseFee: number;
  percentageFee: number; // 0.01 = 1%
}

export interface Venue {
  venueId: string;
  name: string;
  country: 'DE';
  type: 'Electronic' | 'Regional' | 'OTC';
  tradingHours: string;
  feeModel: FeeModel;
  requiredFeature?: FeatureFlag;
}

// --- 7. Portfolio & Positions ---

export interface Position {
  instrumentId: string;
  quantity: number;
  avgBuyPrice: number;
}

export interface Portfolio {
  portfolioId: string;
  userId: string;
  cashBalance: number;
  positions: Position[];
  createdAt: string;
}

// --- 8. Orders ---

export type OrderType = 'market' | 'limit' | 'stop';

export interface Order {
  orderId: string;
  portfolioId: string;
  instrumentId: string;
  venueId: string;
  orderType: OrderType;
  quantity: number;
  pricePerShare: number;
  feePaid: number;
  totalAmount: number; // (quantity * price) + fee (for buy)
  side: 'buy' | 'sell';
  executedAt: string; // ISO Timestamp
}

// --- Scenarios (Simulations) ---

export interface Scenario {
  id: string;
  title: string;
  year: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  isPremium: boolean;
  initialMarketTrend: 'Bull' | 'Bear' | 'Crash';
}
