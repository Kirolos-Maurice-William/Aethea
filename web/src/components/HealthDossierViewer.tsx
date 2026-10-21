import React, { useState } from 'react';
import { Card, CardHeader, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import type { PatientHealthData } from '../services/medicalApi';

interface HealthDossierViewerProps {
  healthData: PatientHealthData | null;
  loadingHealthData: boolean;
  healthDataError: string | null;
  healthFolderUnlocked: boolean;
  onAccessData: () => void;
  sharedByPatient: boolean;
}

export function HealthDossierViewer({
  healthData,
  loadingHealthData,
  healthDataError,
  healthFolderUnlocked,
  onAccessData,
  sharedByPatient,
}: HealthDossierViewerProps) {
  const [healthTab, setHealthTab] = useState<'labs' | 'ai'>('labs');
  const [expandedLabId, setExpandedLabId] = useState<string | null>(null);

  const toggleLabExpand = (id: string) => {
    setExpandedLabId(prev => prev === id ? null : id);
  };

  if (!sharedByPatient) {
    return (
      <Card className="border-transparent bg-sand-50/30 p-6 text-center mt-6">
        <p className="text-xs text-sand-500 italic">
          Patient has not checked the record-sharing toggle for this appointment. General historical medical records are strictly locked.
        </p>
      </Card>
    );
  }

  return (
    <Card className="border-transparent overflow-hidden mt-6 shadow-sm">
      <CardHeader className="py-4 px-6 flex flex-row justify-between items-center gap-3 bg-surface-card border-b border-sand-200">
        <div className="flex items-center gap-2 text-aethea-950">
          <svg className="h-5 w-5 shrink-0 text-sand-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <span className="font-serif text-lg font-semibold tracking-tight">Decrypted Health Dossier</span>
        </div>
        
        {!healthFolderUnlocked && !loadingHealthData && (
          <Button 
            variant="outline" 
            onClick={onAccessData}
          >
            Access Folder
          </Button>
        )}
        {loadingHealthData && (
          <span className="text-xs text-sand-500 font-semibold animate-pulse">Decrypting dossier files...</span>
        )}
      </CardHeader>

      {healthDataError && (
        <CardContent className="p-6 bg-red-50/30 text-xs text-red-700 leading-relaxed border-t border-red-100">
          {healthDataError}
        </CardContent>
      )}

      {healthFolderUnlocked && healthData && (
        <div>
          {/* Tab Headers */}
          <div className="flex border-b border-sand-200 bg-sand-50/40 px-4 text-xs font-semibold text-sand-500">
            <button
              type="button"
              className={`px-4 py-3 border-b-2 transition-colors focus:outline-none ${
                healthTab === 'labs' 
                  ? 'border-olive-600 text-sand-900 font-bold' 
                  : 'border-transparent hover:text-sand-900'
              }`}
              onClick={() => setHealthTab('labs')}
            >
              Lab Panels ({healthData.feedbacks?.length ?? 0})
            </button>
            <button
              type="button"
              className={`px-4 py-3 border-b-2 transition-colors focus:outline-none ${
                healthTab === 'ai' 
                  ? 'border-olive-600 text-sand-900 font-bold' 
                  : 'border-transparent hover:text-sand-900'
              }`}
              onClick={() => setHealthTab('ai')}
            >
              AI Conditions ({healthData.conditions?.length ?? 0})
            </button>
          </div>

          <CardContent className="p-6">
            {/* Tabs Content: Labs */}
            {healthTab === 'labs' && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                {healthData.feedbacks && healthData.feedbacks.length > 0 ? (
                  <div className="divide-y divide-sand-200">
                    {healthData.feedbacks.map((fb) => (
                      <div key={fb.id} className="py-4 first:pt-0 last:pb-0">
                        <div 
                          className="flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                          onClick={() => toggleLabExpand(fb.id)}
                        >
                          <div>
                            <h4 className="font-bold text-sand-900 text-sm flex items-center gap-2">
                              Lab Report - {new Date(fb.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                              <svg className={`w-4 h-4 text-sand-400 transition-transform ${expandedLabId === fb.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                            </h4>
                            <p className="text-xs text-sand-500 mt-1">{fb.labTests?.length || 0} biomarkers extracted</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                               fb.riskLevel === 'high' ? 'bg-amber-50 text-amber-700' :
                               fb.riskLevel === 'medium' ? 'bg-amber-50 text-amber-600' :
                               'bg-emerald-50 text-emerald-700'
                            }`}>
                              {fb.riskLevel} Risk
                            </span>
                          </div>
                        </div>
                        {expandedLabId === fb.id && fb.labTests && fb.labTests.length > 0 && (
                          <div className="divide-y divide-sand-100 mt-3 pt-2 border-t border-sand-100 max-h-[400px] overflow-y-auto">
                            {fb.labTests.map((lab) => (
                              <div key={lab.id} className="py-2.5 flex justify-between items-center text-xs">
                                <div>
                                  <p className="font-semibold text-sand-900">{lab.testName}</p>
                                  <p className="text-[9px] font-bold text-sand-400 uppercase tracking-widest mt-0.5">{lab.category}</p>
                                </div>
                                <div className="text-right">
                                  <p className="font-bold text-sand-900">
                                    {lab.value} <span className="text-sand-500 font-medium">{lab.unit}</span>
                                  </p>
                                  <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold mt-0.5 uppercase tracking-wider ${
                                    lab.status === 'high' || lab.status === 'low' || lab.status === 'borderline'
                                      ? 'text-red-600 bg-red-50'
                                      : 'text-sand-500 bg-sand-100/50'
                                  }`}>
                                    {lab.status}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-sand-500 text-center py-6">No historical lab reports decrypted.</p>
                )}
              </div>
            )}

            {/* Tabs Content: AI Diagnosed Conditions */}
            {healthTab === 'ai' && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                {healthData.conditions && healthData.conditions.length > 0 ? (
                  <div className="space-y-4">
                    <p className="text-xs text-sand-500 leading-relaxed border-b border-sand-100 pb-3">
                      AI warnings are processed locally over the patient's decrypted biomarkers. Always verify clinically.
                    </p>
                    <div className="divide-y divide-sand-100">
                      {healthData.conditions.map((c) => (
                        <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center text-sm">
                          <div>
                            <p className="font-semibold text-sand-900">{c.condition}</p>
                            <p className="text-[10px] text-sand-400 mt-0.5">Source: {c.source}</p>
                          </div>
                          <span className="text-[10px] font-bold text-sand-500">
                            {new Date(c.detectedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-sand-500 text-center py-6">No auto-detected biomarkers flagged by local AI engine.</p>
                )}
              </div>
            )}
          </CardContent>
        </div>
      )}
    </Card>
  );
}
