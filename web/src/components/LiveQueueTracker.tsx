import React, { useMemo } from 'react';
import { useLiveQueue } from '../hooks/useLiveQueue';
import { cn } from '../lib/utils';

interface LiveQueueTrackerProps {
  scheduleId: string;
}

export function LiveQueueTracker({ scheduleId }: LiveQueueTrackerProps) {
  const { queue, loading, error } = useLiveQueue(scheduleId);

  const stats = useMemo(() => {
    if (!queue) return null;
    
    const yourSlot = queue.slots.find(s => s.isYou);
    const inProgressSlot = queue.slots.find(s => s.status === 'in_progress');
    
    let patientsAhead = 0;
    if (yourSlot) {
      patientsAhead = queue.slots.filter(
        s => s.slotIndex < yourSlot.slotIndex && 
        (s.status === 'scheduled' || s.status === 'confirmed' || s.status === 'in_progress')
      ).length;
    }

    return { yourSlot, inProgressSlot, patientsAhead };
  }, [queue]);

  if (loading) {
    return (
      <div className="flex items-center py-4 border-t border-sand-200 mt-4">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-sand-200 border-t-nescafe" />
        <span className="ml-3 text-sm text-sand-500 font-medium">Connecting to live queue...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-600 pt-4 border-t border-sand-200 mt-4 text-sm">
        {error}
      </div>
    );
  }

  if (!queue || !stats?.yourSlot) {
    return null;
  }

  const { yourSlot, inProgressSlot, patientsAhead } = stats;
  const isYourTurn = inProgressSlot?.slotIndex === yourSlot.slotIndex;
  const isCompleted = ['completed', 'cancelled', 'no_show'].includes(yourSlot.status);

  return (
    <div className="border-t border-sand-200 pt-5 mt-5 space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-sm font-bold text-sand-900 flex items-center gap-2 uppercase tracking-wider">
            <span className="relative flex h-2.5 w-2.5">
              {(!isCompleted && !isYourTurn) && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-nescafe opacity-50"></span>}
              <span className={cn("relative inline-flex rounded-full h-2.5 w-2.5", isCompleted ? "bg-sand-400" : "bg-nescafe")}></span>
            </span>
            Live Queue Tracker
          </h3>
          <p className="text-xs text-sand-500 mt-0.5">Auto-updating securely from the clinic</p>
        </div>
        <div className="text-right">
          <div className="text-xl font-black text-nescafe leading-none">#{yourSlot.slotIndex + 1}</div>
          <div className="text-[10px] font-bold text-sand-400 uppercase tracking-widest mt-1">Your Turn</div>
        </div>
      </div>

      {!isCompleted && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-1">
          <div>
            <p className="text-[11px] text-sand-400 font-bold uppercase tracking-widest mb-0.5">Queue Status</p>
            {isYourTurn ? (
              <p className="text-sm font-bold text-emerald-700">The doctor is seeing you now!</p>
            ) : inProgressSlot ? (
              <p className="text-sm font-semibold text-sand-900">
                Doctor is currently seeing: <span className="text-nescafe">Turn #{inProgressSlot.slotIndex + 1}</span>
              </p>
            ) : (
              <p className="text-sm font-semibold text-sand-700">Doctor has not started the next session yet.</p>
            )}
          </div>
          
          {!isYourTurn && (
            <div className="sm:text-right">
              <p className="text-[11px] text-sand-400 font-bold uppercase tracking-widest mb-0.5">Estimated Wait</p>
              <p className="text-sm font-bold text-sand-900">
                {patientsAhead === 0 ? "You are next!" : `${patientsAhead} patient${patientsAhead !== 1 ? 's' : ''} ahead`}
              </p>
            </div>
          )}
        </div>
      )}

      {isCompleted && (
        <p className="text-sm font-semibold text-sand-700">Your appointment has concluded.</p>
      )}

      {/* Visual Timeline (Compact) */}
      <div className="pt-1">
        <p className="text-[10px] font-bold text-sand-400 uppercase tracking-widest mb-2.5">Sequence Map</p>
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide snap-x">
          {queue.slots.map((slot) => {
            const isMe = slot.isYou;
            const isCurrent = slot.status === 'in_progress';
            const isPast = ['completed', 'cancelled', 'no_show'].includes(slot.status);
            const isWaiting = ['scheduled', 'confirmed'].includes(slot.status);
            
            return (
              <div 
                key={slot.slotIndex}
                className={cn(
                  "shrink-0 w-9 h-9 rounded flex items-center justify-center text-xs font-bold snap-center border",
                  isCurrent ? "bg-nescafe text-white border-nescafe" :
                  isPast ? "bg-sand-100 text-sand-400 border-sand-200" :
                  isMe ? "bg-sand-900 text-white border-sand-900" :
                  isWaiting ? "bg-white text-sand-700 border-sand-200" :
                  "bg-white/50 text-sand-300 border-sand-100 border-dashed"
                )}
                title={`Slot ${slot.slotIndex + 1} - ${slot.status}`}
              >
                {isPast && !isMe ? '✓' : slot.slotIndex + 1}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
