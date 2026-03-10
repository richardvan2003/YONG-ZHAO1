
import React, { useMemo } from 'react';
import { Radio, Zap, AlertCircle, Link2, Share2, Key } from 'lucide-react';
import { DiscordConfig } from '../types';

interface DiscordPanelProps {
  config: DiscordConfig;
  onChange: (config: DiscordConfig) => void;
  statusMessage: string;
}

const DiscordPanel: React.FC<DiscordPanelProps> = ({ config, onChange, statusMessage }) => {
  const handleChange = (key: keyof DiscordConfig, value: any) => {
    onChange({ ...config, [key]: value });
  };

  const isWebhookValid = useMemo(() => {
    if (!config.webhookUrl) return true;
    return config.webhookUrl.startsWith('https://discord.com/api/webhooks/');
  }, [config.webhookUrl]);

  return (
    <div className="bg-terminal-panel/98 backdrop-blur-2xl border-4 border-white/20 rounded-[3rem] p-10 space-y-10 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.8)] relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-terminal-accent/5 to-transparent pointer-events-none"></div>
      
      <div className="flex items-center space-x-6 text-terminal-accent mb-6 relative z-10">
        <div className="p-4 rounded-3xl bg-terminal-accent border-2 border-white shadow-[0_0_20px_rgba(129,140,248,0.4)]">
            <Radio className={`w-10 h-10 text-black`} />
        </div>
        <div>
          <h3 className="font-black tracking-tighter text-3xl uppercase text-white leading-none">通訊中心</h3>
          <p className="text-xs font-black text-terminal-cyan uppercase mt-2 tracking-[0.3em] opacity-80">DISCORD UPLINK</p>
        </div>
      </div>

      <div className="space-y-10 relative z-10">
        {/* Webhook Section */}
        <div className="p-8 bg-black/60 rounded-[2rem] border-2 border-white/10 space-y-8 shadow-inner">
          <div className="text-sm font-black text-terminal-cyan uppercase tracking-[0.3em] flex items-center gap-4">
             <Share2 className="w-6 h-6" /> 自動推送
          </div>
          
          <div className="space-y-3">
            <label className="block text-xs font-black text-terminal-muted uppercase tracking-[0.4em]">WEBHOOK 連結</label>
            <div className="relative group">
              <Key className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-terminal-muted group-focus-within:text-terminal-cyan transition-colors" />
              <input
                type="password"
                value={config.webhookUrl}
                onChange={(e) => handleChange('webhookUrl', e.target.value)}
                className={`w-full bg-black border-4 rounded-2xl pl-16 pr-6 py-5 text-lg font-black text-white focus:outline-none transition-all placeholder-terminal-muted/20
                  ${isWebhookValid ? 'border-white/10 focus:border-terminal-cyan shadow-xl' : 'border-terminal-danger text-terminal-danger shadow-[0_0_20px_rgba(239,68,68,0.3)]'}
                `}
                placeholder="貼入 DISCORD WEBHOOK..."
              />
            </div>
          </div>

          <label className="flex items-center space-x-6 cursor-pointer group p-6 rounded-2xl hover:bg-white/5 transition-all border-4 border-transparent hover:border-white/10 shadow-2xl">
            <div className={`w-12 h-12 rounded-2xl border-4 flex items-center justify-center transition-all ${config.autoPushWebhook ? 'bg-terminal-cyan border-white shadow-[0_0_20px_rgba(56,189,248,0.6)]' : 'border-white/20 bg-black'}`}>
              {config.autoPushWebhook && <Zap className="w-7 h-7 text-black fill-current" />}
            </div>
            <input 
              type="checkbox" 
              className="hidden"
              checked={config.autoPushWebhook}
              onChange={(e) => handleChange('autoPushWebhook', e.target.checked)}
            />
            <div>
              <span className="text-xl font-black text-white group-hover:text-terminal-cyan transition-colors uppercase tracking-tight">自動推送報告</span>
              <p className="text-xs text-terminal-muted font-bold uppercase tracking-widest mt-1">分析完成後同步</p>
            </div>
          </label>
        </div>

        {statusMessage && (
           <div className="bg-black p-8 rounded-[2rem] border-4 border-terminal-accent text-lg font-black relative overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)] animate-in slide-in-from-bottom duration-500">
              <div className="absolute left-0 top-0 h-full w-3 bg-terminal-accent shadow-[0_0_20px_rgba(129,140,248,0.8)]"></div>
              <div className="flex justify-between items-center text-terminal-muted mb-4 border-b-2 border-white/10 pb-4">
                 <span className="font-black text-sm tracking-[0.3em] uppercase">鏈結狀態</span>
                 <span className={statusMessage.includes("Error") ? "text-terminal-danger" : "text-terminal-accent font-black animate-pulse bg-terminal-accent/10 px-4 py-1 rounded-full border border-terminal-accent"}>
                    {statusMessage}
                 </span>
              </div>
           </div>
        )}
      </div>
    </div>
  );
};

export default DiscordPanel;
