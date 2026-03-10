
export enum AnalysisStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface ImageFile {
  file?: File;
  name: string;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

export interface VolumeNode {
  price: number;
  volume: number;
  buy_volume: number;
  sell_volume: number;
  is_poc: boolean;
}

export interface VolumeProfileData {
  nodes: VolumeNode[];
  poc_price: number;
  value_area_high: number;
  value_area_low: number;
}

export interface MomentumMetrics {
  hma_alignment: 'Bullish' | 'Bearish' | 'Neutral';
  gex_change_rate: string;
  momentum_score: number; // 0-100
  counter_move_risk: 'Low' | 'Medium' | 'High' | 'Extreme';
  vwap_alignment: 'Above' | 'Below' | 'At';
  poc_alignment: 'Above' | 'Below' | 'At';
  liquidity_trap: boolean;
  market_tide: 'Extreme Long' | 'Extreme Short' | 'Stable' | 'Exhausted';
  iv_delta: string; 
  divergence_alert: boolean;
  delta_flow_intensity: 'Neutral' | 'Active' | 'Strong' | 'Extreme';
}

export interface IronRuleCheck {
  env_bias: 'Pass' | 'Fail';
  gamma_alignment: 'Pass' | 'Fail';
  wall_respect: 'Pass' | 'Fail';
  liquidity_check: 'Pass' | 'Fail';
  violation_desc?: string;
}

export interface RiskProtocol {
  protocol_name?: string;
  action_level?: 'Monitor' | 'Hedge' | 'Exit' | 'Aggressive';
  desc?: string;
  type?: string;
  trigger_level?: string;
  description?: string;
}

export interface CounterMoveLogic {
  trap_detected: boolean;
  trap_type: string;
  mm_intent: string;
}

export interface AntiHarvestAlert {
  triggered: boolean;
  severity: 'Low' | 'Medium' | 'High' | 'Extreme';
  conditions: string[]; // e.g., ["Order book imbalance", "Large dark pool prints"]
  mm_counter_strategies: string[];
  logic_desc: string;
}

export interface StructuredAnalysisData {
  spot_price?: string;
  zero_gamma?: string;
  call_wall?: string;
  put_wall?: string;
  drive_point?: string;
  flip_point?: string;
  king_confluence?: string;
  current_phase?: 'Entry (Drive)' | 'Holding (Gap)' | 'Target (Wall)' | 'Reverse (Flip)';
  iron_rule_check?: IronRuleCheck;
  risk_protocols?: RiskProtocol[];
  counter_move_logic?: CounterMoveLogic;
  liquidity_regime?: 'Normal' | 'Low';
  momentum_engine?: MomentumMetrics;
  volume_profile?: VolumeProfileData;
  contrarian_status?: 'NORMAL' | 'SQUEEZE RISK' | 'TRAP DETECTED';
  delta_flow_snapshot?: {
    m1: string;
    m3: string;
    m5: string;
    m15: string;
  };
  market_tone?: string;
  anti_harvest_alert?: AntiHarvestAlert;
  gamma_drive_zone?: {
    start_price: number;
    end_price: number;
    intensity: 'Low' | 'Medium' | 'High' | 'Extreme';
    description: string;
  };
  strategies?: Strategy[];
  visual_k_trend?: string;
}

export interface Strategy {
  name: string;
  risk_profile: 'Aggressive' | 'Conservative';
  structure: string;
  entry: string;
  tp: string;
  sl: string;
  reasoning: string;
}

export interface DatabaseRecord {
  id: string;
  timestamp: number;
  spot_price: string;
  king_strike: string;
  zero_gamma: string;
  market_tone: string;
  tide_sentiment: string;
  report_summary: string;
}

export type ReportLanguage = 'zh-TW' | 'zh-CN' | 'en' | 'es' | 'ja' | 'ko';
export type AppTheme = 'tactical' | 'cyber' | 'emerald';

export const LANGUAGE_LABELS: Record<ReportLanguage, string> = {
  'zh-TW': '繁體中文',
  'zh-CN': '中文 (简体)',
  'en': 'English',
  'es': 'Español',
  'ja': '日本語',
  'ko': '韓國語'
};

export interface DiscordConfig {
  webhookUrl: string;
  autoPushWebhook: boolean;
}

export interface DiscordMessage {
  id: string;
  content: string;
  author: {
    username: string;
    id: string;
  };
  timestamp: string;
}
