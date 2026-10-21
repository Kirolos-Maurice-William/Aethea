import { useState } from 'react';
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
  const [healthTab, setHealthTab] = useState<'labs' | 'conditions'>('labs');
  const [expandedLabId, setExpandedLabId] = useState<string | null>(null);

  const toggleLabExpand = (id: string) => {
    setExpandedLabId((prev) => (prev === id ? null : id));
  };

  if (!sharedByPatient) {
    return (
      <div className="py-6 border-b border-sand-200/80">
        <p className="text-xs text-sand-500">
          Patient has not enabled record sharing for this consultation.
        </p>
      </div>
    );
  }

  const activeExpandedId =
    expandedLabId !== null
      ? expandedLabId
      : healthData?.feedbacks?.[0]?.id ?? null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
            Authorized Access
          </p>
          <h3 className="font-serif text-2xl font-normal text-sand-900 mt-0.5">
            Patient Health Dossier
          </h3>
        </div>

        {!healthFolderUnlocked && !loadingHealthData && (
          <Button variant="outline" onClick={onAccessData}>
            Decrypt Records
          </Button>
        )}
        {loadingHealthData && (
          <span className="text-xs text-sand-500">Decrypting records...</span>
        )}
      </div>

      {healthDataError && (
        <div className="px-4 py-3 bg-sand-200/60 rounded-lg text-xs text-sand-800">
          {healthDataError}
        </div>
      )}

      {healthFolderUnlocked && healthData && (
        <div className="space-y-6">
          {/* Minimalist Bottom-Border Tabs */}
          <div className="flex items-center gap-6 border-b border-sand-200 text-xs font-medium">
            <button
              type="button"
              className={`pb-3 border-b-2 -mb-px transition-colors ${
                healthTab === 'labs'
                  ? 'border-sand-900 text-sand-900'
                  : 'border-transparent text-sand-500 hover:text-sand-800'
              }`}
              onClick={() => setHealthTab('labs')}
            >
              Lab Panels ({healthData.feedbacks?.length ?? 0})
            </button>
            <button
              type="button"
              className={`pb-3 border-b-2 -mb-px transition-colors ${
                healthTab === 'conditions'
                  ? 'border-sand-900 text-sand-900'
                  : 'border-transparent text-sand-500 hover:text-sand-800'
              }`}
              onClick={() => setHealthTab('conditions')}
            >
              Detected Conditions ({healthData.conditions?.length ?? 0})
            </button>
          </div>

          {healthTab === 'labs' && (
            <div>
              {healthData.feedbacks && healthData.feedbacks.length > 0 ? (
                <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
                  {healthData.feedbacks.map((fb) => {
                    const isOpen = activeExpandedId === fb.id;
                    return (
                      <div key={fb.id} className="py-4 space-y-4">
                        <button
                          type="button"
                          className="w-full flex items-center justify-between gap-4 text-left"
                          onClick={() => toggleLabExpand(fb.id)}
                        >
                          <div>
                            <h4 className="text-sm font-medium text-sand-900">
                              {fb.condition || 'Laboratory Panel'} ·{' '}
                              {new Date(fb.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </h4>
                            <p className="text-xs text-sand-500 mt-0.5">
                              {fb.labTests?.length || 0} biomarkers extracted
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded bg-organic-terracotta/45 text-sand-900 text-[11px] font-medium capitalize">
                            {fb.riskLevel} Priority
                          </span>
                        </button>

                        {isOpen && (
                          <div className="space-y-4 pt-2 border-t border-sand-200/60">
                            {fb.doctorAnalysis && (
                              <p className="text-xs text-sand-700 leading-relaxed">
                                {fb.doctorAnalysis}
                              </p>
                            )}

                            {fb.labTests && fb.labTests.length > 0 && (
                              <div className="divide-y divide-sand-200/60 border-t border-sand-200/60">
                                {fb.labTests.map((lab) => (
                                  <div
                                    key={lab.id}
                                    className="py-2.5 flex justify-between items-center text-xs"
                                  >
                                    <div>
                                      <p className="font-medium text-sand-900">
                                        {lab.testName}
                                      </p>
                                      <p className="text-[11px] text-sand-500 mt-0.5">
                                        {lab.category}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-3 text-right">
                                      <span className="font-serif text-base text-sand-900">
                                        {lab.value}{' '}
                                        <span className="font-sans text-xs text-sand-500">
                                          {lab.unit}
                                        </span>
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-medium capitalize ${
                                          lab.status === 'normal'
                                            ? 'bg-sand-100 text-sand-600'
                                            : 'bg-organic-terracotta/55 text-sand-900'
                                        }`}
                                      >
                                        {lab.status}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-sand-500 py-6">
                  No laboratory panels available in this dossier.
                </p>
              )}
            </div>
          )}

          {healthTab === 'conditions' && (
            <div>
              {healthData.conditions && healthData.conditions.length > 0 ? (
                <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
                  {healthData.conditions.map((c) => (
                    <div
                      key={c.id}
                      className="py-3.5 flex justify-between items-center text-xs"
                    >
                      <div>
                        <p className="text-sm font-medium text-sand-900">
                          {c.condition}
                        </p>
                        <p className="text-xs text-sand-500 mt-0.5">
                          Detected from {c.source}
                        </p>
                      </div>
                      <span className="text-xs text-sand-400">
                        {new Date(c.detectedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-sand-500 py-6">
                  No conditions flagged in this dossier.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
