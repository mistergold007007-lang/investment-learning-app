import { Chapter, Instrument, Scenario, QuestionType, Venue } from './types';

export const INITIAL_CASH = 10000;

// --- 5. Venues ---

export const VENUES: Venue[] = [
  {
    venueId: 'tradegate',
    name: 'Tradegate Exchange',
    country: 'DE',
    type: 'OTC',
    tradingHours: '08:00 - 22:00',
    feeModel: { baseFee: 0, percentageFee: 0.005 }, // 0€ + 0.5% Spread-Markup
    requiredFeature: 'VENUE_TRADEGATE'
  },
  {
    venueId: 'gettex',
    name: 'Gettex (Munich)',
    country: 'DE',
    type: 'OTC',
    tradingHours: '08:00 - 22:00',
    feeModel: { baseFee: 0.99, percentageFee: 0.002 }, // 0.99€ + 0.2% Spread
    requiredFeature: 'VENUE_GETTEX'
  },
  {
    venueId: 'xetra',
    name: 'Xetra (Frankfurt)',
    country: 'DE',
    type: 'Electronic',
    tradingHours: '09:00 - 17:30',
    feeModel: { baseFee: 1.50, percentageFee: 0.001 }, // 1.50€ + 0.1%
    requiredFeature: 'VENUE_XETRA'
  },
  {
    venueId: 'frankfurt',
    name: 'Frankfurt Stock Exchange',
    country: 'DE',
    type: 'Regional',
    tradingHours: '08:00 - 20:00',
    feeModel: { baseFee: 2.90, percentageFee: 0.0025 },
    requiredFeature: 'VENUE_FRANKFURT'
  },
  {
    venueId: 'stuttgart',
    name: 'Stuttgart Stock Exchange',
    country: 'DE',
    type: 'Regional',
    tradingHours: '08:00 - 22:00',
    feeModel: { baseFee: 2.50, percentageFee: 0.0025 },
    requiredFeature: 'VENUE_REGIONAL'
  },
  {
    venueId: 'berlin',
    name: 'Berlin Stock Exchange',
    country: 'DE',
    type: 'Regional',
    tradingHours: '08:00 - 20:00',
    feeModel: { baseFee: 3.00, percentageFee: 0.003 },
    requiredFeature: 'VENUE_REGIONAL'
  },
  {
    venueId: 'duesseldorf',
    name: 'Düsseldorf Stock Exchange',
    country: 'DE',
    type: 'Regional',
    tradingHours: '08:00 - 20:00',
    feeModel: { baseFee: 3.00, percentageFee: 0.003 },
    requiredFeature: 'VENUE_REGIONAL'
  },
  {
    venueId: 'hamburg',
    name: 'Hamburg Stock Exchange',
    country: 'DE',
    type: 'Regional',
    tradingHours: '08:00 - 20:00',
    feeModel: { baseFee: 3.00, percentageFee: 0.003 },
    requiredFeature: 'VENUE_REGIONAL'
  },
  {
    venueId: 'muenchen',
    name: 'Munich Stock Exchange',
    country: 'DE',
    type: 'Regional',
    tradingHours: '08:00 - 20:00',
    feeModel: { baseFee: 2.50, percentageFee: 0.003 },
    requiredFeature: 'VENUE_REGIONAL'
  }
];

// --- History Simulation Engine ---

const TOTAL_DAYS = 365 * 5; // 5 Years

const getMarketDailyChange = (dayIndex: number) => {
    // dayIndex: 0 (5 years ago) -> TOTAL_DAYS (Today)
    const t = dayIndex / TOTAL_DAYS; 
    
    // Default: Slow growth, low vol
    let trend = 0.0002;
    let volatility = 0.01;

    // Fictional Market Phases
    if (t < 0.4) { 
        // Phase 1: Steady Bull Market (Years 1-2)
        trend = 0.0004; 
        volatility = 0.008;
    } else if (t < 0.55) { 
        // Phase 2: Speculative Bubble (Year 3 H1)
        trend = 0.0025; 
        volatility = 0.015;
    } else if (t < 0.60) { 
        // Phase 3: The Crash (Year 3 mid - 2 months)
        trend = -0.015; // Hard crash
        volatility = 0.04; // Extreme volatility
    } else if (t < 0.65) {
        // Phase 4: Bottoming Out
        trend = -0.001;
        volatility = 0.03;
    } else if (t < 0.8) { 
        // Phase 5: Volatile Recovery (Year 4)
        trend = 0.0015; 
        volatility = 0.02;
    } else if (t < 0.9) { 
        // Phase 6: Stagnation / Fear (Year 5 H1)
        trend = 0.0001; 
        volatility = 0.012;
    } else { 
        // Phase 7: Recent Rally (Last 6 months)
        trend = 0.001; 
        volatility = 0.010;
    }
    
    // Standard Normal Variate (Box-Muller)
    const u = 1 - Math.random(); 
    const v = Math.random();
    const z = Math.sqrt( -2.0 * Math.log( u ) ) * Math.cos( 2.0 * Math.PI * v );
    
    return trend + (z * volatility);
}

export const generateFullHistory = (currentPrice: number, beta: number) => {
    const history = new Array(TOTAL_DAYS);
    let price = currentPrice;
    
    // Set today
    const today = new Date();
    history[TOTAL_DAYS - 1] = { time: today.toLocaleDateString(), value: price };
    
    // Generate backwards
    for (let i = TOTAL_DAYS - 2; i >= 0; i--) {
        // Change for the 'next' day was derived from phase at i
        const change = getMarketDailyChange(i) * beta;
        
        // Add Idiosyncratic Noise (Stock specific)
        const noise = (Math.random() - 0.5) * 0.015; // +/- 0.75% random noise
        
        // Reverse calculation: Previous = Current / (1 + change)
        price = price / (1 + change + noise);
        
        // Generate Date
        const d = new Date();
        d.setDate(d.getDate() - (TOTAL_DAYS - 1 - i));
        
        history[i] = { 
            time: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), 
            value: price 
        };
    }
    return history;
};

// Helper to construct instrument with history
const initStock = (id: string, name: string, isin: string, ticker: string, price: number, beta: number): Instrument => {
    const history = generateFullHistory(price, beta);
    // Calculate 24h change from history
    const todayVal = history[TOTAL_DAYS-1].value;
    const yestVal = history[TOTAL_DAYS-2].value;
    const changePercent = parseFloat(((todayVal - yestVal) / yestVal * 100).toFixed(2));

    return {
        instrumentId: id,
        name,
        isin,
        ticker,
        type: 'stock',
        currency: 'EUR',
        basePrice0801: price,
        changePercent,
        history,
        beta
    };
};

const initETF = (id: string, name: string, isin: string, ticker: string, price: number): Instrument => {
    const inst = initStock(id, name, isin, ticker, price, 1.0); // ETFs have beta 1 (Market)
    inst.type = 'etf';
    return inst;
};

// Helper to regenerate history for a saved price (lightweight persistence)
export const regenerateInstrumentHistory = (inst: Instrument, newPrice: number): Instrument => {
    const history = generateFullHistory(newPrice, inst.beta);
    const todayVal = history[TOTAL_DAYS - 1].value;
    const yestVal = history[TOTAL_DAYS - 2].value;
    const changePercent = parseFloat(((todayVal - yestVal) / yestVal * 100).toFixed(2));
    
    return {
        ...inst,
        basePrice0801: newPrice,
        changePercent,
        history
    };
};

// --- 4. Instruments ---

export const INSTRUMENTS: Instrument[] = [
  // --- ETFs ---
  initETF('etf_world', 'Vanguard FTSE All-World', 'IE00B3RBWM25', 'VWRD', 109.42),
  initETF('etf_msci', 'iShares Core MSCI World', 'IE00B4L5Y983', 'EUNL', 84.12),

  // --- DAX (Germany) ---
  initStock('dax_sap', 'SAP SE', 'DE0007164600', 'SAP', 160.50, 1.2),
  initStock('dax_siemens', 'Siemens AG', 'DE0007236101', 'SIE', 170.20, 1.1),
  initStock('dax_allianz', 'Allianz SE', 'DE0008404005', 'ALV', 265.80, 0.8), // Defensive
  initStock('dax_airbus', 'Airbus SE', 'NL0000235190', 'AIR', 155.40, 1.3),
  initStock('dax_telekom', 'Deutsche Telekom', 'DE0005557508', 'DTE', 22.80, 0.6), // Low Beta
  initStock('dax_munichre', 'Munich Re', 'DE0008430026', 'MUV2', 430.50, 0.7),
  initStock('dax_mercedes', 'Mercedes-Benz Group', 'DE0007100000', 'MBG', 72.40, 1.4), // Cyclical
  initStock('dax_basf', 'BASF SE', 'DE000BASF111', 'BAS', 48.60, 1.2),
  initStock('dax_infineon', 'Infineon Tech', 'DE0006231004', 'IFX', 33.15, 1.6), // Volatile
  initStock('dax_dhl', 'DHL Group', 'DE0005552004', 'DHL', 39.80, 0.9),

  // --- EURO STOXX 50 ---
  initStock('estx_asml', 'ASML Holding', 'NL0010273215', 'ASML', 890.00, 1.5), // High growth
  initStock('estx_lvmh', 'LVMH Moët Hennessy', 'FR0000121014', 'MC', 795.50, 1.1),
  initStock('estx_total', 'TotalEnergies', 'FR0000120271', 'TTE', 65.20, 0.8),
  initStock('estx_sanofi', 'Sanofi', 'FR0000120578', 'SAN', 90.10, 0.6),
  initStock('estx_loreal', 'L\'Oréal', 'FR0000120321', 'OR', 440.00, 0.9),
  initStock('estx_schneider', 'Schneider Electric', 'FR0000121972', 'SU', 215.30, 1.1),
  initStock('estx_airliquide', 'Air Liquide', 'FR0000120073', 'AI', 185.60, 0.7),
  initStock('estx_hermes', 'Hermès Intl', 'FR0000121881', 'RMS', 2340.00, 1.0),
  initStock('estx_bnp', 'BNP Paribas', 'FR0000131104', 'BNP', 66.80, 1.2),
  initStock('estx_inditex', 'Inditex', 'ES0148396007', 'ITX', 44.50, 0.9),

  // --- S&P 500 ---
  initStock('sp500_msft', 'Microsoft Corp', 'US5949181045', 'MSFT', 395.00, 1.1),
  initStock('sp500_aapl', 'Apple Inc', 'US0378331005', 'AAPL', 210.00, 1.1),
  initStock('sp500_nvda', 'NVIDIA Corp', 'US67066G1040', 'NVDA', 118.50, 2.2), // Very High Beta
  initStock('sp500_amzn', 'Amazon.com', 'US0231351067', 'AMZN', 175.20, 1.3),
  initStock('sp500_googl', 'Alphabet Inc (A)', 'US02079K3059', 'GOOGL', 165.00, 1.2),
  initStock('sp500_meta', 'Meta Platforms', 'US30303M1027', 'META', 475.00, 1.5),
  initStock('sp500_brk', 'Berkshire Hathaway', 'US0846707026', 'BRK.B', 385.00, 0.8),
  initStock('sp500_tsla', 'Tesla Inc', 'US88160R1014', 'TSLA', 230.00, 2.0),
  initStock('sp500_avgo', 'Broadcom Inc', 'US11135F1012', 'AVGO', 1550.00, 1.4),
  initStock('sp500_jpm', 'JPMorgan Chase', 'US46625H1005', 'JPM', 195.00, 1.0),

  // --- Dow Jones ---
  initStock('dow_unh', 'UnitedHealth Grp', 'US91324P1021', 'UNH', 480.00, 0.7),
  initStock('dow_gs', 'Goldman Sachs', 'US38141G1040', 'GS', 450.00, 1.3),
  initStock('dow_hd', 'Home Depot', 'US4370761029', 'HD', 330.00, 1.0),
  initStock('dow_cat', 'Caterpillar', 'US1491231015', 'CAT', 315.00, 1.2),
  initStock('dow_amgn', 'Amgen', 'US0311621009', 'AMGN', 290.00, 0.6),
  initStock('dow_v', 'Visa Inc', 'US92826C8394', 'V', 260.00, 0.9),
  initStock('dow_mcd', 'McDonald\'s', 'US5801351017', 'MCD', 255.00, 0.6),
  initStock('dow_ba', 'Boeing', 'US0970231058', 'BA', 165.00, 1.4),
  initStock('dow_hon', 'Honeywell', 'US4385161066', 'HON', 190.00, 0.9),
  initStock('dow_axp', 'American Express', 'US0258161092', 'AXP', 230.00, 1.1),

  // --- NASDAQ 100 ---
  initStock('ndX_cost', 'Costco Wholesale', 'US22160K1051', 'COST', 800.00, 0.8),
  initStock('ndX_pep', 'PepsiCo', 'US7134481081', 'PEP', 155.00, 0.5),
  initStock('ndX_nflx', 'Netflix', 'US64110L1061', 'NFLX', 620.00, 1.4),
  initStock('ndX_amd', 'AMD', 'US0079031078', 'AMD', 145.00, 1.8),
  initStock('ndX_adbe', 'Adobe', 'US00724F1012', 'ADBE', 505.00, 1.3),
  initStock('ndX_csco', 'Cisco Systems', 'US17275R1023', 'CSCO', 45.00, 0.9),
  initStock('ndX_tmus', 'T-Mobile US', 'US8725901040', 'TMUS', 180.00, 0.7),
  initStock('ndX_intu', 'Intuit', 'US4612021034', 'INTU', 600.00, 1.3),
  initStock('ndX_qcom', 'Qualcomm', 'US7475251036', 'QCOM', 155.00, 1.4),
  initStock('ndX_intc', 'Intel Corp', 'US4581401001', 'INTC', 28.00, 1.2),

  // --- Nikkei 225 ---
  initStock('nk_toyota', 'Toyota Motor', 'JP3633400001', '7203', 19.50, 0.9),
  initStock('nk_sony', 'Sony Group', 'JP3435000009', '6758', 85.00, 1.1),
  initStock('nk_mufg', 'Mitsubishi UFJ', 'JP3902900004', '8306', 9.80, 0.8),
  initStock('nk_keyence', 'Keyence', 'JP3236200006', '6861', 420.00, 1.2),
  initStock('nk_tel', 'Tokyo Electron', 'JP3571400005', '8035', 165.00, 1.5),
  initStock('nk_softbank', 'SoftBank Group', 'JP3436100006', '9984', 55.00, 1.8),
  initStock('nk_hitachi', 'Hitachi', 'JP3788600009', '6501', 110.00, 1.0),
  initStock('nk_nintendo', 'Nintendo', 'JP3756600007', '7974', 52.00, 0.9),
  initStock('nk_fastret', 'Fast Retailing', 'JP3802300008', '9983', 260.00, 1.0),
  initStock('nk_honda', 'Honda Motor', 'JP3854600008', '7267', 10.50, 1.0),
];

// --- 3. Lessons & Chapters ---

export const CHAPTERS: Chapter[] = [
  {
    chapterId: 'c1',
    title: 'Chapter 1: The Basics',
    description: 'What is investing?',
    order: 1,
    lessons: [
      {
        lessonId: 'l1.1',
        chapterId: 'c1',
        title: 'What is a stock?',
        learningGoal: 'Understand that a stock is a share in a company',
        xpReward: 10,
        unlocksFeature: 'TRADING_ACCESS',
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'When you buy a stock, what do you own?',
            options: [
              { id: 'a', text: 'A loan document', isCorrect: false },
              { id: 'b', text: 'A real share of the company', isCorrect: true, feedback: 'Correct! You are a co-owner.' }
            ]
        }]
      },
      {
        lessonId: 'l1.2',
        chapterId: 'c1',
        title: 'Why do companies issue stocks?',
        learningGoal: 'Understand capital raising',
        xpReward: 10,
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'Why does a company go public?',
            options: [
              { id: 'a', text: 'To raise money for growth', isCorrect: true },
              { id: 'b', text: 'To save on taxes', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l1.3',
        chapterId: 'c1',
        title: 'What is an ETF?',
        learningGoal: 'Understand ETFs as a basket',
        xpReward: 15,
        questions: [{
            id: 'q1',
            type: QuestionType.CLOZE,
            text: 'An ETF is a {{basket}} of stocks that tracks an {{index}}.',
            options: [
              { id: 'a', text: 'basket', isCorrect: true },
              { id: 'b', text: 'index', isCorrect: true },
              { id: 'c', text: 'loan', isCorrect: false },
              { id: 'd', text: 'bank', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l1.4',
        chapterId: 'c1',
        title: 'Stock or ETF?',
        learningGoal: 'Risk vs. Diversification',
        xpReward: 15,
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'Which investment typically fluctuates less?',
            options: [
              { id: 'a', text: 'A single stock', isCorrect: false },
              { id: 'b', text: 'A global ETF', isCorrect: true }
            ]
        }]
      },
      {
        lessonId: 'l1.5',
        chapterId: 'c1',
        title: 'What is Return?',
        learningGoal: 'Classify Profit & Loss',
        xpReward: 20,
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'You buy for €100 and sell for €110. What is your return?',
            options: [
              { id: 'a', text: '10 Euro (10%)', isCorrect: true },
              { id: 'b', text: '100 Euro', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l1.6',
        chapterId: 'c1',
        title: 'Why do prices fluctuate?',
        learningGoal: 'Supply & Demand',
        xpReward: 20,
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'More people want to sell than buy. What happens?',
            options: [
              { id: 'a', text: 'The price rises', isCorrect: false },
              { id: 'b', text: 'The price falls', isCorrect: true }
            ]
        }]
      }
    ]
  },
  {
    chapterId: 'c2',
    title: 'Chapter 2: Exchanges & Trading',
    description: 'How the market works.',
    order: 2,
    lessons: [
      {
        lessonId: 'l2.1',
        chapterId: 'c2',
        title: 'What is a Stock Exchange?',
        learningGoal: 'Exchange as a marketplace',
        xpReward: 20,
        unlocksFeature: 'VENUE_TRADEGATE', // Basic exchange access
        questions: [{
            id: 'q1',
            type: QuestionType.TRUE_FALSE,
            text: 'The stock exchange is a marketplace where buyers and sellers meet.',
            options: [
              { id: 'a', text: 'True', isCorrect: true },
              { id: 'b', text: 'False', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l2.2',
        chapterId: 'c2',
        title: 'Trading Hours',
        learningGoal: 'Time affects liquidity',
        xpReward: 20,
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'When are prices on German exchanges usually the fairest?',
            options: [
              { id: 'a', text: 'In the middle of the night', isCorrect: false },
              { id: 'b', text: 'During the day when Xetra is open', isCorrect: true }
            ]
        }]
      },
      {
        lessonId: 'l2.3',
        chapterId: 'c2',
        title: 'What is Xetra?',
        learningGoal: 'Most important exchange',
        xpReward: 25,
        unlocksFeature: 'VENUE_XETRA',
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'What characterizes Xetra?',
            options: [
              { id: 'a', text: 'High liquidity & electronic trading', isCorrect: true },
              { id: 'b', text: 'You have to call there personally', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l2.4',
        chapterId: 'c2',
        title: 'What is the Spread?',
        learningGoal: 'Bid/Ask Spread',
        xpReward: 25,
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'The Spread is...',
            options: [
              { id: 'a', text: 'The difference between buy and sell price', isCorrect: true },
              { id: 'b', text: 'A bank fee', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l2.5',
        chapterId: 'c2',
        title: 'Market Order',
        learningGoal: 'Trade immediately',
        xpReward: 30,
        unlocksFeature: 'MARKET_ORDER',
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'You want to buy a stock IMMEDIATELY, regardless of price. Which order?',
            options: [
              { id: 'a', text: 'Market Order', isCorrect: true },
              { id: 'b', text: 'Limit Order', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l2.6',
        chapterId: 'c2',
        title: 'Your First Buy',
        learningGoal: 'Depot usage',
        xpReward: 50,
        questions: [{
            id: 'q1',
            type: QuestionType.TRUE_FALSE,
            text: 'After buying, the stocks are safely stored in your depot.',
            options: [
              { id: 'a', text: 'True', isCorrect: true },
              { id: 'b', text: 'False', isCorrect: false }
            ]
        }]
      }
    ]
  },
  {
    chapterId: 'c3',
    title: 'Chapter 3: Order Types & Fees',
    description: 'Control over price and costs.',
    order: 3,
    lessons: [
      {
        lessonId: 'l3.1',
        chapterId: 'c3',
        title: 'What are Trading Fees?',
        learningGoal: 'Understand costs',
        xpReward: 20,
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'What costs occur when trading?',
            options: [
              { id: 'a', text: 'Only the stock price', isCorrect: false },
              { id: 'b', text: 'Stock price + Exchange fee + Broker commission', isCorrect: true }
            ]
        }]
      },
      {
        lessonId: 'l3.2',
        chapterId: 'c3',
        title: 'Compound Effect of Costs',
        learningGoal: 'Long-term impact',
        xpReward: 25,
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'Broker A charges €5 per trade, Broker B charges €1. Does this matter long-term?',
            options: [
              { id: 'a', text: 'Yes, massively', isCorrect: true },
              { id: 'b', text: 'No, hardly', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l3.3',
        chapterId: 'c3',
        title: 'What is a Limit Order?',
        learningGoal: 'Controlled buying',
        xpReward: 30,
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'You want to pay max €100. The price is €102. What do you do?',
            options: [
              { id: 'a', text: 'Set a Limit Order at €100', isCorrect: true },
              { id: 'b', text: 'Place a Market Order', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l3.4',
        chapterId: 'c3',
        title: 'Using Limit Orders',
        learningGoal: 'Practice',
        xpReward: 35,
        unlocksFeature: 'LIMIT_ORDER',
        questions: [{
            id: 'q1',
            type: QuestionType.TRUE_FALSE,
            text: 'A Limit Order is only executed if your price is reached.',
            options: [
              { id: 'a', text: 'True', isCorrect: true },
              { id: 'b', text: 'False', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l3.5',
        chapterId: 'c3',
        title: 'Stop-Loss',
        learningGoal: 'Limiting losses',
        xpReward: 35,
        unlocksFeature: 'STOP_ORDER',
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'When do you use a Stop-Loss?',
            options: [
              { id: 'a', text: 'To limit profits', isCorrect: false },
              { id: 'b', text: 'To automatically sell if the price falls too low', isCorrect: true }
            ]
        }]
      },
      {
        lessonId: 'l3.6',
        chapterId: 'c3',
        title: 'Exchange Cost Comparison',
        learningGoal: 'Choosing a venue',
        xpReward: 40,
        unlocksFeature: 'VENUE_GETTEX',
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'Xetra has high fees, Gettex often €0. Where do you trade small amounts?',
            options: [
              { id: 'a', text: 'Gettex', isCorrect: true },
              { id: 'b', text: 'Xetra', isCorrect: false }
            ]
        }]
      }
    ]
  },
  {
    chapterId: 'c4',
    title: 'Chapter 4: Risk & Portfolio',
    description: 'Don\'t put all eggs in one basket.',
    order: 4,
    lessons: [
      {
        lessonId: 'l4.1',
        chapterId: 'c4',
        title: 'What is Diversification?',
        learningGoal: 'Spread risk',
        xpReward: 25,
        questions: [{
            id: 'q1',
            type: QuestionType.TRUE_FALSE,
            text: 'Diversification means spreading money across many different investments.',
            options: [
              { id: 'a', text: 'True', isCorrect: true },
              { id: 'b', text: 'False', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l4.2',
        chapterId: 'c4',
        title: 'Spotting Cluster Risk',
        learningGoal: 'Understand dangers',
        xpReward: 30,
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'Your portfolio is 80% one single Tech stock. Is that safe?',
            options: [
              { id: 'a', text: 'Yes, Tech always works', isCorrect: false },
              { id: 'b', text: 'No, that is a cluster risk', isCorrect: true }
            ]
        }]
      },
      {
        lessonId: 'l4.3',
        chapterId: 'c4',
        title: 'Building a Portfolio',
        learningGoal: 'Practice 5 positions',
        xpReward: 35,
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'What is a good core for a portfolio?',
            options: [
              { id: 'a', text: 'A broadly diversified World ETF', isCorrect: true },
              { id: 'b', text: 'A hot cryptocurrency', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l4.4',
        chapterId: 'c4',
        title: 'Understanding Volatility',
        learningGoal: 'Classify fluctuations',
        xpReward: 30,
        questions: [{
            id: 'q1',
            type: QuestionType.CHART,
            text: 'Look at the chart below. How would you describe the volatility of this asset?',
            chartData: [
                { label: 'Jan', value: 100 },
                { label: 'Feb', value: 150 },
                { label: 'Mar', value: 90 },
                { label: 'Apr', value: 130 },
                { label: 'May', value: 110 },
                { label: 'Jun', value: 170 },
            ],
            options: [
              { id: 'a', text: 'High Volatility', isCorrect: true },
              { id: 'b', text: 'Low Volatility (Stable)', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l4.5',
        chapterId: 'c4',
        title: 'Psychology & Emotions',
        learningGoal: 'Fear vs Greed',
        xpReward: 40,
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'Prices are panic falling. What do you do?',
            options: [
              { id: 'a', text: 'Sell everything immediately', isCorrect: false },
              { id: 'b', text: 'Stay calm and follow your plan', isCorrect: true }
            ]
        }]
      },
      {
        lessonId: 'l4.6',
        chapterId: 'c4',
        title: 'Your Balanced Depot',
        learningGoal: 'Finish Portfolio',
        xpReward: 50,
        unlocksFeature: 'MULTI_PORTFOLIO',
        questions: [{
            id: 'q1',
            type: QuestionType.TRUE_FALSE,
            text: 'A balanced depot matches your risk tolerance.',
            options: [
              { id: 'a', text: 'True', isCorrect: true },
              { id: 'b', text: 'False', isCorrect: false }
            ]
        }]
      }
    ]
  },
  {
    chapterId: 'c5',
    title: 'Chapter 5: Reality Check',
    description: 'Mastering crises and market phases.',
    order: 5,
    lessons: [
      {
        lessonId: 'l5.1',
        chapterId: 'c5',
        title: 'Bull vs. Bear Market',
        learningGoal: 'Market phases',
        xpReward: 30,
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'What is a Bear Market?',
            options: [
              { id: 'a', text: 'When prices fall for a long time', isCorrect: true },
              { id: 'b', text: 'When everything rises', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l5.2',
        chapterId: 'c5',
        title: 'What happens in a Crash?',
        learningGoal: 'Understand dynamics',
        xpReward: 35,
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'The market crashes 30%. Is this the end of the economy?',
            options: [
              { id: 'a', text: 'No, it is part of the cycle', isCorrect: true },
              { id: 'b', text: 'Yes, money is worthless', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l5.3',
        chapterId: 'c5',
        title: 'Scenario: Financial Crisis',
        learningGoal: 'Experience reality',
        xpReward: 40,
        questions: [{
            id: 'q1',
            type: QuestionType.TRUE_FALSE,
            text: 'In the 2008 financial crisis, almost all assets lost value.',
            options: [
              { id: 'a', text: 'True', isCorrect: true },
              { id: 'b', text: 'False', isCorrect: false }
            ]
        }]
      },
      {
        lessonId: 'l5.4',
        chapterId: 'c5',
        title: 'Hold or Sell?',
        learningGoal: 'Long-term thinking',
        xpReward: 45,
        questions: [{
            id: 'q1',
            type: QuestionType.DECISION,
            text: 'Who profited most after 2008?',
            options: [
              { id: 'a', text: 'Those who sold', isCorrect: false },
              { id: 'b', text: 'Those who stayed invested', isCorrect: true }
            ]
        }]
      },
      {
        lessonId: 'l5.5',
        chapterId: 'c5',
        title: 'Reflection',
        learningGoal: 'Error analysis',
        xpReward: 30,
        questions: [{
            id: 'q1',
            type: QuestionType.MULTIPLE_CHOICE,
            text: 'What is the biggest mistake when investing?',
            options: [
              { id: 'a', text: 'Buying too expensive', isCorrect: false },
              { id: 'b', text: 'Acting emotionally', isCorrect: true }
            ]
        }]
      },
      {
        lessonId: 'l5.6',
        chapterId: 'c5',
        title: 'Conclusion & Outlook',
        learningGoal: 'Ready for the future',
        xpReward: 100,
        unlocksFeature: 'ADVANCED_MODE',
        questions: [{
            id: 'q1',
            type: QuestionType.TRUE_FALSE,
            text: 'You have mastered the basics. Are you ready for the real market?',
            options: [
              { id: 'a', text: 'Yes, let\'s go!', isCorrect: true },
              { id: 'b', text: 'No', isCorrect: false }
            ]
        }]
      }
    ]
  },
  
  // --- START OF NEW CHAPTERS (6-10) ---

  {
    chapterId: 'c6',
    title: 'Chapter 6: Advanced Order Types',
    description: 'Precise trading for pros.',
    order: 6,
    lessons: [
      {
        lessonId: 'l6.1',
        chapterId: 'c6',
        title: 'Review: Trading Safely',
        learningGoal: 'Solidify basics',
        xpReward: 20,
        questions: [{
             id: 'q1',
             type: QuestionType.MATCHING,
             text: 'Match the order type to its main feature.',
             pairs: [
                 { left: 'Market Order', right: 'Fast Execution' },
                 { left: 'Limit Order', right: 'Price Guarantee' },
                 { left: 'Stop Loss', right: 'Protection' }
             ]
        }]
      },
      {
        lessonId: 'l6.2',
        chapterId: 'c6',
        title: 'Stop-Loss in Detail',
        learningGoal: 'Limit losses systematically',
        xpReward: 35,
        unlocksFeature: 'STOP_LOSS_ORDER',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTIPLE_CHOICE,
             text: 'Where is the ideal place for a Stop-Loss?',
             options: [
                 { id: 'a', text: 'Just below a support line', isCorrect: true },
                 { id: 'b', text: 'Exactly at purchase price', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l6.3',
        chapterId: 'c6',
        title: 'Stop-Limit – Control over Panic',
        learningGoal: 'Stop vs. Stop-Limit',
        xpReward: 40,
        unlocksFeature: 'STOP_LIMIT_ORDER',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'The price crashes extremely fast. Which order guarantees a minimum sell price?',
             options: [
                 { id: 'a', text: 'Stop-Loss (Market)', isCorrect: false },
                 { id: 'b', text: 'Stop-Limit', isCorrect: true, feedback: 'Correct, but beware: If price gaps below, you won\'t sell at all.' }
             ]
        }]
      },
      {
        lessonId: 'l6.4',
        chapterId: 'c6',
        title: 'Exchange: Frankfurt',
        learningGoal: 'Understand regional exchanges',
        xpReward: 30,
        unlocksFeature: 'VENUE_FRANKFURT',
        questions: [{
             id: 'q1',
             type: QuestionType.TRUE_FALSE,
             text: 'The Frankfurt Stock Exchange often offers specialist trading helping with illiquid stocks.',
             options: [
                 { id: 'a', text: 'True', isCorrect: true },
                 { id: 'b', text: 'False', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l6.5',
        chapterId: 'c6',
        title: 'Exchange: Tradegate',
        learningGoal: 'OTC Trading',
        xpReward: 30,
        unlocksFeature: 'VENUE_TRADEGATE',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTIPLE_CHOICE,
             text: 'What is the main advantage of Tradegate?',
             options: [
                 { id: 'a', text: 'Long trading hours (8am-10pm) and no broker fee', isCorrect: true },
                 { id: 'b', text: 'It is the oldest exchange in the world', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l6.6',
        chapterId: 'c6',
        title: 'Trading Hours & Liquidity',
        learningGoal: 'Identify timing risks',
        xpReward: 30,
        unlocksFeature: 'EXTENDED_TRADING_HOURS_VIEW',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'You trade at 9:55 PM. What must you watch out for?',
             options: [
                 { id: 'a', text: 'The Spread (price gap) is often higher', isCorrect: true },
                 { id: 'b', text: 'There are discounts in the evening', isCorrect: false }
             ]
        }]
      }
    ]
  },
  {
    chapterId: 'c7',
    title: 'Chapter 7: Portfolio Management',
    description: 'Strategy and Structure.',
    order: 7,
    lessons: [
      {
        lessonId: 'l7.1',
        chapterId: 'c7',
        title: 'Portfolio Weighting',
        learningGoal: 'Percentage allocation',
        xpReward: 30,
        unlocksFeature: 'PORTFOLIO_WEIGHT_VIEW',
        questions: [{
             id: 'q1',
             type: QuestionType.TRUE_FALSE,
             text: 'It doesn\'t matter if a position is 1% or 50% of your depot.',
             options: [
                 { id: 'a', text: 'False', isCorrect: true },
                 { id: 'b', text: 'True', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l7.2',
        chapterId: 'c7',
        title: 'Rebalancing – Why and When?',
        learningGoal: 'Restore target weight',
        xpReward: 35,
        unlocksFeature: 'REBALANCING_HINTS',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTIPLE_CHOICE,
             text: 'What is Rebalancing?',
             options: [
                 { id: 'a', text: 'Selling winners to restore original weighting', isCorrect: true },
                 { id: 'b', text: 'Selling everything and starting over', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l7.3',
        chapterId: 'c7',
        title: 'Applying Rebalancing',
        learningGoal: 'Practice',
        xpReward: 40,
        unlocksFeature: 'REBALANCING_ACTION',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'Your stock quota rose from 50% to 70%. What do you do?',
             options: [
                 { id: 'a', text: 'Sell stocks or buy bonds', isCorrect: true },
                 { id: 'b', text: 'Buy even more stocks', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l7.4',
        chapterId: 'c7',
        title: 'Understanding Cash Ratio',
        learningGoal: 'Cash as stability',
        xpReward: 25,
        unlocksFeature: 'CASH_RATIO_DISPLAY',
        questions: [{
             id: 'q1',
             type: QuestionType.TRUE_FALSE,
             text: 'Cash in the depot yields no return but lowers overall risk.',
             options: [
                 { id: 'a', text: 'True', isCorrect: true },
                 { id: 'b', text: 'False', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l7.5',
        chapterId: 'c7',
        title: 'Using Multiple Portfolios',
        learningGoal: 'Separate strategies',
        xpReward: 50,
        unlocksFeature: 'MULTI_PORTFOLIO',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'Why do pros use multiple depots?',
             options: [
                 { id: 'a', text: 'To separate long-term investments from speculation', isCorrect: true },
                 { id: 'b', text: 'Because they want to lose track', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l7.6',
        chapterId: 'c7',
        title: 'Comparing Portfolios',
        learningGoal: 'Evaluate performance',
        xpReward: 40,
        unlocksFeature: 'PORTFOLIO_COMPARISON',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTIPLE_CHOICE,
             text: 'Which portfolio is better: 10% return with high risk or 8% with low risk?',
             options: [
                 { id: 'a', text: 'Depends on your strategy', isCorrect: true },
                 { id: 'b', text: 'Always the 10%', isCorrect: false }
             ]
        }]
      }
    ]
  },
  {
    chapterId: 'c8',
    title: 'Chapter 8: Risk & Analysis',
    description: 'Understanding the numbers.',
    order: 8,
    lessons: [
      {
        lessonId: 'l8.1',
        chapterId: 'c8',
        title: 'Measuring Volatility',
        learningGoal: 'Quantify fluctuations',
        xpReward: 30,
        unlocksFeature: 'VOLATILITY_METRIC',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTI_SELECT,
             text: 'Select ALL valid ways to measure risk.',
             options: [
                 { id: 'a', text: 'Volatility', isCorrect: true },
                 { id: 'b', text: 'Max Drawdown', isCorrect: true },
                 { id: 'c', text: 'High Stock Price', isCorrect: false },
                 { id: 'd', text: 'Beta', isCorrect: true }
             ]
        }]
      },
      {
        lessonId: 'l8.2',
        chapterId: 'c8',
        title: 'Understanding Drawdown',
        learningGoal: 'Recognize loss phases',
        xpReward: 35,
        unlocksFeature: 'DRAWDOWN_VIEW',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTIPLE_CHOICE,
             text: 'What is a Drawdown?',
             options: [
                 { id: 'a', text: 'The loss from the last peak', isCorrect: true },
                 { id: 'b', text: 'A stock market painter', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l8.3',
        chapterId: 'c8',
        title: 'Maximum Drawdown',
        learningGoal: 'Extreme risks',
        xpReward: 40,
        unlocksFeature: 'MAX_DRAWDOWN',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'Fund A had Max Drawdown -20%, Fund B -50%. Which is less stressful?',
             options: [
                 { id: 'a', text: 'Fund A', isCorrect: true },
                 { id: 'b', text: 'Fund B', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l8.4',
        chapterId: 'c8',
        title: 'Risk vs. Return',
        learningGoal: 'Understand the ratio',
        xpReward: 45,
        unlocksFeature: 'RISK_RETURN_CHART',
        questions: [{
             id: 'q1',
             type: QuestionType.TRUE_FALSE,
             text: 'Higher return usually requires taking higher risks.',
             options: [
                 { id: 'a', text: 'True', isCorrect: true },
                 { id: 'b', text: 'False', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l8.5',
        chapterId: 'c8',
        title: 'Key Metrics Overview',
        learningGoal: 'Overall evaluation',
        xpReward: 50,
        unlocksFeature: 'PERFORMANCE_DASHBOARD',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTIPLE_CHOICE,
             text: 'Why is looking at return alone not enough?',
             options: [
                 { id: 'a', text: 'Because it says nothing about the risk taken', isCorrect: true },
                 { id: 'b', text: 'Because it is boring', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l8.6',
        chapterId: 'c8',
        title: 'Error Analysis',
        learningGoal: 'Learning from decisions',
        xpReward: 30,
        unlocksFeature: 'DECISION_REVIEW',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'A trade was negative. What do you do?',
             options: [
                 { id: 'a', text: 'Analyze if the thesis was wrong', isCorrect: true },
                 { id: 'b', text: 'Forget it immediately', isCorrect: false }
             ]
        }]
      }
    ]
  },
  {
    chapterId: 'c9',
    title: 'Chapter 9: Macroeconomics',
    description: 'Understanding the big picture.',
    order: 9,
    lessons: [
      {
        lessonId: 'l9.1',
        chapterId: 'c9',
        title: 'Inflation and Stocks',
        learningGoal: 'Purchasing power & profits',
        xpReward: 35,
        unlocksFeature: 'MACRO_INFLATION_LAYER',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTIPLE_CHOICE,
             text: 'How do you traditionally protect against inflation?',
             options: [
                 { id: 'a', text: 'Through real assets like stocks or real estate', isCorrect: true },
                 { id: 'b', text: 'By keeping cash under the pillow', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l9.2',
        chapterId: 'c9',
        title: 'Interest Rates & Valuation',
        learningGoal: 'Discounting',
        xpReward: 40,
        unlocksFeature: 'INTEREST_RATE_LAYER',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'The central bank raises interest rates sharply. What often happens to Tech stocks?',
             options: [
                 { id: 'a', text: 'They fall because future profits are worth less', isCorrect: true },
                 { id: 'b', text: 'They always rise', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l9.3',
        chapterId: 'c9',
        title: 'Spotting a Recession',
        learningGoal: 'Leading indicators',
        xpReward: 40,
        unlocksFeature: 'ECONOMIC_INDICATORS',
        questions: [{
             id: 'q1',
             type: QuestionType.TRUE_FALSE,
             text: 'An inverted yield curve is considered a recession signal.',
             options: [
                 { id: 'a', text: 'True', isCorrect: true },
                 { id: 'b', text: 'False', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l9.4',
        chapterId: 'c9',
        title: 'Defensive vs. Cyclical',
        learningGoal: 'Sector behavior',
        xpReward: 35,
        unlocksFeature: 'SECTOR_FILTER',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTIPLE_CHOICE,
             text: 'Which stocks are often more stable in a recession?',
             options: [
                 { id: 'a', text: 'Consumer staples (Food, Hygiene)', isCorrect: true },
                 { id: 'b', text: 'Luxury cars', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l9.5',
        chapterId: 'c9',
        title: 'Scenario: Inflation',
        learningGoal: 'Application',
        xpReward: 50,
        unlocksFeature: 'HISTORICAL_MACRO_SCENARIOS',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'In the 1970s, inflation was extremely high. What performed well?',
             options: [
                 { id: 'a', text: 'Commodities and Gold', isCorrect: true },
                 { id: 'b', text: 'Government Bonds', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l9.6',
        chapterId: 'c9',
        title: 'Adjusting Portfolio',
        learningGoal: 'Reacting to macro',
        xpReward: 45,
        unlocksFeature: 'MACRO_REBALANCE_MODE',
        questions: [{
             id: 'q1',
             type: QuestionType.TRUE_FALSE,
             text: 'You should adjust your portfolio to the news every day.',
             options: [
                 { id: 'a', text: 'False (Back and forth empties pockets)', isCorrect: true },
                 { id: 'b', text: 'True', isCorrect: false }
             ]
        }]
      }
    ]
  },
  {
    chapterId: 'c10',
    title: 'Chapter 10: Pro Mode',
    description: 'The path to mastery.',
    order: 10,
    lessons: [
      {
        lessonId: 'l10.1',
        chapterId: 'c10',
        title: 'Long-term Strategies',
        learningGoal: 'Time as an advantage',
        xpReward: 40,
        unlocksFeature: 'LONG_TERM_VIEW',
        questions: [{
             id: 'q1',
             type: QuestionType.TRUE_FALSE,
             text: 'Over 15 years, the global stock market has almost never made a loss.',
             options: [
                 { id: 'a', text: 'True', isCorrect: true },
                 { id: 'b', text: 'False', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l10.2',
        chapterId: 'c10',
        title: 'Dividends & Distributions',
        learningGoal: 'Income strategies',
        xpReward: 40,
        unlocksFeature: 'DIVIDEND_TRACKING',
        questions: [{
             id: 'q1',
             type: QuestionType.MULTIPLE_CHOICE,
             text: 'What is a dividend?',
             options: [
                 { id: 'a', text: 'A profit distribution to shareholders', isCorrect: true },
                 { id: 'b', text: 'A fine', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l10.3',
        chapterId: 'c10',
        title: 'Taxes (Simulated)',
        learningGoal: 'Net return',
        xpReward: 35,
        unlocksFeature: 'TAX_SIMULATION',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'You make €1000 profit. Is it all yours?',
             options: [
                 { id: 'a', text: 'No, capital gains tax is deducted', isCorrect: true },
                 { id: 'b', text: 'Yes, the stock market is tax-free', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l10.4',
        chapterId: 'c10',
        title: 'Stress Scenario',
        learningGoal: 'Pressure decision',
        xpReward: 50,
        unlocksFeature: 'STRESS_TEST_MODE',
        questions: [{
             id: 'q1',
             type: QuestionType.TRUE_FALSE,
             text: 'A stress test simulates how your depot would look in a -40% crash.',
             options: [
                 { id: 'a', text: 'True', isCorrect: true },
                 { id: 'b', text: 'False', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l10.5',
        chapterId: 'c10',
        title: 'Defining Strategy',
        learningGoal: 'Systematic approach',
        xpReward: 60,
        unlocksFeature: 'STRATEGY_TEMPLATE',
        questions: [{
             id: 'q1',
             type: QuestionType.DECISION,
             text: 'Why do you need a written strategy?',
             options: [
                 { id: 'a', text: 'To remain rational in crises', isCorrect: true },
                 { id: 'b', text: 'For the tax office', isCorrect: false }
             ]
        }]
      },
      {
        lessonId: 'l10.6',
        chapterId: 'c10',
        title: 'Conclusion – Pro Status',
        learningGoal: 'Summary',
        xpReward: 200,
        unlocksFeature: 'ALL_FEATURES_UNLOCKED',
        questions: [{
             id: 'q1',
             type: QuestionType.TRUE_FALSE,
             text: 'You have mastered all lessons. Do you feel ready?',
             options: [
                 { id: 'a', text: 'Yes, I am an Investor!', isCorrect: true },
                 { id: 'b', text: 'Not yet', isCorrect: false }
             ]
        }]
      }
    ]
  }
];

export const SCENARIOS: Scenario[] = [
  {
    id: 's1',
    title: 'The 2008 Housing Crisis',
    year: '2008',
    description: 'Banks are failing. Panic is everywhere.',
    difficulty: 'Hard',
    isPremium: false,
    initialMarketTrend: 'Crash'
  },
  {
    id: 's2',
    title: 'The Dotcom Bubble',
    year: '2000',
    description: 'Tech stocks are skyrocketing with no profits.',
    difficulty: 'Medium',
    isPremium: true,
    initialMarketTrend: 'Bull'
  }
];
