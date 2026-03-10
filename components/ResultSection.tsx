
import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { Activity, Zap, Loader2, ShieldCheck, Command, RefreshCw, Volume2, BrainCircuit, Timer, Swords, Briefcase, Fingerprint, AlertCircle, CheckCircle2, ShieldAlert, Crosshair, Search, ShieldX, Flame, Clock } from 'lucide-react';
import { AnalysisStatus, StructuredAnalysisData, ImageFile, Strategy, IronRuleCheck, RiskProtocol, CounterMoveLogic, AntiHarvestAlert } from '../types';
import { speakReport } from '../services/ttsService';
import VolumeProfileChart from './VolumeProfileChart';

interface ResultSectionProps {
  status: AnalysisStatus;
  result: string | null;
  structuredData: StructuredAnalysisData | null;
  error: string | null;
  activeImage: ImageFile | null;
  fontSize?: number;
  onReset?: () => void;
  onAnalyze?: () => void;
  isAnalyzing?: boolean;
  countdown?: number | null;
}

/**
 * 安全渲染組件
 */
const SafeRender: React.FC<{ content: any; fallback?: string }> = ({ content, fallback = "" }) => {
  if (content === null || content === undefined) return <>{fallback}</>;
  if (typeof content === 'string' || typeof content === 'number') return <>{content}</>;
  if (typeof content === 'object') {
    try {
      if (content.description) return <>{String(content.description)}</>;
      if (content.desc) return <>{String(content.desc)}</>;
      if (content.text) return <>{String(content.text)}</>;
      return <>{JSON.stringify(content)}</>;
    } catch (e) {
      return <>{fallback}</>;
    }
  }
  return <>{String(content)}</>;
};

const MarketIndicators: React.FC<{ tone?: any; alert?: AntiHarvestAlert; contrarian?: string; liquidity?: string }> = ({ tone, alert, contrarian, liquidity }) => {
  if (!tone && !alert && !liquidity) return null;
  const toneStr = String(tone || "");
  const isBullish = toneStr.includes('Bullish');
  const isBearish = toneStr.includes('Bearish');
  const isSqueeze = contrarian === 'SQUEEZE RISK' || contrarian === 'TRAP DETECTED';
  const isLowLiq = liquidity === 'Low';

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      {tone && (
        <div className={`p-6 rounded-[2rem] border-2 flex items-center justify-between bg-black/40 ${
          isBullish ? 'border-terminal-success/30 text-terminal-success shadow-glow-blue/10' :
          isBearish ? 'border-terminal-danger/30 text-terminal-danger shadow-glow-red/10' :
          'border-terminal-muted/30 text-terminal-muted'
        }`}>
          <div className="flex items-center gap-4">
            <Activity className={`w-8 h-8 ${isBullish || isBearish ? 'animate-pulse' : ''}`} />
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-60">市場基調 (Market Tone)</p>
              <p className="text-2xl font-black uppercase tracking-tighter"><SafeRender content={tone} /></p>
            </div>
          </div>
        </div>
      )}
      
      <div className={`p-6 rounded-[2rem] border-2 flex items-center justify-between bg-black/40 ${
        isSqueeze ? 'border-terminal-danger text-terminal-danger animate-pulse shadow-glow-red' : 'border-white/10 text-terminal-muted'
      }`}>
        <div className="flex items-center gap-4">
          <Flame className="w-8 h-8" />
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">反向警告 (Contrarian Status)</p>
            <p className="text-2xl font-black uppercase tracking-tighter">{contrarian || 'NORMAL'}</p>
          </div>
        </div>
      </div>

      <div className={`p-6 rounded-[2rem] border-2 flex items-center justify-between bg-black/40 ${
        isLowLiq ? 'border-terminal-gold text-terminal-gold shadow-glow-gold/20' : 'border-white/10 text-terminal-muted'
      }`}>
        <div className="flex items-center gap-4">
          <Timer className="w-8 h-8" />
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">流動性狀態 (Liquidity)</p>
            <p className="text-2xl font-black uppercase tracking-tighter">{liquidity || 'NORMAL'}</p>
          </div>
        </div>
      </div>

      {alert && (
        <div className={`p-6 rounded-[2rem] border-2 flex items-center gap-4 shadow-inner ${
          alert.triggered ? 'border-terminal-danger bg-terminal-danger/10 text-terminal-danger animate-pulse' : 'border-terminal-gold/30 bg-terminal-gold/5 text-terminal-gold'
        }`}>
          <ShieldAlert className={`w-8 h-8 shrink-0 ${alert.triggered ? 'animate-bounce' : ''}`} />
          <div className="flex-1">
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">反收割警報 (Anti-Harvest Alert)</p>
            <p className="text-sm font-black uppercase tracking-tighter">
              {alert.triggered ? `TRIGGERED: ${alert.severity}` : 'NORMAL'}
            </p>
            {alert.triggered && (
              <div className="mt-2 space-y-1">
                <p className="text-[9px] font-bold opacity-80 leading-tight">{alert.logic_desc}</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {alert.conditions?.map((c, i) => (
                    <span key={i} className="px-1.5 py-0.5 bg-black/40 rounded text-[8px] font-black border border-white/10">{c}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const KeyMetrics: React.FC<{ data: StructuredAnalysisData }> = ({ data }) => {
  const metrics = [
    { label: 'Spot Price', value: data.spot_price, icon: <Crosshair className="w-5 h-5" />, color: 'text-white' },
    { label: 'Zero Gamma', value: data.zero_gamma, icon: <Zap className="w-5 h-5" />, color: 'text-terminal-gold' },
    { label: 'Drive Point', value: data.drive_point, icon: <Activity className="w-5 h-5" />, color: 'text-terminal-accent' },
    { label: 'Call Wall', value: data.call_wall, icon: <ShieldCheck className="w-5 h-5" />, color: 'text-terminal-cyan' },
    { label: 'Put Wall', value: data.put_wall, icon: <ShieldAlert className="w-5 h-5" />, color: 'text-terminal-danger' },
    { label: 'Flip Point', value: data.flip_point, icon: <RefreshCw className="w-5 h-5" />, color: 'text-terminal-muted' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
      {metrics.map((m, i) => (
        <div key={i} className="p-5 bg-black/40 border-2 border-white/10 rounded-3xl flex flex-col items-center justify-center text-center group hover:border-terminal-accent/40 transition-all shadow-xl">
          <div className={`mb-2 opacity-60 group-hover:opacity-100 transition-opacity ${m.color}`}>
            {m.icon}
          </div>
          <p className="text-[9px] font-black text-terminal-muted uppercase tracking-[0.2em] mb-1">{m.label}</p>
          <p className={`text-xl font-black tracking-tighter ${m.color}`}>
            {m.value || '---'}
          </p>
        </div>
      ))}
    </div>
  );
};

const StrategyCard: React.FC<{ strategy: Strategy }> = ({ strategy }) => {
  const isAggressive = strategy.risk_profile === 'Aggressive';
  return (
    <div className={`relative p-8 rounded-[2.5rem] border-2 bg-black/40 overflow-hidden group transition-all ${isAggressive ? 'border-terminal-danger/30 hover:border-terminal-danger shadow-glow-red/20' : 'border-terminal-success/30 hover:border-terminal-success shadow-glow-blue/20'}`}>
      <div className={`absolute top-0 right-0 px-6 py-2 rounded-bl-2xl font-black text-[10px] uppercase tracking-widest ${isAggressive ? 'bg-terminal-danger text-white' : 'bg-terminal-success text-black'}`}>
        {isAggressive ? '激進型' : '保守型'}
      </div>
      <div className="flex items-center gap-4 mb-6">
         <div className={`p-3 rounded-xl ${isAggressive ? 'bg-terminal-danger/10 text-terminal-danger' : 'bg-terminal-success/10 text-terminal-success'}`}>
            {isAggressive ? <Swords className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
         </div>
         <h5 className="text-xl font-black text-white uppercase tracking-tighter">
            <SafeRender content={strategy.name} />
         </h5>
      </div>
      <div className="space-y-4 mb-8">
         <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
               <p className="text-[10px] font-black text-terminal-muted uppercase opacity-40">結構</p>
               <p className="text-sm font-bold text-white uppercase"><SafeRender content={strategy.structure} /></p>
            </div>
            <div className="space-y-1">
               <p className="text-[10px] font-black text-terminal-muted uppercase opacity-40">入口</p>
               <p className="text-sm font-mono font-black text-terminal-cyan"><SafeRender content={strategy.entry} /></p>
            </div>
         </div>
         <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
               <p className="text-[10px] font-black text-terminal-muted uppercase opacity-40">止盈位</p>
               <p className="text-sm font-mono font-black text-terminal-success"><SafeRender content={strategy.tp} /></p>
            </div>
            <div className="space-y-1">
               <p className="text-[10px] font-black text-terminal-muted uppercase opacity-40">止損位</p>
               <p className="text-sm font-mono font-black text-terminal-danger"><SafeRender content={strategy.sl} /></p>
            </div>
         </div>
      </div>
      <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
         <p className="text-[10px] font-black text-terminal-gold uppercase tracking-widest mb-2 flex items-center gap-2">
            <Briefcase className="w-3 h-3" /> 執行邏輯
         </p>
         <p className="text-xs text-white/70 leading-relaxed font-medium"><SafeRender content={strategy.reasoning} /></p>
      </div>
    </div>
  );
};

const RiskProtocolDisplay: React.FC<{ protocols?: RiskProtocol[] }> = ({ protocols }) => {
  if (!protocols || !Array.isArray(protocols) || protocols.length === 0) return null;
  return (
    <div className="p-8 bg-black/60 border border-terminal-gold/20 rounded-[2.5rem] space-y-6">
      <div className="flex items-center gap-3">
        <ShieldAlert className="w-6 h-6 text-terminal-gold" />
        <h3 className="text-xl font-black text-white uppercase tracking-tighter">風險管理協議</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {protocols.map((p, i) => {
          const name = p.protocol_name || p.type || `協定 ${i + 1}`;
          const level = p.action_level || p.trigger_level || "Monitor";
          const description = p.desc || p.description || "";
          const isHighRisk = String(level).includes('Exit') || String(level).includes('Hedge');
          
          return (
            <div key={i} className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-terminal-gold uppercase tracking-widest">
                  <SafeRender content={name} />
                </span>
                <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                  isHighRisk ? 'bg-terminal-danger text-white' : 'bg-terminal-success text-black'
                }`}>
                  <SafeRender content={level} />
                </span>
              </div>
              <p className="text-xs text-white/60 font-medium"><SafeRender content={description} /></p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const CounterMoveDisplay: React.FC<{ logic?: CounterMoveLogic }> = ({ logic }) => {
  if (!logic) return null;
  return (
    <div className="p-8 bg-terminal-cyan/5 border border-terminal-cyan/20 rounded-[2.5rem] flex items-center justify-between">
      <div className="flex items-center gap-6">
        <div className={`p-4 rounded-2xl ${logic.trap_detected ? 'bg-terminal-danger/20 text-terminal-danger animate-pulse' : 'bg-terminal-cyan/20 text-terminal-cyan'}`}>
          {logic.trap_detected ? <ShieldX className="w-8 h-8" /> : <Search className="w-8 h-8" />}
        </div>
        <div>
          <h3 className="text-xl font-black text-white uppercase tracking-tighter">
            {logic.trap_detected ? <><SafeRender content="偵測到做市商陷阱：" /><SafeRender content={logic.trap_type} /></> : '未偵測到明顯陷阱'}
          </h3>
          <p className="text-xs text-terminal-cyan font-bold uppercase tracking-widest mt-1">
            做市商意圖分析：<SafeRender content={logic.mm_intent} />
          </p>
        </div>
      </div>
      <div className="hidden lg:block">
        <Crosshair className="w-12 h-12 text-white/10" />
      </div>
    </div>
  );
};

const IronRuleCompliance: React.FC<{ check?: IronRuleCheck }> = ({ check }) => {
  if (!check) return null;
  const items = [
    { label: '環境優先', status: check.env_bias },
    { label: '正 Gamma 禁令', status: check.gamma_alignment },
    { label: '主牆尊重', status: check.wall_respect },
    { label: '流動性修正', status: check.liquidity_check },
  ];

  return (
    <div className="p-8 bg-black/60 border border-white/10 rounded-[2.5rem] space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Fingerprint className="w-6 h-6 text-terminal-accent" />
          <h3 className="text-xl font-black text-white uppercase tracking-tighter">實戰鐵律檢核</h3>
        </div>
        <div className="flex items-center gap-2">
           <span className="w-2 h-2 rounded-full bg-terminal-success animate-pulse"></span>
           <span className="text-[10px] font-black text-terminal-success uppercase tracking-widest">系統鎖定</span>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((item, i) => (
          <div key={i} className={`p-4 rounded-2xl border flex items-center justify-between ${item.status === 'Pass' ? 'bg-terminal-success/5 border-terminal-success/20' : 'bg-terminal-danger/5 border-terminal-danger/20'}`}>
            <span className="text-[10px] font-black text-white uppercase tracking-widest">{item.label}</span>
            {item.status === 'Pass' ? <CheckCircle2 className="w-5 h-5 text-terminal-success" /> : <AlertCircle className="w-5 h-5 text-terminal-danger" />}
          </div>
        ))}
      </div>
    </div>
  );
};

const ResultSection: React.FC<ResultSectionProps> = ({ 
  status, result, structuredData, fontSize, onReset, countdown
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isTTSPreparing, setIsTTSPreparing] = useState(false);
  const stopSpeechRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (status === AnalysisStatus.SUCCESS && result && !isSpeaking && !isTTSPreparing) { handleToggleSpeech(); }
  }, [status, result]);

  const handleToggleSpeech = async () => {
    if (isSpeaking || isTTSPreparing) { handleStopSpeech(); return; }
    if (!result) return;
    try {
      setIsTTSPreparing(true);
      const stopFn = await speakReport(result, () => { setIsSpeaking(true); setIsTTSPreparing(false); }, () => { setIsSpeaking(false); setIsTTSPreparing(false); stopSpeechRef.current = null; });
      stopSpeechRef.current = stopFn;
    } catch (err) { setIsSpeaking(false); setIsTTSPreparing(false); }
  };

  const handleStopSpeech = () => {
    if (stopSpeechRef.current) { stopSpeechRef.current(); stopSpeechRef.current = null; }
    setIsSpeaking(false); setIsTTSPreparing(false);
  };

  const momentum = structuredData?.momentum_engine;
  const strategies = structuredData?.strategies || [];
  const currentPhase = structuredData?.current_phase;

  return (
    <div className="flex flex-col h-full bg-terminal-panel rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl relative">
      {status === AnalysisStatus.SUCCESS && (
        <div className={`py-2 px-8 flex items-center justify-center gap-6 overflow-hidden z-20 transition-colors ${momentum?.divergence_alert || momentum?.delta_flow_intensity === 'Extreme' ? 'bg-terminal-danger shadow-glow-red animate-pulse' : 'bg-terminal-accent shadow-glow-blue'}`}>
          <span className="text-black font-black text-sm tracking-[0.2em] whitespace-nowrap uppercase">
            {currentPhase ? `📍 階段：${currentPhase} | 實時 GEX 戰略決策中 📍` : '指令鏈路已啟動：實時 0DTE GEX 計算模式。'}
          </span>
        </div>
      )}

      <div className="px-8 py-5 border-b border-white/5 flex items-center justify-between bg-black/40">
        <div className="flex items-center gap-4">
          <div className="p-2.5 bg-terminal-accent/20 rounded-xl border border-terminal-accent/30">
            <BrainCircuit className="w-6 h-6 text-terminal-accent" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-base font-black text-white uppercase tracking-wider">AOHC ALPHA 2.5 // 戰略終端</span>
              {isSpeaking && <span className="flex items-center gap-1.5 px-3 py-1 bg-terminal-cyan text-black text-[10px] font-black rounded-lg animate-pulse shadow-glow-blue"><Volume2 className="w-3.5 h-3.5" /> 播報中</span>}
            </div>
            <span className="text-[10px] text-terminal-cyan font-bold tracking-widest uppercase opacity-60">
               核心實戰數據鏈路已鎖定
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {countdown !== null && (
            <div className="flex items-center gap-2 px-4 py-2 bg-black/40 border border-white/10 rounded-xl">
              <Timer className="w-4 h-4 text-terminal-gold animate-pulse" />
              <span className="text-xs font-mono font-bold text-terminal-gold uppercase tracking-widest">重置: {countdown}s</span>
            </div>
          )}
          <button onClick={handleToggleSpeech} disabled={!result || isTTSPreparing} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl border transition-all text-sm font-black active:scale-95 ${isSpeaking ? 'bg-terminal-cyan text-black border-white shadow-glow-blue' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'}`}>
            {isTTSPreparing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Volume2 className="w-5 h-5" />}
            {isSpeaking ? '停止' : '播報'}
          </button>
          <button onClick={onReset} className="p-3 bg-terminal-danger/10 text-terminal-danger rounded-xl hover:bg-terminal-danger/20 transition-all border border-terminal-danger/20 active:scale-90"><RefreshCw className="w-6 h-6" /></button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-10 custom-scrollbar relative">
        {status === AnalysisStatus.ANALYZING && (
          <div className="h-full flex flex-col items-center justify-center space-y-8">
            <div className="relative">
              <div className="w-48 h-48 border-[10px] border-terminal-accent/10 border-t-terminal-accent rounded-full animate-spin"></div>
              <Activity className="w-20 h-20 text-terminal-accent absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
            </div>
            <div className="text-center space-y-2">
              <p className="text-3xl font-black text-white uppercase tracking-widest animate-pulse">執行實時 GEX 計算</p>
              <p className="text-base text-terminal-muted font-bold tracking-wide">提煉戰略核心重點中...</p>
            </div>
          </div>
        )}

        {status === AnalysisStatus.SUCCESS && (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-700">
            
            {structuredData && <KeyMetrics data={structuredData} />}

            <MarketIndicators tone={structuredData?.market_tone} alert={structuredData?.anti_harvest_alert} contrarian={structuredData?.contrarian_status} liquidity={structuredData?.liquidity_regime} />
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className="lg:col-span-8 space-y-10">
                    <CounterMoveDisplay logic={structuredData?.counter_move_logic} />
                    <RiskProtocolDisplay protocols={structuredData?.risk_protocols} />
                    <IronRuleCompliance check={structuredData?.iron_rule_check} />
                </div>
                <div className="lg:col-span-4 space-y-6">
                    {/* Timestamp Tag */}
                    <div className="bg-black/40 border border-white/10 rounded-3xl p-6 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Clock className="w-5 h-5 text-terminal-cyan" />
                            <span className="text-[10px] font-black text-white uppercase tracking-widest">Session Timestamp</span>
                        </div>
                        <span className="text-xs font-mono font-bold text-terminal-cyan">
                            {new Date().toLocaleTimeString('en-US', { timeZone: 'America/New_York' })} EST
                        </span>
                    </div>
                    <VolumeProfileChart data={structuredData?.volume_profile} gammaDriveZone={structuredData?.gamma_drive_zone} />
                </div>
            </div>

            {strategies && Array.isArray(strategies) && strategies.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 px-2">
                  <Briefcase className="w-6 h-6 text-terminal-gold" />
                  <h3 className="text-2xl font-black text-white uppercase tracking-tighter">戰略對沖路徑</h3>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {strategies.map((strat, i) => (
                    <StrategyCard key={i} strategy={strat} />
                  ))}
                </div>
              </div>
            )}

            <div className="bg-black/50 rounded-[3rem] p-14 border border-white/10 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 left-0 w-2.5 h-full bg-terminal-accent shadow-glow-blue"></div>
              <div className="prose prose-invert max-w-none text-white/90" style={{ fontSize: fontSize ? `${fontSize}px` : '19px' }}>
                <ReactMarkdown>{result || ''}</ReactMarkdown>
              </div>
            </div>
          </div>
        )}

        {status === AnalysisStatus.IDLE && (
          <div className="h-full flex flex-col items-center justify-center space-y-12 opacity-40">
            <div className="relative"><ShieldCheck className="w-64 h-64 text-terminal-muted" /><div className="absolute inset-0 bg-terminal-accent/5 blur-3xl rounded-full"></div></div>
            <div className="text-center">
              <h3 className="text-6xl font-black text-white uppercase tracking-tighter mb-6">AOHC ALPHA 2.5</h3>
              <p className="text-xl font-bold text-terminal-accent uppercase tracking-[0.6em] animate-pulse">待 GEX 計算引擎啟動</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultSection;
