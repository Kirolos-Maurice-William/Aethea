import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGuestPersona,
  enterGuestDemo,
  exitGuestDemo,
  GUEST_CHANGE_EVENT,
  type GuestPersona,
} from '../demo/demoState';

export const DemoPersonaToolbar: React.FC = () => {
  const [persona, setPersona] = useState<GuestPersona | null>(() => getGuestPersona());
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    const onPersonaChange = () => {
      setPersona(getGuestPersona());
    };
    window.addEventListener(GUEST_CHANGE_EVENT, onPersonaChange);
    return () => window.removeEventListener(GUEST_CHANGE_EVENT, onPersonaChange);
  }, []);

  if (!persona) return null;

  const handleSwitch = (target: GuestPersona) => {
    if (target === persona) return;
    enterGuestDemo(target);
    queryClient.clear();
    window.dispatchEvent(
      new CustomEvent('dynamic-island-notify', {
        detail: {
          message:
            target === 'doctor'
              ? 'Switched to Doctor Portal (Dr. Omar Farouk)'
              : 'Switched to Patient Portal (Sara El-Sayed)',
        },
      })
    );
    navigate(target === 'doctor' ? '/doctor/dashboard' : '/dashboard', { replace: true });
  };

  const handleExit = () => {
    exitGuestDemo();
    queryClient.clear();
    navigate('/login', { replace: true });
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-1.5 rounded-full bg-sand-900/95 text-organic-linen px-3 py-1.5 shadow-xl border border-sand-700/60 backdrop-blur-md">
      <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-sand-300 pl-1.5 pr-2 border-r border-sand-700">
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
        Guest Demo
      </span>

      <button
        type="button"
        onClick={() => handleSwitch('patient')}
        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
          persona === 'patient'
            ? 'bg-nescafe text-white shadow-sm'
            : 'text-sand-300 hover:text-white hover:bg-sand-800'
        }`}
      >
        Patient Portal (Sara)
      </button>

      <button
        type="button"
        onClick={() => handleSwitch('doctor')}
        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
          persona === 'doctor'
            ? 'bg-olive-600 text-white shadow-sm'
            : 'text-sand-300 hover:text-white hover:bg-sand-800'
        }`}
      >
        Doctor Portal (Dr. Omar)
      </button>

      <button
        type="button"
        onClick={handleExit}
        title="Exit Guest Demo"
        className="ml-1 px-2.5 py-1 rounded-full text-[11px] font-medium text-sand-400 hover:text-red-300 hover:bg-sand-800 transition-colors"
      >
        Exit
      </button>
    </div>
  );
};
