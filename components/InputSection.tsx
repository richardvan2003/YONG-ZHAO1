
import React, { useRef, useState, useEffect } from 'react';
import { X, Terminal, Globe, CloudUpload, Monitor, Trash2, Box, Activity, ScanLine, RefreshCw, Anchor, ArrowUp, ArrowDown, Droplets, Droplet } from 'lucide-react';
import { ImageFile, ReportLanguage, LANGUAGE_LABELS } from '../types';
import { fileToBase64 } from '../services/geminiService';

interface InputSectionProps {
  onAnalyze: () => void;
  isAnalyzing: boolean;
  selectedImages: ImageFile[];
  onImagesChange: (imgs: ImageFile[]) => void;
  userPrompt: string;
  onPromptChange: (s: string) => void;
  language: ReportLanguage;
  onLanguageChange: (lang: ReportLanguage) => void;
  monitorStreams: MediaStream[];
  onRemoveMonitor: (index: number) => void;
  isPaused: boolean;
  onSyncOCR?: () => void;
  isSyncingOCR?: boolean;
  forceLowLiquidity?: boolean;
  onToggleLiquidity?: () => void;
}

const InputSection: React.FC<InputSectionProps> = ({ 
  isAnalyzing, 
  selectedImages, 
  onImagesChange,
  userPrompt,
  onPromptChange,
  language,
  onLanguageChange,
  monitorStreams,
  onRemoveMonitor,
  isPaused,
  onSyncOCR,
  isSyncingOCR,
  forceLowLiquidity,
  onToggleLiquidity
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFiles = async (files: FileList | File[]) => {
    if (isAnalyzing) return;
    const newImages: ImageFile[] = [];
    for (const file of Array.from(files)) {
      if (file.type.startsWith('image/')) {
        const base64 = await fileToBase64(file);
        newImages.push({
          file,
          name: file.name,
          previewUrl: URL.createObjectURL(file),
          base64,
          mimeType: file.type
        });
      }
    }
    onImagesChange([...selectedImages, ...newImages].slice(0, 12));
  };

  return (
    <div className="flex flex-col h-full bg-terminal-panel rounded-[1.5rem] border border-white/10 shadow-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-white/5 bg-black/40 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Box className="w-4 h-4 text-terminal-accent" />
          <h2 className="text-xs font-black text-white uppercase tracking-widest">數據沙盒</h2>
        </div>
        <div className="flex items-center gap-3">
           {/* Liquidity Toggle */}
           <button 
             onClick={onToggleLiquidity}
             className={`p-1.5 rounded transition-all flex items-center gap-1.5 ${forceLowLiquidity ? 'bg-terminal-gold/20 text-terminal-gold border border-terminal-gold/30' : 'bg-white/5 text-terminal-muted border border-white/5'}`}
             title={forceLowLiquidity ? "目前處於低流動性模式" : "切換至低流動性模式"}
           >
             {forceLowLiquidity ? <Droplet className="w-3.5 h-3.5 fill-current" /> : <Droplets className="w-3.5 h-3.5" />}
             <span className="text-[8px] font-black uppercase tracking-tighter">
                {forceLowLiquidity ? 'LOW LIQ' : 'NORMAL'}
             </span>
           </button>

          <div className="flex items-center bg-black/60 border border-white/10 rounded px-2 py-0.5">
            <Globe className="w-3 h-3 text-terminal-muted mr-2" />
            <select 
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as ReportLanguage)}
              className="bg-transparent text-[8px] font-black text-white focus:outline-none uppercase"
            >
              {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
                <option key={code} value={code} className="bg-terminal-panel">{label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar">
        {/* Monitoring Source */}
        <div className="p-3.5 bg-black/40 rounded-xl border border-white/5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-terminal-muted font-bold">
               <ScanLine className="w-3.5 h-3.5 text-terminal-cyan" />
               <span className="text-[8px] uppercase tracking-widest">實時監控數據</span>
            </div>
            
            <button 
              onClick={onSyncOCR}
              disabled={isSyncingOCR || (monitorStreams.length === 0 && selectedImages.length === 0)}
              className="flex items-center gap-1.5 px-2 py-1 bg-terminal-cyan/10 hover:bg-terminal-cyan/20 border border-terminal-cyan/30 rounded text-terminal-cyan text-[8px] font-black uppercase transition-all disabled:opacity-30"
            >
              <RefreshCw className={`w-2.5 h-2.5 ${isSyncingOCR ? 'animate-spin' : ''}`} />
              {isSyncingOCR ? '同步中' : '同步數值'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {monitorStreams.length === 0 ? (
              <div className="w-full py-4 border border-dashed border-white/5 rounded-lg flex items-center justify-center opacity-20">
                 <p className="text-[8px] font-bold uppercase tracking-widest">等待視頻流鏈接</p>
              </div>
            ) : (
              monitorStreams.map((stream, idx) => (
                <div key={stream.id} className="relative group/monitor rounded border overflow-hidden bg-black aspect-square w-[44px] h-[44px]">
                   <video 
                     autoPlay 
                     playsInline 
                     muted 
                     ref={(el) => { if(el) el.srcObject = stream; }}
                     className={`w-full h-full object-cover ${isPaused ? 'grayscale opacity-30' : ''}`} 
                   />
                   <button onClick={() => onRemoveMonitor(idx)} className="absolute inset-0 bg-terminal-danger text-white opacity-0 group-hover/monitor:opacity-100 transition-all flex items-center justify-center">
                     <Trash2 className="w-3 h-3" />
                   </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Capture Source */}
        <div 
          onClick={() => !isAnalyzing && fileInputRef.current?.click()}
          className={`relative min-h-[80px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-all cursor-pointer bg-black/20 ${isDragging ? 'border-terminal-accent bg-terminal-accent/5' : 'border-white/5 hover:border-white/10'}`}
        >
          <input ref={fileInputRef} type="file" multiple className="hidden" accept="image/*" onChange={(e) => e.target.files && processFiles(e.target.files)} />
          {selectedImages.length === 0 ? (
            <div className="text-center">
              <CloudUpload className="w-4 h-4 text-terminal-muted mx-auto mb-1" />
              <p className="text-[8px] font-bold text-terminal-muted uppercase tracking-widest">注入快照數據</p>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 p-2 w-full">
              {selectedImages.map((img, idx) => (
                <div key={idx} className="relative aspect-square rounded border border-white/10 overflow-hidden">
                  <img src={img.previewUrl} className="w-full h-full object-cover" />
                  <button onClick={(e) => { e.stopPropagation(); onImagesChange(selectedImages.filter((_, i) => i !== idx)); }} className="absolute inset-0 bg-terminal-danger/80 opacity-0 hover:opacity-100 transition-all flex items-center justify-center">
                    <X className="w-2.5 h-2.5 text-white" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prompt */}
        <div className="space-y-2">
           <div className="flex items-center gap-2 px-1">
              <Terminal className="w-3 h-3 text-terminal-accent" />
              <span className="text-[8px] font-black uppercase text-terminal-muted tracking-widest">掃描指令集</span>
           </div>
           <textarea 
             className="w-full h-[100px] bg-black/80 border border-white/10 rounded-xl p-4 text-sm font-medium text-terminal-cyan focus:outline-none focus:border-terminal-accent/40 transition-all resize-none shadow-inner"
             value={userPrompt}
             onChange={(e) => onPromptChange(e.target.value)}
             disabled={isAnalyzing}
           />
        </div>
      </div>
      
      <div className="px-5 py-3 bg-black/60 text-[7px] font-bold text-terminal-muted/40 uppercase tracking-[0.4em] flex items-center justify-center gap-2 border-t border-white/5">
         <Activity className="w-2.5 h-2.5 text-terminal-success animate-pulse" />
         系統鏈路已鎖定
      </div>
    </div>
  );
};

export default InputSection;
