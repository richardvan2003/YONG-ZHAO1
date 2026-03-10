
import React from 'react';
import { VolumeProfileData, StructuredAnalysisData } from '../types';
import { BarChart3, Zap } from 'lucide-react';

interface VolumeProfileChartProps {
  data?: VolumeProfileData;
  gammaDriveZone?: StructuredAnalysisData['gamma_drive_zone'];
}

const VolumeProfileChart: React.FC<VolumeProfileChartProps> = ({ data, gammaDriveZone }) => {
  if (!data || !data.nodes || data.nodes.length === 0) return null;

  const maxVolume = Math.max(...data.nodes.map(n => n.volume));

  const isInDriveZone = (price: number) => {
    if (!gammaDriveZone) return false;
    return price >= gammaDriveZone.start_price && price <= gammaDriveZone.end_price;
  };

  return (
    <div className="bg-black/40 border border-white/10 rounded-[2.5rem] p-8 space-y-6 relative overflow-hidden">
      {gammaDriveZone && (
        <div className="absolute top-0 right-0 p-4 z-10">
          <div className="flex items-center gap-2 px-3 py-1 bg-terminal-accent/20 border border-terminal-accent/40 rounded-full animate-pulse">
            <Zap className="w-3 h-3 text-terminal-accent" />
            <span className="text-[8px] font-black text-terminal-accent uppercase tracking-widest">Gamma Drive Active</span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-6 h-6 text-terminal-cyan" />
          <h3 className="text-xl font-black text-white uppercase tracking-tighter">VPVR // 成交量分佈 (0DTE)</h3>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-terminal-cyan rounded-full"></div>
            <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Buy</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-terminal-danger rounded-full"></div>
            <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Sell</span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5 font-mono">
        {data.nodes.map((node, i) => {
          const totalWidth = (node.volume / maxVolume) * 100;
          const buyWidth = (node.buy_volume / node.volume) * 100;
          const sellWidth = 100 - buyWidth;
          const inDriveZone = isInDriveZone(node.price);

          return (
            <div key={i} className={`flex items-center gap-4 group relative ${node.is_poc ? 'bg-terminal-gold/10 -mx-2 px-2 py-0.5 rounded' : ''} ${inDriveZone ? 'bg-terminal-accent/5 -mx-2 px-2' : ''}`}>
              {/* Price Label */}
              <div className={`w-16 text-right text-[11px] font-bold ${node.is_poc ? 'text-terminal-gold' : inDriveZone ? 'text-terminal-accent' : 'text-terminal-muted'}`}>
                {node.price}
              </div>

              {/* Bar Container */}
              <div className={`flex-1 h-3 bg-white/5 rounded-full overflow-hidden relative flex ${inDriveZone ? 'ring-1 ring-terminal-accent/30' : ''}`}>
                <div 
                  className="h-full flex" 
                  style={{ width: `${totalWidth}%` }}
                >
                  <div 
                    className={`h-full transition-all duration-700 ${node.is_poc ? 'bg-terminal-gold shadow-glow-gold' : inDriveZone ? 'bg-terminal-accent shadow-glow-blue' : 'bg-terminal-cyan opacity-80'}`} 
                    style={{ width: `${buyWidth}%` }} 
                  />
                  <div 
                    className={`h-full transition-all duration-700 ${node.is_poc ? 'bg-terminal-gold/60' : inDriveZone ? 'bg-terminal-accent/60' : 'bg-terminal-danger opacity-80'}`} 
                    style={{ width: `${sellWidth}%` }} 
                  />
                </div>
                
                {node.is_poc && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-[8px] font-black text-black uppercase tracking-[0.2em]">POC (Point of Control)</span>
                    </div>
                )}

                {inDriveZone && !node.is_poc && (
                    <div className="absolute inset-0 flex items-center justify-end pr-2">
                        <Zap className="w-2 h-2 text-white animate-pulse" />
                    </div>
                )}
              </div>

              {/* Stats Hover (Simplified) */}
              <div className="opacity-0 group-hover:opacity-100 absolute right-0 -top-8 bg-terminal-panel border border-white/20 p-2 rounded-lg text-[9px] font-black pointer-events-none transition-opacity z-50 shadow-2xl">
                  VOL: {(node.volume / 1000).toFixed(1)}K {inDriveZone && '| DRIVE ZONE'}
              </div>
            </div>
          );
        })}
      </div>
      
      {gammaDriveZone && (
        <div className="p-4 bg-terminal-accent/10 border border-terminal-accent/20 rounded-2xl">
          <p className="text-[10px] font-black text-terminal-accent uppercase tracking-widest mb-1 flex items-center gap-2">
            <Zap className="w-3 h-3" /> Gamma Drive Zone: {gammaDriveZone.start_price} - {gammaDriveZone.end_price}
          </p>
          <p className="text-[11px] text-white/80 font-medium leading-tight">
            {gammaDriveZone.description}
          </p>
        </div>
      )}

      <div className="pt-4 border-t border-white/5 flex justify-between">
          <div className="space-y-1">
              <p className="text-[10px] font-black text-terminal-muted uppercase opacity-40">Value Area High</p>
              <p className="text-sm font-bold text-white font-mono">{data.value_area_high}</p>
          </div>
          <div className="space-y-1 text-center">
              <p className="text-[10px] font-black text-terminal-muted uppercase opacity-40">POC Price</p>
              <p className="text-sm font-black text-terminal-gold font-mono">{data.poc_price}</p>
          </div>
          <div className="space-y-1 text-right">
              <p className="text-[10px] font-black text-terminal-muted uppercase opacity-40">Value Area Low</p>
              <p className="text-sm font-bold text-white font-mono">{data.value_area_low}</p>
          </div>
      </div>
    </div>
  );
};

export default VolumeProfileChart;
