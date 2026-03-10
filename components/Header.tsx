
import React from 'react';
import { ShieldCheck, Command, Monitor, Pause, Play, Database, MessageSquare, Palette, Zap, Plus, Minus } from 'lucide-react';
import { APP_NAME } from '../constants';
import { AppTheme } from '../types';

interface HeaderProps {
  onToggleDiscord?: () => void;
  onToggleVault?: () => void;
  isDiscordActive?: boolean;
  theme: AppTheme;
  onThemeToggle: () => void;
  // Fix: Missing props passed from App.tsx
  fontSize: number;
  onFontSizeChange: (delta: number) => void;
  monitorCount: number;
  onAddMonitoring: () => void;
  maxMonitors: number;
  isPaused: boolean;
  onTogglePause: () => void;
  onOneClickStart: () => void;
  isAnalyzing: boolean;
}

const Header: React.FC<HeaderProps> = ({ 
  onToggleDiscord, 
  onToggleVault,
  isDiscordActive, 
  theme, 
  onThemeToggle,
  // Fix: Missing props destructuring
  fontSize,
  onFontSizeChange,
  monitorCount,
  onAddMonitoring,
  maxMonitors,
  isPaused,
  onTogglePause,
  onOneClickStart,
  isAnalyzing
}) => {
  return (
    <header className="flex items-center justify-between px-8 py-4 glass border-b border-white/10 sticky top-0 z-[110] shadow-2xl">
      <div className="flex items-center gap-10">
        <div className="flex items-center gap-4 group cursor-default">
            <div className="p-3 bg-terminal-accent rounded-xl border border-white/20 shadow-glow-blue transition-transform hover:scale-105">
                <Command className="w-6 h-6 text-white" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl font-black tracking-tight text-white leading-none">
                {APP_NAME} <span className="text-[10px] bg-terminal-gold text-black px-1.5 py-0.5 rounded font-black ml-1">2.5</span>
              </h1>
              <p className="text-[10px] font-bold text-terminal-cyan tracking-widest uppercase mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-terminal-success" /> 指揮中心
              </p>
            </div>
        </div>

        {/* Simplified Action Button */}
        <button 
           onClick={onOneClickStart}
           disabled={isAnalyzing}
           className={`px-8 py-3.5 rounded-xl border-2 transition-all duration-300 flex items-center gap-3 active:scale-95 btn-tactical ${
             isAnalyzing 
               ? 'bg-terminal-panel border-white/5 text-terminal-muted cursor-wait' 
               : 'bg-terminal-danger border-terminal-danger text-white shadow-glow-red hover:brightness-110'
           }`}
         >
           <Zap className={`w-5 h-5 ${isAnalyzing ? 'animate-spin' : 'fill-current'}`} />
           <span className="text-base font-black uppercase">
             {isAnalyzing ? '掃描中' : '執行全局掃描'}
           </span>
         </button>
      </div>
      
      <div className="flex items-center space-x-6">
         {/* Font Size Controls */}
         <div className="flex items-center bg-black/40 border border-white/10 rounded-xl p-1 gap-1">
            <button onClick={() => onFontSizeChange(-2)} className="p-2 text-terminal-muted hover:text-white transition-colors">
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-bold text-white px-1 min-w-[20px] text-center">{fontSize}</span>
            <button onClick={() => onFontSizeChange(2)} className="p-2 text-terminal-muted hover:text-white transition-colors">
              <Plus className="w-4 h-4" />
            </button>
         </div>

         {/* Monitoring Icons */}
         <div className="flex items-center bg-black/40 border border-white/10 rounded-xl p-1 gap-1">
           <button 
             onClick={onAddMonitoring}
             disabled={monitorCount >= maxMonitors}
             className={`p-2.5 rounded-lg transition-all flex items-center gap-2 btn-tactical ${
               monitorCount > 0 
                 ? 'bg-terminal-cyan text-black' 
                 : 'text-terminal-muted hover:text-white'
             }`}
           >
             <Monitor className="w-5 h-5" />
             {monitorCount > 0 && <span className="text-xs">{monitorCount}</span>}
           </button>
           
           {monitorCount > 0 && (
             <button 
               onClick={onTogglePause}
               className={`p-2.5 rounded-lg transition-all ${
                 isPaused ? 'bg-terminal-gold text-black' : 'bg-white text-black'
               }`}
             >
               {isPaused ? <Play className="w-5 h-5 fill-current" /> : <Pause className="w-5 h-5 fill-current" />}
             </button>
           )}
         </div>

         {/* Navigation Actions - Core Chinese Labels */}
         <div className="flex items-center gap-3">
            <button 
              onClick={onToggleVault}
              className="px-4 py-2.5 bg-terminal-panel border border-white/10 rounded-xl text-white hover:bg-white hover:text-black transition-all flex items-center gap-2 text-xs font-bold btn-tactical"
            >
              <Database className="w-4 h-4" /> 存檔
            </button>
            <button 
              onClick={onToggleDiscord}
              className={`px-4 py-2.5 border rounded-xl transition-all flex items-center gap-2 text-xs font-bold btn-tactical ${isDiscordActive ? 'bg-terminal-accent text-white border-white/20' : 'bg-terminal-panel border-white/10 text-white'}`}
            >
              <MessageSquare className="w-4 h-4" /> 通訊
            </button>
            <button 
              onClick={onThemeToggle}
              className="p-2.5 bg-terminal-panel border border-white/10 rounded-xl text-white hover:bg-terminal-accent transition-all"
            >
              <Palette className="w-5 h-5" />
            </button>
         </div>
      </div>
    </header>
  );
};

export default Header;
