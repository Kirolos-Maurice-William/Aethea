import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Calendar, Clock, MapPin } from 'lucide-react';
import { useAuth } from '@core/auth/useAuth';
import { medicalApi } from '../../services/medicalApi';
import { useDoctorSchedules } from '../../hooks/useDoctors';
import { useNotifications } from '../../hooks/useNotifications';

function getWeekRange(): { start: string; end: string } {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek);
  startOfWeek.setHours(0, 0, 0, 0);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);
  return {
    start: startOfWeek.toISOString().split('T')[0],
    end: endOfWeek.toISOString().split('T')[0],
  };
}

export default function DoctorDashboard() {
  const { session } = useAuth();

  const { data: profile } = useQuery({
    queryKey: ['doctorProfile'],
    queryFn: () => medicalApi.fetchMyDoctorProfile(),
    enabled: !!session,
  });

  const { schedules, loading: isSchedulesLoading } = useDoctorSchedules(profile?.id || '');

  const { data: reviews, isLoading: isReviewsLoading } = useQuery({
    queryKey: ['doctorReviews'],
    queryFn: () => medicalApi.fetchDoctorReviews(),
    enabled: !!session,
  });

  const { data: sharedTotal, isLoading: isSharedLoading } = useQuery({
    queryKey: ['doctorSharedTotal'],
    queryFn: async () => {
      const res = await medicalApi.fetchDoctorSharedRecords(1, 1);
      return res.total;
    },
    enabled: !!session,
  });

  const { notifications } = useNotifications();

  const todayStr = new Date().toISOString().split('T')[0];
  const weekRange = useMemo(() => getWeekRange(), []);

  const weeklyPatientCount = useMemo(() => {
    return schedules
      .filter((s) => {
        const d = s.scheduleDate.split('T')[0];
        return d >= weekRange.start && d <= weekRange.end;
      })
      .reduce((sum, s) => sum + s.bookedCount, 0);
  }, [schedules, weekRange]);

  const upcomingSchedules = useMemo(() => {
    return schedules
      .filter((s) => s.scheduleDate.split('T')[0] >= todayStr && s.isPublished)
      .sort((a, b) => a.scheduleDate.localeCompare(b.scheduleDate));
  }, [schedules, todayStr]);

  const futurePublishedCount = upcomingSchedules.length;
  const recentNotifications = useMemo(() => notifications.slice(0, 4), [notifications]);

  const averageRating = reviews?.averageRating ?? 0;
  const totalReviews = reviews?.totalReviews ?? 0;
  const recentFeedbacks = reviews?.feedbacks?.slice(0, 3) || [];
  const sharedRecordsTotal = sharedTotal ?? 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-10 py-8 sm:py-12 space-y-14">
      {/* Editorial Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-3">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-sand-500">
            Clinical Overview
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-sand-900 tracking-tight leading-[1.1]">
            {profile ? `Dr. ${profile.firstName} ${profile.lastName}` : 'Doctor Workspace'}
          </h1>
          <p className="text-base text-sand-600 max-w-2xl font-light leading-relaxed">
            {profile?.specialty
              ? `${profile.specialty} · ${profile.clinicName || 'Primary Practice'}`
              : 'Manage your live clinic queue, schedules, and shared patient records.'}
          </p>
        </div>

        {profile?.verified && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-organic-terracotta/45 text-sand-900 text-xs font-medium shrink-0">
            Verified Specialist
          </span>
        )}
      </header>

      {/* Open Hairline Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-8">
        <Link
          to="/doctor/queue"
          className="group border-t border-sand-200 pt-5 block transition-colors hover:border-sand-400"
        >
          <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            <span>Weekly Patients</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-sand-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sand-800" />
          </div>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {isSchedulesLoading ? '...' : weeklyPatientCount}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">Booked across active sessions</p>
        </Link>

        <Link
          to="/clinic-hours"
          className="group border-t border-sand-200 pt-5 block transition-colors hover:border-sand-400"
        >
          <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            <span>Clinic Sessions</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-sand-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sand-800" />
          </div>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {isSchedulesLoading ? '...' : futurePublishedCount}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">Upcoming published days</p>
        </Link>

        <Link
          to="/doctor/shared-records"
          className="group border-t border-sand-200 pt-5 block transition-colors hover:border-sand-400"
        >
          <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            <span>Patient Records</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-sand-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sand-800" />
          </div>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {isSharedLoading ? '...' : sharedRecordsTotal}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">Authorized health dossiers</p>
        </Link>

        <Link
          to="/doctor/feedback"
          className="group border-t border-sand-200 pt-5 block transition-colors hover:border-sand-400"
        >
          <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            <span>Patient Rating</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-sand-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sand-800" />
          </div>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {isReviewsLoading ? '...' : totalReviews > 0 ? averageRating.toFixed(1) : 'New'}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">
            {totalReviews > 0 ? `From ${totalReviews} anonymous surveys` : 'No surveys yet'}
          </p>
        </Link>
      </section>

      {/* Two-Column Lower Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-2">
        {/* Left Column: Upcoming Clinic Sessions & Recent Reviews */}
        <section className="lg:col-span-7 space-y-12">
          {/* Upcoming Sessions */}
          <div>
            <div className="flex items-baseline justify-between pb-4 border-b border-sand-200">
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-1">
                  Schedule
                </p>
                <h2 className="font-serif text-2xl font-normal text-sand-900">
                  Upcoming Clinic Sessions
                </h2>
              </div>
              <Link
                to="/clinic-hours"
                className="text-xs font-medium text-sand-600 hover:text-sand-900 transition-colors inline-flex items-center gap-1"
              >
                Manage hub
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isSchedulesLoading ? (
              <p className="py-8 text-sm text-sand-500">Loading clinic sessions...</p>
            ) : upcomingSchedules.length === 0 ? (
              <div className="py-8 border-b border-sand-200/80 space-y-3">
                <p className="text-sm text-sand-600">No upcoming published sessions.</p>
                <Link
                  to="/clinic-hours"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sand-900 hover:text-sand-600 transition-colors"
                >
                  Configure weekly hours
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
                {upcomingSchedules.slice(0, 4).map((s) => {
                  const dateLabel = new Date(s.scheduleDate).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  });
                  const startStr = new Date(s.startAt).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  });
                  const endStr = new Date(s.endAt).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  });
                  const clinicName =
                    (s.clinicInfo as { clinicName?: string } | undefined)?.clinicName ||
                    profile?.clinicName ||
                    'Primary Clinic';

                  return (
                    <div
                      key={s.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-3.5 h-3.5 text-sand-400 shrink-0" />
                          <span className="text-sm font-medium text-sand-900">{dateLabel}</span>
                          <span className="text-xs text-sand-500">
                            {startStr} to {endStr}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 text-xs text-sand-500">
                          <MapPin className="w-3.5 h-3.5 text-sand-400 shrink-0" />
                          <span>{clinicName}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-xs text-sand-700 font-medium">
                          {s.bookedCount} / {s.maxPatients} booked
                        </span>
                        <Link
                          to="/doctor/queue"
                          className="px-3 py-1.5 rounded bg-organic-terracotta/45 hover:bg-organic-terracotta/75 text-sand-900 text-xs font-medium transition-colors"
                        >
                          Open Queue
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Patient Reviews */}
          <div>
            <div className="flex items-baseline justify-between pb-4 border-b border-sand-200">
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-1">
                  Quality
                </p>
                <h2 className="font-serif text-2xl font-normal text-sand-900">
                  Recent Patient Feedback
                </h2>
              </div>
              <Link
                to="/doctor/feedback"
                className="text-xs font-medium text-sand-600 hover:text-sand-900 transition-colors inline-flex items-center gap-1"
              >
                All reviews
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isReviewsLoading ? (
              <p className="py-8 text-sm text-sand-500">Loading feedback...</p>
            ) : recentFeedbacks.length === 0 ? (
              <p className="py-8 text-sm text-sand-500 border-b border-sand-200/80">
                No patient feedback released yet.
              </p>
            ) : (
              <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
                {recentFeedbacks.map((review) => (
                  <div key={review.id} className="py-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-lg text-sand-900">
                        {review.rating.toFixed(1)} / 5.0
                      </span>
                      <span className="text-[11px] text-sand-400">
                        {new Date(review.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="text-sm text-sand-700 leading-relaxed">
                      {review.comments || 'Completed consultation without written remarks.'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Recent Activity & Quick Links */}
        <section className="lg:col-span-5 space-y-10">
          <div>
            <div className="flex items-baseline justify-between pb-4 border-b border-sand-200">
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-1">
                  Updates
                </p>
                <h2 className="font-serif text-2xl font-normal text-sand-900">
                  Recent Activity
                </h2>
              </div>
              <Link
                to="/notifications"
                className="text-xs font-medium text-sand-600 hover:text-sand-900 transition-colors inline-flex items-center gap-1"
              >
                All updates
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentNotifications.length === 0 ? (
              <p className="py-6 text-sm text-sand-500 border-b border-sand-200/80">
                No recent notifications.
              </p>
            ) : (
              <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
                {recentNotifications.map((notif) => (
                  <div key={notif.id} className="py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-sand-900">{notif.title}</p>
                      <span className="text-[11px] text-sand-400 shrink-0">
                        {new Date(notif.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-sand-600 leading-relaxed line-clamp-2">
                      {notif.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2">
            <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
              Quick Actions
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <Link
                to="/doctor/queue"
                className="flex items-center justify-between py-2.5 px-3.5 rounded-lg bg-organic-terracotta/35 hover:bg-organic-terracotta/60 text-xs font-medium text-sand-900 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-sand-700" />
                  Launch Real-Time Queue Tracker
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/clinic-hours"
                className="flex items-center justify-between py-2.5 px-3.5 rounded-lg bg-sand-200/50 hover:bg-sand-200/80 text-xs font-medium text-sand-800 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-sand-600" />
                  Configure Clinic Hours & Locations
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
