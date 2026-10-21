import React, { useCallback, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { medicalApi } from '../services/medicalApi';
import { resolveAccountType } from '../lib/authResolution';
import {
  DashboardIcon,
  LabIcon,
  ScanIcon,
  MedicineIcon,
  LocationIcon,
  ProfileIcon,
  CalendarIcon,
  QueueIcon,
  FeedbackIcon
} from './Icons';

export const Sidebar = ({ 
  isOpen, 
  onClose, 
  isCollapsed, 
  onToggleCollapse 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  isCollapsed: boolean; 
  onToggleCollapse: () => void;
}) => {
  const { session, profile } = useAuth();
  const accountType = resolveAccountType(session, profile?.accountType);
  const queryClient = useQueryClient();
  const prefetchTimers = useRef<Record<string, number>>({});

  const runPrefetch = useCallback((to: string) => {
    const userId = session?.user?.id;
    if (!userId) return;

    if (to === '/lab-results') {
      queryClient.prefetchQuery({ queryKey: ['labTests', userId], queryFn: () => medicalApi.fetchLabTests() });
    }
  }, [queryClient, session?.user?.id]);

  const handlePrefetch = useCallback((to: string) => {
    if (prefetchTimers.current[to]) return;

    const schedule = window.requestIdleCallback ?? ((callback: IdleRequestCallback) => {
      return window.setTimeout(() => callback({ didTimeout: false, timeRemaining: () => 0 }), 150);
    });

    prefetchTimers.current[to] = schedule(() => {
      delete prefetchTimers.current[to];
      runPrefetch(to);
    });
  }, [runPrefetch]);

  const renderLink = (to: string, icon: React.ComponentType<{ className?: string }>, label: string) => (
    <NavLink
      key={to}
      to={to}
      onClick={() => {
        if (isOpen) onClose();
      }}
      onMouseEnter={() => handlePrefetch(to)}
      title={isCollapsed ? label : undefined}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 ${
          isActive
            ? 'bg-organic-terracotta/50 text-sand-900 font-medium'
            : 'text-sand-500 hover:bg-sand-100/60 hover:text-sand-800 font-normal'
        } ${isCollapsed && !isOpen ? 'justify-center px-0' : ''}`
      }
    >
      {({ isActive }) => (
        <>
          {React.createElement(icon, { 
            className: `w-[18px] h-[18px] shrink-0 transition-colors duration-150 ${
              isActive ? 'text-sand-900' : 'text-sand-400 group-hover:text-sand-700'
            }` 
          })}
          
          <span 
            className={`min-w-0 text-[13px] tracking-wide whitespace-nowrap overflow-hidden text-ellipsis transition-[opacity,max-width] duration-200 ease-in-out ${
              isCollapsed && !isOpen
                ? 'max-w-0 opacity-0 pointer-events-none hidden' 
                : 'max-w-[160px] opacity-100 flex-1'
            }`}
          >
            {label}
          </span>
          
          {/* Tooltip for collapsed state */}
          <div 
            className={`absolute left-full ml-2.5 rounded-md bg-sand-900 px-2.5 py-1 text-[11px] text-white pointer-events-none z-50 whitespace-nowrap transition-opacity duration-150 ${
              isCollapsed && !isOpen
                ? 'lg:block hidden opacity-0 group-hover:opacity-100' 
                : 'hidden'
            }`}
          >
            {label}
          </div>
        </>
      )}
    </NavLink>
  );

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-sand-900/20 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 bottom-0 z-50 flex flex-col
          bg-surface-card border-r border-sand-200/80
          transition-[width,transform] duration-200 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${isCollapsed ? 'lg:w-[72px]' : 'lg:w-[232px]'}
          w-[232px]
        `}
        role="navigation"
        aria-label="Main navigation"
      >
        {/* Branding & Subtle Collapse Toggle */}
        <div className={`h-16 px-4 flex items-center border-b border-sand-200/60 ${isCollapsed && !isOpen ? 'justify-center' : 'justify-between'}`}>
          {(!isCollapsed || isOpen) && (
            <NavLink to="/" className="flex items-center outline-none rounded-md overflow-hidden">
              <img
                src="/AetheaLogo.webp"
                alt="Aethea"
                width={96}
                height={22}
                decoding="async"
                loading="eager"
                className="h-5 w-auto object-contain ml-1 hover:opacity-80 transition-opacity"
              />
            </NavLink>
          )}

          <button
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-md text-sand-400 hover:text-sand-800 hover:bg-sand-100/60 transition-colors focus:outline-none"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand menu" : "Collapse menu"}
          >
            <svg className={`w-4 h-4 transition-transform duration-200 ${isCollapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar px-3 py-6 flex flex-col gap-1">
          {!accountType ? (
            <div className="space-y-2" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-9 rounded-lg bg-sand-100/60" />
              ))}
            </div>
          ) : accountType === 'doctor' ? (
            <>
              {renderLink('/doctor/dashboard', DashboardIcon, 'Overview')}
              {renderLink('/clinic-hours', CalendarIcon, 'Clinic Hub')}
              {renderLink('/doctor/queue', QueueIcon, 'Live Queue')}
              {renderLink('/doctor/shared-records', LabIcon, 'Patient Records')}
              {renderLink('/doctor/feedback', FeedbackIcon, 'Reviews')}
            </>
          ) : accountType === 'pharmacist' ? (
            <>
              {renderLink('/clinic-hours', CalendarIcon, 'Staff Hub')}
              {renderLink('/medicines', MedicineIcon, 'Medicines')}
            </>
          ) : accountType === 'admin' ? (
            <>
              {renderLink('/admin/dashboard', DashboardIcon, 'Overview')}
              {renderLink('/research', ScanIcon, 'Myth Buster')}
              {renderLink('/profile', ProfileIcon, 'Profile')}
            </>
          ) : (
            <>
              {renderLink('/dashboard', DashboardIcon, 'Overview')}
              {renderLink('/lab-results', LabIcon, 'Lab Results')}
              {renderLink('/medicines', MedicineIcon, 'Medicines')}
              {renderLink('/research', ScanIcon, 'Myth Buster')}
              <div className="my-2 border-t border-sand-200/60 mx-2" aria-hidden="true" />
              {renderLink('/book-doctor', ProfileIcon, 'Specialists')}
              {renderLink('/my-appointments', CalendarIcon, 'Appointments')}
              {renderLink('/care-locator', LocationIcon, 'Care Locator')}
            </>
          )}
        </nav>
      </aside>
    </>
  );
};
