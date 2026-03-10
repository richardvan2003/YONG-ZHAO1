
import React from 'react';
import { X, Trash2, Clock, Activity, Target, Crosshair, TrendingUp, TrendingDown, LayoutDashboard, Download } from 'lucide-react';
import { DatabaseRecord } from '../types';

interface DatabaseVaultProps {
  records: DatabaseRecord[];
  onClose: () => void;
  onClear: () => void;
}

const DatabaseVault: React.FC<DatabaseVaultProps> = ({ records, onClose, onClear }) => {
  const exportToCSV = () => {
    const headers = ['Timestamp', 'Spot Price', 'King Strike', 'Zero Gamma', 'Tone', 'Tide Sentiment'];
    const rows = records.map(r => [
      new Date(r.timestamp).toLocaleString(),
      r.spot_price,
      r.king_strike,
      r.zero_gamma,
      r.market_tone,
      r.tide_sentiment
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `gex_history_${Date.now()}.csv`);
    link.click();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-terminal-panel w-full max-w-6xl h-[85vh] rounded-[3rem] border-4 border-white/20 shadow-[0_50px_100px_-20px_rgba(0,0,0,1)] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-12 py-8 border-b-2 border-white/10 flex justify-between items-center bg-black/60">
          <div className="flex items-center gap-6">
            <div className="p-4 bg-terminal-success rounded-2xl border-2 border-white shadow-xl">
               <LayoutDashboard className="w-10 h-10 text-black" />
            </div>
            <div>
              <h2 className="text-4xl font-black text-white tracking-tighter uppercase leading-none">戰略數據指令庫</h2>
              <p className="text-xs font-black text-terminal-success uppercase mt-2 tracking-[0.4em]">AOHC Strategic Flight Log</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <button 
              onClick={exportToCSV}
              className="px-8 py-4 rounded-2xl font-black text-lg bg-terminal-cyan border-2 border-white text-black hover:bg-white transition-all active:scale-95 shadow-xl btn-tactical"
            >
              <Download className="w-6 h-6 mr-3 inline-block" /> 導出 CSV
            </button>
            <button 
              onClick={onClear}
              className="px-8 py-4 rounded-2xl font-black text-lg bg-terminal-danger border-2 border-white text-white hover:bg-white hover:text-black transition-all active:scale-95 shadow-xl btn-tactical"
            >
              <Trash2 className="w-6 h-6 mr-3 inline-block" /> 清空數據庫
            </button>
            <button 
              onClick={onClose}
              className="p-4 rounded-2xl bg-white border-2 border-black text-black hover:bg-terminal-accent transition-all active:scale-90 btn-tactical"
            >
              <X className="w-8 h-8 stroke-[4px]" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-12 space-y-6">
          {records.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center opacity-30">
               <Activity className="w-32 h-32 mb-6" />
               <p className="text-3xl font-black uppercase tracking-widest">目前尚無歷史數據</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              <div className="grid grid-cols-7 gap-4 px-8 py-4 text-xs font-black text-terminal-muted uppercase tracking-[0.3em] border-b-2 border-white/5">
                 <div className="col-span-1 flex items-center gap-2"><Clock className="w-4 h-4" /> 時間</div>
                 <div className="col-span-1 flex items-center gap-2"><Activity className="w-4 h-4" /> 現價</div>
                 <div className="col-span-1 flex items-center gap-2"><Target className="w-4 h-4" /> 重心</div>
                 <div className="col-span-1 flex items-center gap-2"><Crosshair className="w-4 h-4" /> 0G</div>
                 <div className="col-span-1">基調</div>
                 <div className="col-span-1">Tide</div>
                 <div className="col-span-1 text-right">摘要</div>
              </div>
              {records.map((record) => (
                <div key={record.id} className="grid grid-cols-7 gap-4 px-8 py-6 bg-black/40 rounded-2xl border-2 border-white/5 hover:border-terminal-accent transition-all group">
                   <div className="col-span-1 text-base font-black text-white">
                      {new Date(record.timestamp).toLocaleTimeString()}
                   </div>
                   <div className="col-span-1 text-2xl font-black text-white tracking-tighter">
                      {record.spot_price}
                   </div>
                   <div className="col-span-1 text-2xl font-black text-terminal-accent tracking-tighter">
                      {record.king_strike}
                   </div>
                   <div className="col-span-1 text-2xl font-black text-terminal-cyan tracking-tighter">
                      {record.zero_gamma}
                   </div>
                   <div className="col-span-1 flex items-center">
                      <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase border-2 ${
                        record.market_tone === 'Bullish' ? 'bg-terminal-success/20 border-terminal-success text-terminal-success' :
                        record.market_tone === 'Bearish' ? 'bg-terminal-danger/20 border-terminal-danger text-terminal-danger' :
                        'bg-terminal-muted/20 border-terminal-muted text-terminal-muted'
                      }`}>
                         {record.market_tone}
                      </span>
                   </div>
                   <div className="col-span-1 flex items-center">
                      {record.tide_sentiment === 'Bullish' ? <TrendingUp className="text-terminal-success w-6 h-6" /> : <TrendingDown className="text-terminal-danger w-6 h-6" />}
                   </div>
                   <div className="col-span-1 text-right">
                      <button className="text-[10px] font-black uppercase text-terminal-accent hover:underline decoration-2">查看報告</button>
                   </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DatabaseVault;
