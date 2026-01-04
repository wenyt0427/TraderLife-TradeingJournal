export type TradeSide = 'LONG' | 'SHORT';
export type AppMode = 'JOURNAL' | 'BACKTEST' | 'STRATEGY';
export type TradeStatus = 'OPEN' | 'CLOSED';
export type UserRole = 'USER' | 'ADMIN' | 'SUPER_ADMIN';
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'BLOCKED';
export type Language = 'zh-TW' | 'en' | 'id';

export interface Viewport {
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  w: number; // percentage 0-100
  h: number; // percentage 0-100
}

export interface Annotation {
  id: string;
  type: 'brush' | 'arrow' | 'rect' | 'text' | 'line' | 'eraser';
  points?: { x: number; y: number }[]; // percentage 0-100
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  text?: string;
  color: string;
  width: number;
  rotation?: number;
}

export interface TradeImage {
  data: string; // base64
  description?: string;
  viewport?: Viewport;
  annotations?: Annotation[];
}

export interface Trade {
  id: string;
  date: string; // ISO string
  symbol: string;
  side: TradeSide;
  strategy: string;
  session?: string;
  pnl: number;
  rrRatio: number;
  images: TradeImage[];
  notes: string;
  tags: string[];
  status?: TradeStatus;
  updatedAt?: string; // Added for sync conflict resolution
  mode: AppMode;
}

export interface Strategy {
  id: string;
  name: string;
  coreLogic: string;
  entryRules: string;
  exitRules: string;
  environment: string;
  images: TradeImage[];
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  expiryDate: string | null; // ISO string or null for infinite
  createdAt: string;
  lastLogin: string;
  isApproved: boolean;
  lastSyncedAt?: string; // Added for sync status
}

export interface DiscountCode {
  id?: string;
  code: string;
  type: 'AUTH' | 'ADMIN';
  duration: string; // 可以是 "INFINITE" 或 具體數字天數 (如 "30")
  isActive: boolean;
  createdAt: string;
}

export interface DayStats {
  date: string;
  totalPnl: number;
  totalRr: number;
  tradeCount: number;
  openTradeCount: number;
  symbols: Set<string>;
}

export interface MonthStats {
  totalPnl: number;
  winRate: number;
  tradeCount: number;
  profitFactor: number;
  avgRr: number;
}

export type PnlDisplayMode = 'ABBREVIATED' | 'EXACT';
export type TimePrecisionMode = 'DATE_ONLY' | 'DATE_TIME';
export type CalendarLayout = 'GRID' | 'STRIP';

export interface UserSettings {
  frequentSymbols: string[];
  frequentRrRatios: number[];
  frequentTags: string[];
  frequentSessions: string[];
  pnlDisplayMode: PnlDisplayMode;
  defaultTimePrecision: TimePrecisionMode;
  lastSyncedAt?: string;
  cloudUsedSize?: string;
  cloudLimitSize?: string;
  cloudTradeCount?: number;
  autoSyncInterval?: number; // seconds, 0 = manual
  language: Language;
}

export type SyncStatus = 'IDLE' | 'SYNCING' | 'SUCCESS' | 'ERROR' | 'UNAUTHORIZED';

export interface SyncProgress {
  percentage: number;
  message: string;
}

export type ViewType = 'CALENDAR' | 'CATEGORIES' | 'ANALYTICS' | 'SETTINGS' | 'ADMIN_PANEL';