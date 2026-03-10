
import React, { useState, useCallback, useEffect, useRef } from 'react';
import Header from './components/Header';
import InputSection from './components/InputSection';
import ResultSection from './components/ResultSection';
import DiscordPanel from './components/DiscordPanel';
import DatabaseVault from './components/DatabaseVault';
import { APP_NAME } from './constants';
import { AnalysisStatus, ImageFile, DiscordConfig, ReportLanguage, StructuredAnalysisData, AppTheme, DatabaseRecord } from './types';
import { analyzeGexChart, parseGeminiResponse, extractMarketDataFromImages } from './services/geminiService';
import { pushToWebhook } from './services/discordService';

const DEFAULT_WEBHOOK_URL = "https://discord.com/api/webhooks/1453367664192913468/cYmE7xRRIfIoT8rnyDyB61jTzXLNLjmsysGf7yUFAhn4D993TUJr-W238FofYE90Lyph";
const MONITOR_INTERVAL = 360000; 
const RESET_DELAY = 240000;      
const MAX_MONITORS = 12;
const MAX_RECORDS = 100;

const App: React.FC = () => {
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [result, setResult] = useState<string | null>(null);
  const [structuredData, setStructuredData] = useState<StructuredAnalysisData | null>(null);
  const [ocrDetectedData, setOcrDetectedData] = useState<Partial<StructuredAnalysisData> | null>(null);
  const [isSyncingOCR, setIsSyncingOCR] = useState(false);
  const [forceLowLiquidity, setForceLowLiquidity] = useState(false);
  
  const [error, setError] = useState<string | null>(null);
  const [showDiscordPanel, setShowDiscordPanel] = useState(false);
  const [showVault, setShowVault] = useState(false);
  const [theme, setTheme] = useState<AppTheme>(() => (localStorage.getItem('appTheme') as AppTheme) || 'tactical');
  const [fontSize, setFontSize] = useState<number>(() => parseInt(localStorage.getItem('appFontSize') || '14', 10));
  const [selectedImages, setSelectedImages] = useState<ImageFile[]>([]);
  
  const [userPrompt, setUserPrompt] = useState<string>(
    'market maker的决策交易员，对视觉监控数据进行细致分析和评估，特别是K线的交易趋势和周期变化，你做出深度思考，并对Odte, 1DTE，Vix 波动率，Delta ，以及期货市场的大单，darkpool等进行综合评估考虑，用MM的角度做出综合评估和决策，抓住重点异常变化，依據日内高点变化，當前流動性和資金流與 GEX 結構之協同狀態（Gamma 的 Drive ，Wall和 Flip 点位的变化），抓住SPX日内期权交易的重大异常变化，依据日内高低点变化，当前流动性和资金流与 GEX 结构之协同状态（Gamma 的 Drive ，Wall和 Flip 点位的变化），进行高胜率高盈亏比的对冲交易设计（做市商视角）高胜率高盈亏比的对冲交易设计，（MM视角）的对冲策略，并输出精简报告。'
  );
  
  const [language, setLanguage] = useState<ReportLanguage>('zh-TW');
  const [countdown, setCountdown] = useState<number | null>(null);

  const [records, setRecords] = useState<DatabaseRecord[]>(() => {
    const saved = localStorage.getItem('gexRecords');
    return saved ? JSON.parse(saved) : [];
  });

  const [monitorStreams, setMonitorStreams] = useState<MediaStream[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const monitorCanvasRef = useRef<HTMLCanvasElement>(document.createElement('canvas'));
  const autoAnalyzeTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);

  const [discordConfig, setDiscordConfig] = useState<DiscordConfig>(() => {
    const saved = localStorage.getItem('discordConfig');
    return saved ? JSON.parse(saved) : { webhookUrl: DEFAULT_WEBHOOK_URL, autoPushWebhook: true };
  });

  const saveToDatabase = useCallback((data: StructuredAnalysisData, rawReport: string, tideSentiment: string = "Neutral") => {
    const newRecord: DatabaseRecord = {
      id: `rec_${Date.now()}`,
      timestamp: Date.now(),
      spot_price: data.spot_price || "0",
      king_strike: data.call_wall || "0",
      zero_gamma: data.zero_gamma || "0",
      market_tone: data.market_tone || "Neutral",
      tide_sentiment: tideSentiment,
      report_summary: rawReport.substring(0, 500)
    };
    setRecords(prev => {
      const updated = [newRecord, ...prev].slice(0, MAX_RECORDS);
      localStorage.setItem('gexRecords', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const resetState = useCallback(() => {
    setStatus(AnalysisStatus.IDLE);
    setResult(null);
    setStructuredData(null);
    setOcrDetectedData(null);
    setError(null);
    setCountdown(null);
    if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
  }, []);

  const startResetTimer = useCallback(() => {
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
    const startTime = Date.now();
    setCountdown(RESET_DELAY / 1000);
    countdownIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, Math.floor((RESET_DELAY - elapsed) / 1000));
      setCountdown(remaining);
      if (remaining <= 0) { if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current); }
    }, 1000);
    resetTimerRef.current = window.setTimeout(() => { resetState(); }, RESET_DELAY);
  }, [resetState]);

  const captureFrameFromStream = useCallback((stream: MediaStream): Promise<ImageFile | null> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();
      video.onloadeddata = () => {
        const canvas = monitorCanvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        const base64 = dataUrl.split(',')[1];
        video.pause(); video.srcObject = null;
        resolve({ name: `cap-${Date.now()}.jpg`, previewUrl: dataUrl, base64: base64, mimeType: 'image/jpeg' });
      };
    });
  }, []);

  const handleSyncData = async () => {
    if (monitorStreams.length === 0 && selectedImages.length === 0) return;
    setIsSyncingOCR(true);
    try {
      let imagesToOcr = [...selectedImages];
      if (monitorStreams.length > 0) {
        const captures = await Promise.all(monitorStreams.map(s => captureFrameFromStream(s)));
        imagesToOcr = [...imagesToOcr, ...captures.filter((c): c is ImageFile => c !== null)];
      }
      const data = await extractMarketDataFromImages(imagesToOcr);
      setOcrDetectedData(data);
      setStructuredData(prev => ({ 
        ...prev, 
        ...data,
        delta_flow_snapshot: {
            ...prev?.delta_flow_snapshot,
            ...data.delta_flow_snapshot
        }
      }));
      if (Object.keys(data).length > 0) {
          setStatus(AnalysisStatus.SUCCESS); 
      }
    } catch (err) { console.error("OCR Sync failed", err); } finally { setIsSyncingOCR(false); }
  };

  const handleAnalyze = useCallback(async (isManual: boolean = false) => {
    if (isPaused && !isManual) return;
    if (status === AnalysisStatus.ANALYZING) return;
    let imgs = [...selectedImages];
    if (monitorStreams.length > 0) {
      const captures = await Promise.all(monitorStreams.map(s => captureFrameFromStream(s)));
      imgs = [...imgs, ...captures.filter((c): c is ImageFile => c !== null)];
    }
    if (imgs.length === 0 && !isManual) return;
    setStatus(AnalysisStatus.ANALYZING);
    setCountdown(null);
    if (countdownIntervalRef.current) window.clearInterval(countdownIntervalRef.current);
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);

    try {
      const rawText = await analyzeGexChart(imgs, userPrompt, language, ocrDetectedData || undefined);
      const { markdown, data: aiStructured } = parseGeminiResponse(rawText);
      setResult(markdown);
      
      const finalStructured: StructuredAnalysisData = { 
        ...aiStructured, 
        spot_price: ocrDetectedData?.spot_price || aiStructured?.spot_price,
        zero_gamma: ocrDetectedData?.zero_gamma || aiStructured?.zero_gamma, 
        drive_point: ocrDetectedData?.drive_point || aiStructured?.drive_point, 
        call_wall: ocrDetectedData?.call_wall || aiStructured?.call_wall, 
        put_wall: ocrDetectedData?.put_wall || aiStructured?.put_wall,
        flip_point: ocrDetectedData?.flip_point || aiStructured?.flip_point,
        liquidity_regime: forceLowLiquidity ? 'Low' : 'Normal',
        delta_flow_snapshot: {
          m1: ocrDetectedData?.delta_flow_snapshot?.m1 || aiStructured?.delta_flow_snapshot?.m1,
          m3: ocrDetectedData?.delta_flow_snapshot?.m3 || aiStructured?.delta_flow_snapshot?.m3,
          m5: ocrDetectedData?.delta_flow_snapshot?.m5 || aiStructured?.delta_flow_snapshot?.m5,
          m15: ocrDetectedData?.delta_flow_snapshot?.m15 || aiStructured?.delta_flow_snapshot?.m15
        }
      };
      
      setStructuredData(finalStructured);
      setStatus(AnalysisStatus.SUCCESS);
      if (aiStructured) saveToDatabase(finalStructured, markdown, "Neutral");
      if (discordConfig.autoPushWebhook && discordConfig.webhookUrl) { await pushToWebhook(discordConfig.webhookUrl, markdown); }
      startResetTimer();
    } catch (err: any) { setError(err.message || "分析錯誤"); setStatus(AnalysisStatus.ERROR); }
  }, [selectedImages, userPrompt, language, discordConfig, monitorStreams, captureFrameFromStream, isPaused, status, saveToDatabase, startResetTimer, ocrDetectedData, forceLowLiquidity]);

  const addMonitor = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      setMonitorStreams(prev => [...prev, stream]);
      if (!autoAnalyzeTimerRef.current) { autoAnalyzeTimerRef.current = window.setInterval(() => handleAnalyze(false), MONITOR_INTERVAL); }
    } catch (err) { console.error("Monitoring failed", err); }
  };

  const removeMonitorByStream = (stream: MediaStream) => {
    stream.getTracks().forEach(track => track.stop());
    setMonitorStreams(prev => prev.filter(s => s.id !== stream.id));
    if (monitorStreams.length <= 1 && autoAnalyzeTimerRef.current) { window.clearInterval(autoAnalyzeTimerRef.current); autoAnalyzeTimerRef.current = null; }
  };

  return (
    <div className={`min-h-screen bg-terminal-bg text-terminal-text font-sans flex flex-col theme-${theme}`}>
      <Header 
        onToggleDiscord={() => setShowDiscordPanel(!showDiscordPanel)} onToggleVault={() => setShowVault(!showVault)}
        isDiscordActive={!!discordConfig.webhookUrl} 
        theme={theme} onThemeToggle={() => setTheme(t => t === 'tactical' ? 'cyber' : 'tactical')}
        fontSize={fontSize} onFontSizeChange={(d) => setFontSize(f => Math.min(Math.max(f + d, 10), 48))}
        monitorCount={monitorStreams.length} onAddMonitoring={addMonitor} maxMonitors={MAX_MONITORS}
        isPaused={isPaused} onTogglePause={() => setIsPaused(!isPaused)}
        onOneClickStart={() => handleAnalyze(true)} isAnalyzing={status === AnalysisStatus.ANALYZING}
      />
      <main className="flex-1 px-4 lg:px-12 py-10 max-w-[2000px] mx-auto w-full flex flex-col gap-10 h-[calc(100vh-120px)] overflow-hidden relative">
        {showDiscordPanel && <div className="absolute top-0 right-10 z-[120] w-full max-w-md"><DiscordPanel config={discordConfig} onChange={setDiscordConfig} statusMessage="" /></div>}
        {showVault && <DatabaseVault records={records} onClose={() => setShowVault(false)} onClear={() => setRecords([])} />}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 h-full flex-1 overflow-hidden">
          <div className="lg:col-span-3 h-full">
            <InputSection 
              onAnalyze={() => handleAnalyze(true)} isAnalyzing={status === AnalysisStatus.ANALYZING} selectedImages={selectedImages} onImagesChange={setSelectedImages} 
              userPrompt={userPrompt} onPromptChange={setUserPrompt} language={language} onLanguageChange={setLanguage}
              monitorStreams={monitorStreams} onRemoveMonitor={(idx) => removeMonitorByStream(monitorStreams[idx])} isPaused={isPaused}
              onSyncOCR={handleSyncData} isSyncingOCR={isSyncingOCR}
              forceLowLiquidity={forceLowLiquidity} onToggleLiquidity={() => setForceLowLiquidity(!forceLowLiquidity)}
            />
          </div>
          <div className="lg:col-span-9 h-full">
            <ResultSection status={status} result={result} structuredData={structuredData} error={error} activeImage={null} fontSize={fontSize} onReset={resetState} onAnalyze={() => handleAnalyze(true)} isAnalyzing={status === AnalysisStatus.ANALYZING} countdown={countdown} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
