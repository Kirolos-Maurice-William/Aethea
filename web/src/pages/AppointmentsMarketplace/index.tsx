import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMarketplaceSchedules } from '../../hooks/useDoctors';
import { useReservations } from '../../hooks/useReservations';
import { useAuth } from '@core/auth/useAuth';
import { useUiNotifications } from '../../contexts/UiNotificationsProvider';
import { decodeJWT } from '@core/auth/auth-utils';
import type { AccountType } from '@core/auth/auth-types';
import { medicalApi, type MarketplaceSchedulePost } from '../../services/medicalApi';
import { cn } from '../../lib/utils';
import { FeatureHeader } from '../../components/FeatureHeader';
import { SearchBar } from '../../components/ui/SearchBar';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { MEDICAL_SPECIALTIES } from '../../constants/medicalSpecialties';
import { Stethoscope } from 'lucide-react';

const SPECIALTIES = [
  'All Specialties',
  ...MEDICAL_SPECIALTIES,
];

function getMapLink(locationUrl: string | null | undefined, address: string | null | undefined): string | null {
  if (locationUrl && locationUrl.trim()) {
    return locationUrl.trim();
  }
  if (!address || !address.trim()) {
    return null;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

function getAccountType(accessToken?: string): AccountType | null {
  if (!accessToken) return null;
  const decoded = decodeJWT(accessToken);
  if (!decoded || typeof decoded !== 'object') return null;
  const claim = (decoded as { account_type?: unknown }).account_type;
  return claim === 'patient' || claim === 'doctor' || claim === 'pharmacist' || claim === 'admin' ? claim : null;
}

function resolveAccountType(tokenAccountType: AccountType | null, profileAccountType: AccountType | null | undefined): AccountType | null {
  return tokenAccountType ?? profileAccountType ?? null;
}

function ReserveModal({
  post,
  patientCoords,
  onClose,
  onBooked,
}: {
  post: MarketplaceSchedulePost;
  patientCoords: { lat: number; lng: number } | null;
  onClose: () => void;
  onBooked: () => void;
}) {
  const { book } = useReservations();
  const { notifySuccess, notifyError } = useUiNotifications();
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [shareHealthData, setShareHealthData] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [travelDurationSeconds, setTravelDurationSeconds] = useState<number | null>(null);

  const isBookingClosed = useMemo(() => {
    const startAtDate = new Date(post.schedule.startAt);
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    
    const slotParts = formatter.formatToParts(startAtDate);
    const slotY = Number(slotParts.find(p => p.type === 'year')?.value);
    const slotM = Number(slotParts.find(p => p.type === 'month')?.value);
    const slotD = Number(slotParts.find(p => p.type === 'day')?.value);

    const nowParts = formatter.formatToParts(new Date());
    const nowY = Number(nowParts.find(p => p.type === 'year')?.value);
    const nowM = Number(nowParts.find(p => p.type === 'month')?.value);
    const nowD = Number(nowParts.find(p => p.type === 'day')?.value);

    const isDayBeforeOrEarlier =
      nowY < slotY ||
      (nowY === slotY && nowM < slotM) ||
      (nowY === slotY && nowM === slotM && nowD < slotD);

    return !isDayBeforeOrEarlier;
  }, [post.schedule.startAt]);

  const clinicInfo = post.schedule.clinicInfo as {
    clinicName?: string;
    city?: string;
    consultFee?: number;
    address?: string;
    locationUrl?: string;
  } | null | undefined;

  const clinicAddress = clinicInfo?.address || post.doctor.address || [clinicInfo?.clinicName || post.doctor.clinicName, clinicInfo?.city || post.doctor.city].filter(Boolean).join(', ');
  const slotDurationMs = post.schedule.slotDurationMins * 60_000;

  const activeSlotsCount = useMemo(() => {
    if (isBookingClosed) return 0;
    let count = 0;
    const now = Date.now();
    for (let i = 0; i < post.schedule.maxPatients; i++) {
      if (post.schedule.bookedSlotIndexes.includes(i)) continue;
      const slotStart = new Date(post.schedule.startAt).getTime() + i * slotDurationMs;
      if (slotStart > now) {
        count++;
      }
    }
    return count;
  }, [post.schedule.maxPatients, post.schedule.bookedSlotIndexes, post.schedule.startAt, slotDurationMs, isBookingClosed]);

  useEffect(() => {
    if (!patientCoords || !clinicAddress) return;

    let isMounted = true;
    const loadTravelTime = async () => {
      try {
        const candidates = await medicalApi.fetchAddressCandidates(clinicAddress);
        if (candidates && candidates.length > 0 && isMounted) {
          const clinicLat = candidates[0].location.lat;
          const clinicLng = candidates[0].location.lng;

          const route = await medicalApi.fetchFastestRoute({
            originLat: patientCoords.lat,
            originLng: patientCoords.lng,
            destinationLat: clinicLat,
            destinationLng: clinicLng,
          });
          
          if (isMounted) {
            setTravelDurationSeconds(route.durationSeconds);
          }
        }
      } catch (err) {
        console.error('Error fetching travel time:', err);
      }
    };

    void loadTravelTime();

    return () => {
      isMounted = false;
    };
  }, [patientCoords, clinicAddress]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSlotIndex === null || !reason.trim()) return;
    setSubmitting(true);
    try {
      await book({
        doctorScheduleId: post.schedule.id,
        slotIndex: selectedSlotIndex,
        reason: reason.trim(),
        shareHealthData,
        patientLat: patientCoords?.lat,
        patientLng: patientCoords?.lng,
      });
      notifySuccess(
        'Appointment booked',
        `Your reservation with Dr. ${post.doctor.firstName} ${post.doctor.lastName} is confirmed.`,
      );
      onBooked();
    } catch (err) {
      notifyError(
        'Booking failed',
        `We could not complete your reservation. ${err instanceof Error ? err.message : 'Unknown error'}`
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface-card">
      {/* Header Section */}
      <div className="relative p-8 pb-6 border-b border-sand-200/70">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-lg bg-organic-terracotta/40 flex items-center justify-center text-sand-800 shrink-0">
            <Stethoscope size={22} strokeWidth={1.5} />
          </div>
          <div>
            <span className="text-[10px] font-medium text-sand-500 uppercase tracking-[0.2em] block mb-0.5">Appointment Booking</span>
            <h3 className="font-serif text-2xl font-semibold text-sand-900 tracking-tight m-0">Dr. {post.doctor.firstName} {post.doctor.lastName}</h3>  
            <p className="text-xs font-medium text-sand-500 mt-0.5 uppercase tracking-wider">{post.doctor.specialty}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 items-center text-xs text-sand-600 pt-2">
          <span>
            {new Date(post.schedule.scheduleDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
          {clinicAddress && (
            <>
              <span className="text-sand-300">·</span>
              <span className="truncate max-w-[260px]">{clinicAddress}</span>
            </>
          )}
          {travelDurationSeconds !== null && (
            <>
              <span className="text-sand-300">·</span>
              <span className="font-medium text-sand-800">
                Est. travel: {Math.round(travelDurationSeconds / 60)} mins
              </span>
            </>
          )}
        </div>
      </div>

      <div className="p-8 space-y-8 overflow-y-auto max-h-[65vh] custom-scrollbar">
        {/* Slot Selection */}
        <section>
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-[11px] font-semibold text-sand-500 uppercase tracking-[0.16em]">
              {post.schedule.bookingMode === 'token' ? 'Select Walk-in Queue Ticket' : 'Select Time Slot'}
            </h4>
            <span className="text-xs font-medium text-sand-600">
              {activeSlotsCount} {post.schedule.bookingMode === 'token' ? 'tickets' : 'slots'} open
            </span>
          </div>

          {isBookingClosed && (
            <p className="mb-4 text-sand-600 text-xs leading-relaxed border-l-2 border-sand-400 pl-3 py-1">
              Booking is closed for today. Appointments must be booked at least the day before the schedule date.
            </p>
          )}

          {activeSlotsCount === 0 && !isBookingClosed && (
            <p className="mb-4 text-xs font-medium text-sand-500">
              {post.schedule.bookingMode === 'token' ? 'Walk-in Queue has no active tickets for this date.' : 'No active appointments remaining for this date.'}
            </p>
          )}
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {Array.from({ length: post.schedule.maxPatients }, (_, i) => i).map((slotIndex) => {
              const slotStart = new Date(new Date(post.schedule.startAt).getTime() + slotIndex * slotDurationMs);
              const isBooked = post.schedule.bookedSlotIndexes.includes(slotIndex);
              const isPast = slotStart.getTime() < Date.now() || isBookingClosed;
              const isSelected = selectedSlotIndex === slotIndex;

              let buttonClasses = "";
              let content = null;
              let isDisabled = false;

              if (isBooked) {
                isDisabled = true;
                buttonClasses = "bg-sand-100/60 border-sand-200/60 text-sand-400 cursor-not-allowed";
                content = (
                  <>
                    <p className="text-xs font-semibold text-sand-500">
                      {post.schedule.bookingMode === 'token'
                        ? `Ticket #${slotIndex + 1}`
                        : slotStart.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true })}
                    </p>
                    <p className="text-[10px] mt-0.5 text-sand-400 uppercase tracking-wider">Reserved</p>
                  </>
                );
              } else if (isPast) {
                isDisabled = true;
                buttonClasses = "bg-sand-100/40 border-sand-200/40 text-sand-400 cursor-not-allowed opacity-60";
                content = (
                  <>
                    <p className="text-xs font-semibold text-sand-400">
                      {post.schedule.bookingMode === 'token'
                        ? `Ticket #${slotIndex + 1}`
                        : slotStart.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true })}
                    </p>
                    <p className="text-[10px] mt-0.5 text-sand-400 uppercase tracking-wider">
                      {isBookingClosed ? 'Closed' : 'Passed'}
                    </p>
                  </>
                );
              } else {
                buttonClasses = isSelected
                  ? "bg-sand-900 border-sand-900 text-white"
                  : "bg-surface border-sand-200 hover:border-sand-400 text-sand-900";
                content = post.schedule.bookingMode === 'token' ? (
                  <>
                    <p className={cn("text-xs font-semibold", isSelected ? "text-white" : "text-sand-900")}>
                      Ticket #{slotIndex + 1}
                    </p>
                    <p className={cn("text-[10px] mt-0.5", isSelected ? "text-sand-200" : "text-sand-500")}>
                      ~{slotIndex * 15}m wait
                    </p>
                  </>
                ) : (
                  <>
                    <p className={cn("text-xs font-semibold", isSelected ? "text-white" : "text-sand-900")}>
                      {slotStart.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true })}
                    </p>
                    <p className={cn("text-[10px] mt-0.5", isSelected ? "text-sand-200" : "text-sand-500")}>
                      {post.schedule.slotDurationMins} mins
                    </p>
                  </>
                );
              }

              return (
                <button
                  key={slotIndex}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => setSelectedSlotIndex(slotIndex)}
                  className={cn(
                    "p-3 rounded-md border transition-colors text-center min-h-[64px] flex flex-col items-center justify-center",
                    buttonClasses
                  )}
                >
                  {content}
                </button>
              );
            })}
          </div>
        </section>

        {activeSlotsCount > 0 && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Reason for Visit */}
            <div>
              <h4 className="text-[11px] font-semibold text-sand-500 uppercase tracking-[0.16em] mb-3">Consultation Notes</h4>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly describe your symptoms or reason for the visit..."
                required
                className="w-full bg-surface border border-sand-200/80 rounded-lg p-3.5 text-sm text-sand-900 placeholder:text-sand-400 focus:bg-white focus:border-sand-400 transition-colors outline-none min-h-[96px]"
              />
            </div>

            {/* Health Data Sharing (Minimalist toggle row) */}
            <div 
              onClick={() => setShareHealthData(!shareHealthData)}
              className="py-3 border-y border-sand-200/80 cursor-pointer flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-semibold text-sand-900">Share Health Records</p>
                <p className="text-xs text-sand-500 mt-0.5">Allow Dr. {post.doctor.lastName} to review your lab reports during this visit</p>
              </div>
              <div className={cn(
                "w-5 h-5 rounded border flex items-center justify-center transition-colors shrink-0",
                shareHealthData ? "border-sand-900 bg-sand-900" : "border-sand-300 bg-white"
              )}>
                {shareHealthData && <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" /></svg>}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button 
                type="button" 
                onClick={onClose}
                className="flex-1 px-6 py-3 text-xs font-semibold text-sand-500 uppercase tracking-widest hover:text-sand-800 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={submitting || selectedSlotIndex === null || !reason.trim()}
                className="flex-[1.5] px-8 py-3 bg-sand-900 text-white text-xs font-semibold uppercase tracking-widest rounded-md hover:bg-sand-800 transition-colors disabled:opacity-40"
              >
                {submitting ? 'Processing...' : 'Confirm Appointment'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AppointmentsMarketplacePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session, profile } = useAuth();
  const accountType = resolveAccountType(getAccountType(session?.access_token), profile?.accountType);
  const canBook = accountType !== 'admin';

  const [search, setSearch] = useState(() => searchParams.get('search') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [specialty, setSpecialty] = useState(() => {
    const specialtyParam = searchParams.get('specialty');
    return specialtyParam && SPECIALTIES.includes(specialtyParam) ? specialtyParam : 'All Specialties';
  });
  const [city, setCity] = useState(() => searchParams.get('city') ?? '');
  const [date, setDate] = useState(() => searchParams.get('date') ?? '');
  const [selectedPost, setSelectedPost] = useState<MarketplaceSchedulePost | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [alertMessages, setAlertMessages] = useState<Record<string, string>>({});
  const [alertLoading, setAlertLoading] = useState<Record<string, boolean>>({});
  const [patientCoords, setPatientCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPatientCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => {},
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  }, []);

  const { posts, loading, error, search: searchPosts } = useMarketplaceSchedules();
  const { alertOnAvailability } = useReservations();

  const clearFilters = () => {
    setSearch('');
    setCity('');
    setDate('');
    setSpecialty('All Specialties');
  };

  const emptyState = useMemo(() => {
    if (accountType === 'doctor') {
      return {
        message: 'No published schedule posts match the current filters.',
        hint: 'Create or publish availability from Clinic Hub so patients can book.',
        showDoctorAction: true,
      };
    }

    return {
      message: 'No doctor schedules match your current filters.',
      hint: 'Try clearing filters or choosing a different date or city.',
      showDoctorAction: false,
    };
  }, [accountType]);

  const handleAlertSubscription = async (doctorScheduleId: string) => {
    setAlertLoading((prev) => ({ ...prev, [doctorScheduleId]: true }));
    try {
      const message = await alertOnAvailability(doctorScheduleId);
      setAlertMessages((prev) => ({ ...prev, [doctorScheduleId]: message }));
    } catch (err) {
      setAlertMessages((prev) => ({
        ...prev,
        [doctorScheduleId]: err instanceof Error ? err.message : 'Failed to subscribe to availability alerts',
      }));
    } finally {
      setAlertLoading((prev) => ({ ...prev, [doctorScheduleId]: false }));
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    void searchPosts({
      search: debouncedSearch || undefined,
      specialty: specialty === 'All Specialties' ? undefined : specialty,
      city: city.trim() || undefined,
      date: date || undefined,
      page: 1,
      limit: 50,
    });
  }, [debouncedSearch, specialty, city, date, searchPosts]);

  return (
    <div className="max-w-5xl mx-auto p-10 space-y-12">
      <FeatureHeader title="Book a Doctor" subtitle="Schedule an appointment with specialists in your area" />

      {!canBook && (
        <p className="text-sand-600 m-0 mb-4 text-sm">Admin accounts are read-only and cannot create bookings.</p>
      )}

      {/* Unified Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="flex-1">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search doctor name, specialty, clinic, city..."
            className="!max-w-none !mb-0"
          />
        </div>
        
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <FilterSelect
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            aria-label="Filter by specialty"
          >
            {SPECIALTIES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </FilterSelect>

          <input
            className="h-11 w-full sm:w-[150px] border border-sand-200/80 rounded-lg px-3.5 text-sm bg-surface-card text-sand-800 placeholder:text-sand-400 focus:outline-none focus:border-sand-400 focus:bg-white transition-colors"
            type="text"
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <input
            className="h-11 w-full sm:w-[155px] border border-sand-200/80 rounded-lg px-3.5 text-sm bg-surface-card text-sand-800 focus:outline-none focus:border-sand-400 focus:bg-white transition-colors"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="text-red-600 text-sm">{error}</div>}
      {loading ? (
        <p className="text-sand-500 text-sm">Loading availability...</p>
      ) : posts.length === 0 ? (
        <div className="border-t border-sand-200 py-10">
          <p className="text-sand-900 font-medium m-0">{emptyState.message}</p>
          <p className="m-0 mt-1.5 text-sand-500 text-sm">{emptyState.hint}</p>     
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" className="border border-sand-300 text-sand-700 hover:bg-sand-100/60 px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-wider transition-colors" onClick={clearFilters}>
              Clear Filters
            </button>
            {emptyState.showDoctorAction && (
              <button
                type="button"
                className="bg-sand-900 text-white hover:bg-sand-800 px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-wider transition-colors"
                onClick={() => navigate('/clinic-hours')}
              >
                Open Clinic Hours
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {posts.map((post) => {
            const now = Date.now();
            const slotDurationMs = post.schedule.slotDurationMins * 60_000;
            const startMs = new Date(post.schedule.startAt).getTime();
            const activeSlotsCount = Array.from({ length: post.schedule.maxPatients }, (_, i) => i)
              .filter(i => {
                if (post.schedule.bookedSlotIndexes.includes(i)) return false;
                const slotStart = startMs + i * slotDurationMs;
                return slotStart > now;
              }).length;
            const name = `Dr. ${post.doctor.firstName} ${post.doctor.lastName}`;
            const clinicInfo = post.schedule.clinicInfo as {
              clinicName?: string;
              city?: string;
              consultFee?: number;
              address?: string;
              locationUrl?: string;
            } | null | undefined;

            const locationValue = clinicInfo?.address || post.doctor.address || [clinicInfo?.clinicName || post.doctor.clinicName, clinicInfo?.city || post.doctor.city].filter(Boolean).join(', ');
            const location = locationValue || 'Location unknown';
            const clinicMapLink = getMapLink(clinicInfo?.locationUrl || post.doctor.locationUrl, locationValue);
            const consultFee = clinicInfo?.consultFee ?? post.doctor.consultFee;

            return (
              <div key={post.schedule.id} className="bg-surface-card rounded-lg border border-sand-200/70 p-6 flex flex-col justify-between transition-colors hover:border-sand-300"> 
                <div>
                  {/* Iconized Doctor Header (No giant photo box) */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-lg bg-organic-terracotta/40 text-sand-800 flex items-center justify-center shrink-0">
                        <Stethoscope size={20} strokeWidth={1.5} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="m-0 font-serif text-2xl font-medium text-sand-900 leading-tight truncate">{name}</h3>
                        <p className="m-0 mt-0.5 text-xs font-medium uppercase tracking-[0.14em] text-sand-500">{post.doctor.specialty}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-semibold text-sand-900">
                        {consultFee ? `${consultFee} EGP` : 'Free'}
                      </span>
                      <span className="block text-[10px] uppercase tracking-wider text-sand-400">Consult</span>
                    </div>
                  </div>

                  {/* Clean Hairline Details */}
                  <div className="border-t border-sand-200/70 pt-4 mt-5 space-y-2.5 text-xs text-sand-600">
                    <div className="flex justify-between gap-4">
                      <span className="text-sand-400 uppercase tracking-wider font-medium">Schedule</span>
                      <span className="text-sand-800 font-medium text-right">
                        {new Date(post.schedule.scheduleDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        {' · '}
                        {post.schedule.bookingMode === 'token' ? (
                          <>Starts {new Date(post.schedule.startAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</>
                        ) : (
                          <>{new Date(post.schedule.startAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} – {new Date(post.schedule.endAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</>
                        )}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-sand-400 uppercase tracking-wider font-medium">Location</span>
                      <div className="text-right truncate max-w-[65%]">
                        <span className="text-sand-700">{location}</span>
                        {clinicMapLink && (
                          <a className="ml-2 text-sand-800 underline hover:text-sand-900" href={clinicMapLink} target="_blank" rel="noreferrer">
                            Map
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-sand-400 uppercase tracking-wider font-medium">Availability</span>
                      <span className="text-sand-800 font-medium">
                        {activeSlotsCount} of {post.schedule.maxPatients} {post.schedule.bookingMode === 'token' ? 'tickets' : 'slots'} open
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-5 mt-5 border-t border-sand-200/50 flex flex-col gap-2">
                  <button
                    className="w-full h-10 bg-sand-900 text-white rounded-md px-4 text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer hover:bg-sand-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    type="button"
                    disabled={!canBook || activeSlotsCount <= 0}
                    onClick={() => {
                      setSelectedPost(post);
                      setBookingSuccess(false);
                    }}
                  >
                    {activeSlotsCount <= 0 ? 'Fully Booked' : canBook ? 'Reserve Slot' : 'Read Only'}
                  </button>
                  {activeSlotsCount <= 0 && canBook && (
                    <button
                      className="w-full h-9 bg-transparent text-sand-700 border border-sand-300 rounded-md px-4 text-xs font-medium cursor-pointer hover:bg-sand-100/60 transition-colors"
                      type="button"
                      disabled={alertLoading[post.schedule.id] === true}      
                      onClick={() => void handleAlertSubscription(post.schedule.id)}
                    >
                      {alertLoading[post.schedule.id] ? 'Saving...' : 'Notify When Available'}
                    </button>
                  )}
                  {alertMessages[post.schedule.id] && (
                    <p className="m-0 mt-1 text-xs text-sand-500 text-center">{alertMessages[post.schedule.id]}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Slide-out Drawer for Booking */}
      <div 
        className={cn(
          "fixed inset-0 bg-sand-900/30 backdrop-blur-sm z-[150] transition-opacity duration-300",
          selectedPost ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setSelectedPost(null)}
      />
      <div
        className={cn(
          "fixed inset-y-0 right-0 w-full sm:max-w-[520px] bg-surface-card border-l border-sand-200 z-[160] flex flex-col shadow-xl transition-transform duration-300 ease-in-out transform overflow-hidden",
          selectedPost ? "translate-x-0" : "translate-x-full"
        )}
      >
        {selectedPost && (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="flex items-center justify-between px-8 py-5 border-b border-sand-200/70 bg-surface-card shrink-0">
              <h2 className="font-serif text-xl font-medium text-sand-900">Reserve Appointment</h2>
              <button 
                type="button" 
                onClick={() => setSelectedPost(null)}
                className="w-9 h-9 rounded-md hover:bg-sand-100 flex items-center justify-center text-sand-500 transition-colors"
                aria-label="Close drawer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              {bookingSuccess ? (
                <div className="p-8 space-y-3">
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-olive-700">Confirmed</p>
                  <h3 className="text-2xl font-serif font-medium text-sand-900">Your appointment is reserved.</h3>
                  <p className="text-sm text-sand-600 leading-relaxed">You can track your live clinic turn and manage your booking in My Appointments.</p>
                </div>
              ) : (
                <ReserveModal
                  post={selectedPost}
                  patientCoords={patientCoords}
                  onClose={() => setSelectedPost(null)}
                  onBooked={() => {
                    setBookingSuccess(true);
                    void searchPosts({
                      search: debouncedSearch || undefined,
                      specialty: specialty === 'All Specialties' ? undefined : specialty,
                      city: city.trim() || undefined,
                      date: date || undefined,
                      page: 1,
                      limit: 50,
                    });
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
