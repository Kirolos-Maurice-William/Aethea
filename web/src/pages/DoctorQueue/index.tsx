import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@core/auth/useAuth';
import { Button } from '../../components/ui/Button';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { Label } from '../../components/ui/Label';
import {
  medicalApi,
  DoctorSchedule,
  ScheduleSlot,
  PatientHealthData,
  ReservationStatus,
} from '../../services/medicalApi';
import { FeatureHeader } from '../../components/FeatureHeader';
import { HealthDossierViewer } from '../../components/HealthDossierViewer';

export default function DoctorQueue() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [schedules, setSchedules] = useState<DoctorSchedule[]>([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>('');
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<ScheduleSlot | null>(null);

  const [healthData, setHealthData] = useState<PatientHealthData | null>(null);
  const [loadingHealthData, setLoadingHealthData] = useState(false);
  const [healthDataError, setHealthDataError] = useState<string | null>(null);
  const [healthFolderUnlocked, setHealthFolderUnlocked] = useState(false);

  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadSchedules() {
      try {
        setLoading(true);
        const docProfile = await medicalApi.fetchMyDoctorProfile();
        const scheduleResult = await medicalApi.fetchDoctorSchedules(docProfile.id);

        const allSchedules = scheduleResult.schedules;
        setSchedules(allSchedules);

        if (allSchedules.length > 0) {
          const todayStr = new Date().toISOString().split('T')[0];
          const todaySchedule = allSchedules.find(
            (s) => s.scheduleDate.split('T')[0] === todayStr
          );
          const defaultId = todaySchedule ? todaySchedule.id : allSchedules[0].id;
          setSelectedScheduleId(defaultId);
        }
        setError(null);
      } catch (err) {
        console.error('Failed to load schedules:', err);
        setError('Could not retrieve clinical schedules.');
      } finally {
        setLoading(false);
      }
    }

    if (session) {
      void loadSchedules();
    }
  }, [session]);

  useEffect(() => {
    async function loadSlots() {
      if (!selectedScheduleId) return;
      try {
        setLoading(true);
        const slotView = await medicalApi.fetchScheduleSlots(selectedScheduleId);
        setSlots(slotView.slots);

        const firstBooked =
          slotView.slots.find((s) => s.status === 'in_progress') ||
          slotView.slots.find((s) => s.status === 'confirmed') ||
          slotView.slots.find((s) => s.status !== 'available') ||
          null;
        setSelectedSlot(firstBooked);
        setHealthFolderUnlocked(false);
        setHealthData(null);
        setNotes('');
        setError(null);
      } catch (err) {
        console.error('Failed to load schedule slots:', err);
        setError('Error loading queue sequence.');
      } finally {
        setLoading(false);
      }
    }

    void loadSlots();
  }, [selectedScheduleId]);

  const handleAccessHealthData = async (reservationId: string) => {
    try {
      setLoadingHealthData(true);
      setHealthDataError(null);

      const data = await medicalApi.fetchPatientDataForReservation(reservationId);
      setHealthData(data);
      setHealthFolderUnlocked(true);
    } catch (err) {
      setHealthDataError(
        err instanceof Error
          ? err.message
          : 'Medical histories are encrypted and only accessible during the scheduled day of the consultation.'
      );
    } finally {
      setLoadingHealthData(false);
    }
  };

  const handleUpdateStatus = async (
    reservationId: string,
    targetStatus: ReservationStatus
  ) => {
    try {
      setUpdatingStatus(true);
      setError(null);

      await medicalApi.updateReservationStatus(reservationId, targetStatus, notes);

      const slotView = await medicalApi.fetchScheduleSlots(selectedScheduleId);
      setSlots(slotView.slots);

      const updatedSlot = slotView.slots.find(
        (s) => s.reservationId === reservationId
      );
      if (updatedSlot) {
        setSelectedSlot(updatedSlot);
      }

      if (targetStatus === 'completed') {
        setNotes('');
        setHealthFolderUnlocked(false);
        setHealthData(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update consultation status.'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-sand-100 text-sand-500">
            Open
          </span>
        );
      case 'scheduled':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-medium bg-sand-200/70 text-sand-800">
            Waiting
          </span>
        );
      case 'confirmed':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-medium bg-organic-terracotta/50 text-sand-900">
            Arrived
          </span>
        );
      case 'in_progress':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-medium bg-organic-terracotta/85 text-sand-900">
            In Session
          </span>
        );
      case 'completed':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-medium bg-sand-100 text-sand-500">
            Completed
          </span>
        );
      case 'no_show':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-medium bg-sand-200/60 text-sand-600">
            No Show
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-2.5 py-0.5 rounded text-[11px] font-medium bg-sand-200/60 text-sand-500">
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-10 py-8 sm:py-12 space-y-10">
      <FeatureHeader
        eyebrow="Consultation Flow"
        title="Live Queue"
        subtitle="Manage patient arrivals, active consultations, and shared medical dossiers in real time."
      >
        {schedules.length > 0 && (
          <div className="w-full sm:w-auto">
            <Label htmlFor="schedule-select" className="sr-only">
              Select Session
            </Label>
            <FilterSelect
              id="schedule-select"
              value={selectedScheduleId}
              onChange={(e) => setSelectedScheduleId(e.target.value)}
            >
              {schedules.map((s) => {
                const sDate = new Date(s.scheduleDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });
                const clinicName =
                  (s.clinicInfo as { clinicName?: string } | undefined)?.clinicName ??
                  'Clinic';
                return (
                  <option key={s.id} value={s.id}>
                    {sDate} · {clinicName}
                  </option>
                );
              })}
            </FilterSelect>
          </div>
        )}
      </FeatureHeader>

      {error && (
        <div className="px-4 py-3 bg-sand-200/60 rounded-lg text-sm text-sand-800">
          {error}
        </div>
      )}

      {loading && slots.length === 0 ? (
        <div className="py-16 text-sm text-sand-500">Loading patient queue...</div>
      ) : slots.length === 0 ? (
        <div className="py-12 border-b border-sand-200/80 space-y-4">
          <h3 className="font-serif text-2xl font-normal text-sand-900">
            No active sessions found
          </h3>
          <p className="text-sm text-sand-600 max-w-md">
            Generate or publish a clinic session to start managing your live patient queue.
          </p>
          <Button variant="primary" onClick={() => navigate('/clinic-hours')}>
            Open Clinic Hub
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Hairline Queue Sequence */}
          <div className="lg:col-span-5">
            <div className="flex items-baseline justify-between pb-4 border-b border-sand-200">
              <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
                Session Sequence
              </p>
              <span className="text-xs text-sand-500">
                {slots.filter((s) => s.status === 'completed').length} of{' '}
                {slots.filter((s) => s.status !== 'available').length} completed
              </span>
            </div>

            <div className="divide-y divide-sand-200/80 border-b border-sand-200/80 max-h-[620px] overflow-y-auto custom-scrollbar">
              {slots.map((slot) => {
                const startStr = new Date(slot.startAt).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                });
                const isSelected = selectedSlot?.slotIndex === slot.slotIndex;
                const hasBooking = slot.status !== 'available';

                return (
                  <button
                    key={slot.slotIndex}
                    type="button"
                    disabled={!hasBooking}
                    onClick={() => {
                      if (hasBooking) {
                        setSelectedSlot(slot);
                        setHealthFolderUnlocked(false);
                        setHealthData(null);
                      }
                    }}
                    className={`w-full text-left py-4 px-3 transition-colors flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-organic-terracotta/30'
                        : hasBooking
                        ? 'hover:bg-sand-100/60 cursor-pointer'
                        : 'opacity-50 cursor-default'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-sand-500">
                        <span>#{slot.slotIndex + 1}</span>
                        <span>·</span>
                        <span>{startStr}</span>
                        {slot.shareHealthData && (
                          <>
                            <span>·</span>
                            <span className="text-sand-800 font-medium">Dossier Shared</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-medium text-sand-900 truncate">
                        {hasBooking ? slot.patientLabel : 'Open Slot'}
                      </p>
                      {hasBooking && slot.reason && (
                        <p className="text-xs text-sand-500 line-clamp-1">
                          {slot.reason}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 pt-0.5">{getStatusBadge(slot.status)}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Active Consultation Workspace */}
          <div className="lg:col-span-7 space-y-10">
            {selectedSlot ? (
              <>
                <div className="space-y-6">
                  <div className="pb-5 border-b border-sand-200 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
                        Slot #{selectedSlot.slotIndex + 1} ·{' '}
                        {new Date(selectedSlot.startAt).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}{' '}
                        to{' '}
                        {new Date(selectedSlot.endAt).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                      <h2 className="font-serif text-3xl font-normal text-sand-900">
                        {selectedSlot.patientLabel}
                      </h2>
                    </div>
                    <div className="pt-1">{getStatusBadge(selectedSlot.status)}</div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
                      Consultation Reason
                    </p>
                    <p className="text-sm text-sand-800 leading-relaxed">
                      {selectedSlot.reason || 'General clinical consultation.'}
                    </p>
                  </div>

                  {/* Lifecycle Controls */}
                  <div className="pt-4 border-t border-sand-200/80 space-y-4">
                    {selectedSlot.status === 'scheduled' && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <p className="text-xs text-sand-600">
                          Confirm arrival once the patient checks in at reception.
                        </p>
                        <Button
                          variant="primary"
                          disabled={updatingStatus}
                          onClick={() =>
                            void handleUpdateStatus(
                              selectedSlot.reservationId!,
                              'confirmed'
                            )
                          }
                        >
                          {updatingStatus ? 'Updating...' : 'Mark Patient Arrived'}
                        </Button>
                      </div>
                    )}

                    {selectedSlot.status === 'confirmed' && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <p className="text-xs text-sand-600">
                          Patient is in the waiting area and ready to begin the consultation.
                        </p>
                        <Button
                          variant="primary"
                          disabled={updatingStatus}
                          onClick={() =>
                            void handleUpdateStatus(
                              selectedSlot.reservationId!,
                              'in_progress'
                            )
                          }
                        >
                          {updatingStatus ? 'Starting...' : 'Start Consultation'}
                        </Button>
                      </div>
                    )}

                    {selectedSlot.status === 'in_progress' && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label
                            htmlFor="clinical-notes"
                            className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500"
                          >
                            Clinical Observations
                          </Label>
                          <textarea
                            id="clinical-notes"
                            rows={3}
                            className="w-full rounded-lg border border-sand-200/80 bg-surface-card p-3.5 text-sm text-sand-900 placeholder:text-sand-400 focus:border-sand-400 focus:bg-white focus:outline-none"
                            placeholder="Record observations, diagnosis, and follow-up plan..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                          />
                        </div>

                        <div className="flex justify-end">
                          <Button
                            variant="primary"
                            disabled={updatingStatus}
                            onClick={() =>
                              void handleUpdateStatus(
                                selectedSlot.reservationId!,
                                'completed'
                              )
                            }
                          >
                            {updatingStatus ? 'Completing...' : 'Complete Session'}
                          </Button>
                        </div>
                      </div>
                    )}

                    {selectedSlot.status === 'completed' && (
                      <p className="text-xs text-sand-600">
                        This consultation has been completed and checked out.
                      </p>
                    )}
                  </div>
                </div>

                {/* Patient Health Dossier */}
                <div className="pt-6 border-t border-sand-200">
                  <HealthDossierViewer
                    healthData={healthData}
                    loadingHealthData={loadingHealthData}
                    healthDataError={healthDataError}
                    healthFolderUnlocked={healthFolderUnlocked}
                    onAccessData={() =>
                      void handleAccessHealthData(selectedSlot.reservationId!)
                    }
                    sharedByPatient={selectedSlot.shareHealthData ?? false}
                  />
                </div>
              </>
            ) : (
              <div className="py-12 border-b border-sand-200/80">
                <p className="text-sm text-sand-500">
                  Select a booked patient from the sequence on the left to view consultation details.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
