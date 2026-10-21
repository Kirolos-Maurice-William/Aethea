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
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-1 rounded-lg bg-surface-card/95 text-sand-700 px-2 py-1.5 shadow-md border border-sand-200/80 backdrop-blur-md">
      <span className="hidden sm:inline-flex items-center text-[10px] font-medium uppercase tracking-[0.16em] text-sand-400 px-2.5 border-r border-sand-200">
        Guest View
      </span>

      <button
        type="button"
        onClick={() => handleSwitch('patient')}
        className={`px-3 py-1 rounded-md text-xs transition-colors ${
          persona === 'patient'
            ? 'bg-organic-terracotta/60 text-sand-900 font-semibold'
            : 'text-sand-500 hover:text-sand-800 hover:bg-sand-100/60 font-medium'
        }`}
      >
        Patient
      </button>

      <button
        type="button"
        onClick={() => handleSwitch('doctor')}
        className={`px-3 py-1 rounded-md text-xs transition-colors ${
          persona === 'doctor'
            ? 'bg-organic-terracotta/60 text-sand-900 font-semibold'
            : 'text-sand-500 hover:text-sand-800 hover:bg-sand-100/60 font-medium'
        }`}
      >
        Doctor
      </button>

      <button
        type="button"
        onClick={handleExit}
        title="Exit Guest View"
        className="ml-0.5 px-2.5 py-1 rounded-md text-xs font-medium text-sand-400 hover:text-sand-800 hover:bg-sand-100/60 transition-colors border-l border-sand-200"
      >
        Exit
      </button>
    </div>
  );
};
