import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReservations } from '../../hooks/useReservations';
import { useUiNotifications } from '../../contexts/UiNotificationsProvider';
import { cn } from '../../lib/utils';
import { FeatureHeader } from '../../components/FeatureHeader';
import { LiveQueueTracker } from '../../components/LiveQueueTracker';
import { Calendar, MapPin, DollarSign, Clock, FileText, XCircle, Stethoscope, Ticket } from 'lucide-react';

const STATUS_CLASSES: Record<string, string> = {
  scheduled: 'bg-organic-terracotta/45 text-sand-800',
  confirmed: 'bg-organic-terracotta/65 text-sand-900',
  in_progress: 'bg-organic-terracotta/80 text-sand-900',
  completed: 'bg-sand-200/70 text-sand-700',
  cancelled: 'bg-sand-200/60 text-sand-500',
  no_show: 'bg-sand-200/60 text-sand-500',
};

function buildMapsSearchLink(address: string | null | undefined): string | null {
  if (!address || !address.trim()) {
    return null;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export default function ReservationsPage() {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const { reservations, loading, error, cancel } = useReservations(activeTab);
  const { notifySuccess, notifyError } = useUiNotifications();
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const displayedReservations = useMemo(
    () => [...reservations].sort((a, b) => 
      activeTab === 'upcoming' 
        ? new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
        : new Date(b.startAt).getTime() - new Date(a.startAt).getTime()
    ),
    [reservations, activeTab]
  );

  const handleCancel = async (id: string, deadline: string) => {
    if (new Date() > new Date(deadline)) {
      setCancelError('Cancellation deadline has passed (24-hour window).');
      return;
    }
    setCancelling(id);
    setCancelError(null);
    try {
      await cancel(id);
      notifySuccess('Reservation cancelled', 'Your appointment was cancelled successfully.');
    } catch (err) {
      notifyError(
        'Cancellation failed',
        `Unable to cancel this reservation. ${err instanceof Error ? err.message : 'Unknown error'}`
      );
      setCancelError(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setCancelling(null);
    }
  };

  const canCancel = (status: string, deadline: string) =>
    !['cancelled', 'completed', 'no_show'].includes(status) &&
    new Date() < new Date(deadline);

  const renderReservationCard = (res: typeof reservations[number]) => {
    const doctorName = res.doctor
      ? `Dr. ${res.doctor.firstName} ${res.doctor.lastName}`
      : 'Scheduled Specialist';
    const specialty = res.doctor?.specialty ?? 'Specialist';
    const clinic = res.doctor?.clinicName ?? res.doctor?.city ?? 'Clinic';
    const clinicAddress = res.doctor?.address ?? null;
    const mapLink = buildMapsSearchLink(clinicAddress ?? clinic);
    
    const isActiveQueue = !['cancelled', 'no_show', 'completed'].includes(res.status);

    return (
      <div 
        key={res.id} 
        className={cn(
          "bg-surface-card border border-sand-200/80 rounded-lg p-6 transition-colors",
          res.status === 'cancelled' && "opacity-70"
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-start gap-5">
          {/* Iconized Doctor Avatar */}
          <div className="flex-shrink-0 flex items-center gap-4 sm:flex-col sm:items-center">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg bg-organic-terracotta/40 flex items-center justify-center text-sand-800">
              <Stethoscope size={22} strokeWidth={1.5} />
            </div>
            <div className="sm:hidden flex flex-col">
              <h3 className="text-base font-medium text-sand-900">{doctorName}</h3>
              <p className="text-xs text-sand-500">{specialty}</p>
            </div>
          </div>

          <div className="flex-1 space-y-4">
            {/* Header info (Desktop) */}
            <div className="hidden sm:flex justify-between items-start">
              <div>
                <h3 className="font-serif text-xl font-normal text-sand-900">{doctorName}</h3>
                <p className="text-xs text-sand-500 mt-0.5">{specialty}</p>
              </div>
              <span className={cn('inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium capitalize', STATUS_CLASSES[res.status] || 'bg-sand-200/70 text-sand-700')}>
                {res.status.replace(/_/g, ' ')}
              </span>
            </div>

            {/* Mobile Status Badge */}
            <div className="sm:hidden">
              <span className={cn('inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium capitalize', STATUS_CLASSES[res.status] || 'bg-sand-200/70 text-sand-700')}>
                {res.status.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4 pt-1">
              <div className="flex items-center gap-2.5 text-sm text-sand-700">
                <div className="w-5 flex justify-center text-sand-400"><MapPin size={15} /></div>
                <span className="text-sand-800">{clinic}</span>
              </div>
              
              {res.doctorSchedule?.bookingMode === 'token' ? (
                <div className="flex items-center gap-2.5 text-sm text-sand-700">
                  <div className="w-5 flex justify-center text-sand-400"><Ticket size={15} /></div>
                  <span className="text-sand-800">Queue Token #{res.slotIndex + 1}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 text-sm text-sand-700">
                  <div className="w-5 flex justify-center text-sand-400"><Calendar size={15} /></div>
                  <span className="text-sand-800">
                    {new Date(res.startAt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                </div>
              )}

              {res.doctor?.consultFee && (
                <div className="flex items-center gap-2.5 text-sm text-sand-700">
                  <div className="w-5 flex justify-center text-sand-400"><DollarSign size={15} /></div>
                  <span className="text-sand-800">{res.doctor.consultFee} EGP</span>
                </div>
              )}

              {res.doctorSchedule?.bookingMode !== 'token' && (
                <div className="flex items-center gap-2.5 text-sm text-sand-700">
                  <div className="w-5 flex justify-center text-sand-400"><Clock size={15} /></div>
                  <span className="text-sand-800">
                    {new Date(res.startAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </span>
                </div>
              )}

              {res.reason && (
                <div className="flex items-start gap-2.5 text-sm text-sand-600 sm:col-span-2 mt-1">
                  <div className="w-5 flex justify-center text-sand-400 mt-0.5"><FileText size={15} /></div>
                  <span className="line-clamp-2">{res.reason}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-4 mt-2 border-t border-sand-200/70">
              {canCancel(res.status, res.cancelDeadlineAt) && (
                <button
                  className="inline-flex items-center gap-1.5 rounded-md bg-sand-200/60 px-3.5 py-2 text-xs font-medium text-sand-700 transition-colors hover:bg-sand-300/60 hover:text-sand-900 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={cancelling === res.id}
                  onClick={() => handleCancel(res.id, res.cancelDeadlineAt)}
                >
                  <XCircle size={14} />
                  {cancelling === res.id ? 'Cancelling...' : 'Cancel Appointment'}
                </button>
              )}
              {mapLink && (
                <a className="inline-flex items-center gap-1.5 rounded-md bg-organic-terracotta/35 px-3.5 py-2 text-xs font-medium text-sand-800 transition-colors hover:bg-organic-terracotta/60 hover:text-sand-900" href={mapLink} target="_blank" rel="noreferrer">
                  <MapPin size={14} />
                  Get Directions
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Live Queue Tracker - Flat integrated section */}
        {isActiveQueue && (
          <LiveQueueTracker scheduleId={res.doctorScheduleId} />
        )}
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-10 space-y-10">
      <FeatureHeader title="My Appointments" subtitle="Manage your upcoming and past medical reservations" />

      <div className="flex items-center gap-6 border-b border-sand-200" role="tablist" aria-label="Appointment Filters">
        {(['upcoming', 'past', 'cancelled'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={cn(
              'pb-3 text-sm font-medium transition-colors capitalize border-b-2 -mb-px',
              activeTab === tab 
                ? 'border-sand-900 text-sand-900' 
                : 'border-transparent text-sand-500 hover:text-sand-800'
            )}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
            {activeTab === tab && (
              <span className="ml-2 text-xs text-sand-500">
                ({displayedReservations.length})
              </span>
            )}
          </button>
        ))}
      </div>

      {(error || cancelError) && (
        <div className="rounded-lg bg-sand-200/60 px-4 py-3 text-sand-800 text-sm flex items-center gap-2">
          <XCircle size={18} />
          <span>{error ?? cancelError}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-sand-200 border-t-sand-800" />
        </div>
      ) : displayedReservations.length === 0 ? (
        <div className="py-12 border-b border-sand-200/80 text-center">
          <div className="w-12 h-12 bg-organic-terracotta/35 text-sand-700 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Calendar size={22} />
          </div>
          <h3 className="font-serif text-2xl font-normal text-sand-900 mb-2">No {activeTab} appointments</h3>
          <p className="text-sm text-sand-600 mb-6 max-w-md mx-auto">
            {activeTab === 'upcoming' 
               ? "You haven't scheduled any upcoming medical visits yet."
               : `You don't have any ${activeTab} medical reservations.`}
          </p>
          {activeTab === 'upcoming' && (
            <Link to="/book-doctor" className="inline-flex items-center justify-center rounded-md bg-organic-terracotta/50 px-5 py-2.5 text-xs font-medium text-sand-900 transition-colors hover:bg-organic-terracotta/75">
              Browse Specialists
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-5">
          {displayedReservations.map(renderReservationCard)}
        </div>
      )}
    </div>
  );
}
