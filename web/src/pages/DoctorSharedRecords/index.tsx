import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { CalendarIcon } from '../../components/Icons';
import { medicalApi, Reservation, PatientHealthData } from '../../services/medicalApi';
import { FeatureHeader } from '../../components/FeatureHeader';
import { HealthDossierViewer } from '../../components/HealthDossierViewer';

export default function DoctorSharedRecords() {
  const [sharedReservations, setSharedReservations] = useState<Reservation[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [healthData, setHealthData] = useState<PatientHealthData | null>(null);
  const [loadingHealthData, setLoadingHealthData] = useState(false);
  const [healthDataError, setHealthDataError] = useState<string | null>(null);

  const handleAccessDossier = async (res: Reservation) => {
    setSelectedReservation(res);
    setHealthData(null);
    setHealthDataError(null);
    setLoadingHealthData(true);

    try {
      const data = await medicalApi.fetchPatientDataForReservation(res.id);
      setHealthData(data);
    } catch (err) {
      setHealthDataError(
        err instanceof Error
          ? err.message
          : 'Patient health histories are encrypted and only accessible on the scheduled day of the consultation.'
      );
    } finally {
      setLoadingHealthData(false);
    }
  };

  useEffect(() => {
    async function loadSharedRecords() {
      try {
        setLoading(true);
        const result = await medicalApi.fetchDoctorSharedRecords(page, 10);
        setSharedReservations(result.reservations);
        setTotal(result.total);
        setError(null);
        if (result.reservations.length > 0 && !selectedReservation) {
          void handleAccessDossier(result.reservations[0]);
        }
      } catch (err) {
        console.error('Failed to load shared reservations:', err);
        setError('Error loading shared patient records.');
      } finally {
        setLoading(false);
      }
    }

    void loadSharedRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-10 py-8 sm:py-12 space-y-10">
      <FeatureHeader
        eyebrow="Authorized Clinical Access"
        title="Patient Records"
        subtitle="Review laboratory biomarkers and clinical summaries shared by patients for their consultations."
      />

      {error && (
        <div className="px-4 py-3 bg-sand-200/60 rounded-lg text-sm text-sand-800">
          {error}
        </div>
      )}

      {loading && sharedReservations.length === 0 ? (
        <div className="py-16 text-sm text-sand-500">Loading shared records...</div>
      ) : sharedReservations.length === 0 ? (
        <div className="py-12 border-b border-sand-200/80 space-y-2">
          <h3 className="font-serif text-2xl font-normal text-sand-900">
            No shared records yet
          </h3>
          <p className="text-sm text-sand-600 max-w-md">
            Patients who enable record sharing when booking an appointment will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Hairline Patient List */}
          <div className="lg:col-span-4">
            <div className="pb-4 border-b border-sand-200">
              <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
                Authorized Dossiers ({total})
              </p>
            </div>

            <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
              {sharedReservations.map((res) => {
                const resDate = new Date(res.startAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });
                const startStr = new Date(res.startAt).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                });
                const isSelected = selectedReservation?.id === res.id;
                const patientName = `Patient #${res.id.slice(0, 5).toUpperCase()}`;

                return (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => void handleAccessDossier(res)}
                    className={`w-full text-left py-4 px-3 transition-colors space-y-1.5 ${
                      isSelected ? 'bg-organic-terracotta/30' : 'hover:bg-sand-100/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-sand-900">
                        {patientName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-organic-terracotta/45 text-sand-800 text-[10px] font-medium">
                        Shared
                      </span>
                    </div>

                    <div className="text-xs text-sand-500 flex items-center gap-1.5">
                      <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-sand-400" />
                      <span>
                        {resDate} · {startStr}
                      </span>
                    </div>

                    {res.reason && (
                      <p className="text-xs text-sand-600 line-clamp-1">
                        {res.reason}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {total > 10 && (
              <div className="flex justify-between items-center pt-4">
                <Button
                  variant="outline"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="text-xs text-sand-500">
                  Page {page} of {Math.ceil(total / 10)}
                </span>
                <Button
                  variant="outline"
                  disabled={page * 10 >= total}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>

          {/* Right Column: Decrypted Dossier */}
          <div className="lg:col-span-8">
            {selectedReservation ? (
              <div className="space-y-8">
                <div className="pb-5 border-b border-sand-200 space-y-1">
                  <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
                    Consultation Record ·{' '}
                    {new Date(selectedReservation.startAt).toLocaleDateString(
                      'en-US',
                      {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      }
                    )}
                  </p>
                  <h2 className="font-serif text-3xl font-normal text-sand-900">
                    Patient #{selectedReservation.id.slice(0, 5).toUpperCase()}
                  </h2>
                  {selectedReservation.reason && (
                    <p className="text-sm text-sand-600 pt-1">
                      Reason for visit: {selectedReservation.reason}
                    </p>
                  )}
                </div>

                <HealthDossierViewer
                  healthData={healthData}
                  loadingHealthData={loadingHealthData}
                  healthDataError={healthDataError}
                  healthFolderUnlocked={true}
                  onAccessData={() => {}}
                  sharedByPatient={true}
                />
              </div>
            ) : (
              <div className="py-12 border-b border-sand-200/80">
                <p className="text-sm text-sand-500">
                  Select a shared patient dossier on the left to inspect biomarkers and clinical notes.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
