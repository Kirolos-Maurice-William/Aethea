import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, Clock, MapPin, Stethoscope } from 'lucide-react';
import { useAuth } from '@core/auth/useAuth';
import { useLabTests, useLabFeedbacks } from '../../hooks/useLabTests';
import { useReservations } from '../../hooks/useReservations';
import { useNotifications } from '../../hooks/useNotifications';

export default function DashboardPage() {
  const { session } = useAuth();
  const user = session?.user as Record<string, unknown> | undefined;
  const firstName = (user?.firstName as string) || 'Patient';

  const { labTests, loading: labsLoading } = useLabTests();
  const { feedbacks } = useLabFeedbacks();
  const { reservations: upcomingReservations, loading: reservationsLoading } = useReservations('upcoming');
  const { notifications, unreadCount } = useNotifications();

  const flaggedLabs = useMemo(
    () => labTests.filter((test) => test.status !== 'normal'),
    [labTests]
  );

  const uniqueMedicinesCount = useMemo(() => {
    const meds = new Set<string>();
    feedbacks.forEach((fb) => {
      fb.relatedMedicines?.forEach((m: string) => meds.add(m));
    });
    return meds.size;
  }, [feedbacks]);

  const nextReservation = useMemo(() => {
    if (!upcomingReservations.length) return null;
    return [...upcomingReservations].sort(
      (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
    )[0];
  }, [upcomingReservations]);

  const latestFeedback = feedbacks[0] ?? null;
  const recentNotifications = notifications.slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-10 py-8 sm:py-12 space-y-14">
      {/* Editorial Header */}
      <header className="space-y-3">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-sand-500">
          Personal Health Overview
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-sand-900 tracking-tight leading-[1.1]">
          Welcome back, {firstName}.
        </h1>
        <p className="text-base text-sand-600 max-w-2xl font-light leading-relaxed">
          A calm summary of your recent biomarkers, guided regimens, and scheduled care.
        </p>
      </header>

      {/* Open Hairline Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-8">
        <Link
          to="/lab-results"
          className="group border-t border-sand-200 pt-5 block transition-colors hover:border-sand-400"
        >
          <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            <span>Biomarkers</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-sand-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sand-800" />
          </div>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {labsLoading ? '...' : labTests.length}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">
            {flaggedLabs.length > 0
              ? `${flaggedLabs.length} outside optimal range`
              : 'All within optimal range'}
          </p>
        </Link>

        <Link
          to="/medicines"
          className="group border-t border-sand-200 pt-5 block transition-colors hover:border-sand-400"
        >
          <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            <span>Medicine Guide</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-sand-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sand-800" />
          </div>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {uniqueMedicinesCount}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">
            {latestFeedback ? latestFeedback.condition : 'Mapped from lab findings'}
          </p>
        </Link>

        <Link
          to="/my-appointments"
          className="group border-t border-sand-200 pt-5 block transition-colors hover:border-sand-400"
        >
          <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            <span>Appointments</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-sand-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sand-800" />
          </div>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {reservationsLoading ? '...' : upcomingReservations.length}
          </p>
          <p className="text-xs text-sand-500 mt-1.5 truncate">
            {nextReservation?.doctor
              ? `Next: Dr. ${nextReservation.doctor.lastName}`
              : 'No upcoming visits'}
          </p>
        </Link>

        <Link
          to="/notifications"
          className="group border-t border-sand-200 pt-5 block transition-colors hover:border-sand-400"
        >
          <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            <span>Updates</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-sand-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sand-800" />
          </div>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {unreadCount > 0 ? unreadCount : notifications.length}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
          </p>
        </Link>
      </section>

      {/* Main Editorial Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-2">
        {/* Left Column: Biomarkers & Clinical Synthesis */}
        <section className="lg:col-span-7 space-y-8">
          <div>
            <div className="flex items-baseline justify-between pb-4 border-b border-sand-200">
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-1">
                  Laboratory Insights
                </p>
                <h2 className="font-serif text-2xl font-normal text-sand-900">
                  Biomarkers Requiring Attention
                </h2>
              </div>
              <Link
                to="/lab-results"
                className="text-xs font-medium text-sand-600 hover:text-sand-900 transition-colors inline-flex items-center gap-1"
              >
                All results
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {labsLoading ? (
              <div className="py-12 text-sm text-sand-500">Loading laboratory records...</div>
            ) : flaggedLabs.length === 0 ? (
              <div className="py-10 border-b border-sand-200/80">
                <p className="text-sm text-sand-700">
                  All recorded biomarkers are currently within their optimal reference ranges.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
                {flaggedLabs.slice(0, 5).map((test) => {
                  const refText =
                    test.referenceRange?.text ||
                    (test.referenceRange?.min != null && test.referenceRange?.max != null
                      ? `${test.referenceRange.min} to ${test.referenceRange.max} ${test.unit}`
                      : null);

                  return (
                    <div
                      key={test.id}
                      className="py-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-sand-900 truncate">
                          {test.testName}
                        </p>
                        <p className="text-xs text-sand-500 mt-0.5">
                          {test.category}
                          {refText ? ` · Optimal ${refText}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 text-right">
                        <div>
                          <span className="font-serif text-xl text-sand-900">
                            {test.value}
                          </span>{' '}
                          <span className="text-xs text-sand-500">{test.unit}</span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded text-[11px] font-medium capitalize ${
                            test.status === 'high' || test.status === 'low'
                              ? 'bg-organic-terracotta/55 text-sand-900'
                              : 'bg-sand-200/70 text-sand-700'
                          }`}
                        >
                          {test.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {latestFeedback && (
            <div className="pt-2 space-y-3">
              <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500">
                Clinical Synthesis · {latestFeedback.condition}
              </p>
              <p className="text-sm text-sand-700 leading-relaxed font-normal">
                {latestFeedback.patientSummary}
              </p>
              <div className="flex flex-wrap items-center gap-6 pt-1">
                <Link
                  to="/medicines"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sand-900 hover:text-sand-600 transition-colors"
                >
                  Review medicine guidance
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/research"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sand-600 hover:text-sand-900 transition-colors"
                >
                  Verify claims in Myth Buster
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Upcoming Care & Recent Updates */}
        <section className="lg:col-span-5 space-y-10">
          {/* Next Scheduled Visit */}
          <div>
            <div className="flex items-baseline justify-between pb-4 border-b border-sand-200">
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-1">
                  Consultation
                </p>
                <h2 className="font-serif text-2xl font-normal text-sand-900">
                  Upcoming Care
                </h2>
              </div>
              <Link
                to="/my-appointments"
                className="text-xs font-medium text-sand-600 hover:text-sand-900 transition-colors inline-flex items-center gap-1"
              >
                Manage
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {nextReservation ? (
              <div className="py-5 border-b border-sand-200/80 space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-lg bg-organic-terracotta/40 flex items-center justify-center text-sand-800 shrink-0">
                    <Stethoscope className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-medium text-sand-900 truncate">
                        {nextReservation.doctor
                          ? `Dr. ${nextReservation.doctor.firstName} ${nextReservation.doctor.lastName}`
                          : 'Scheduled Specialist'}
                      </h3>
                      <span className="px-2 py-0.5 rounded bg-organic-terracotta/45 text-sand-800 text-[11px] font-medium capitalize shrink-0">
                        {nextReservation.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-sand-500 mt-0.5">
                      {nextReservation.doctor?.specialty ?? 'Specialist'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-sand-700 pt-1">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-3.5 h-3.5 text-sand-400 shrink-0" />
                    <span>
                      {new Date(nextReservation.startAt).toLocaleDateString('en-US', {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-3.5 h-3.5 text-sand-400 shrink-0" />
                    <span>
                      {new Date(nextReservation.startAt).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {nextReservation.doctor?.clinicName && (
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-3.5 h-3.5 text-sand-400 shrink-0" />
                      <span>{nextReservation.doctor.clinicName}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex items-center gap-5">
                  <Link
                    to="/my-appointments"
                    className="text-xs font-medium text-sand-900 hover:text-sand-600 transition-colors inline-flex items-center gap-1"
                  >
                    View live queue & details
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/book-doctor"
                    className="text-xs font-medium text-sand-500 hover:text-sand-900 transition-colors"
                  >
                    Book another visit
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-6 border-b border-sand-200/80 space-y-3">
                <p className="text-sm text-sand-600">
                  You have no upcoming consultations scheduled.
                </p>
                <Link
                  to="/book-doctor"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sand-900 hover:text-sand-600 transition-colors"
                >
                  Browse specialists
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Recent Updates */}
          <div>
            <div className="flex items-baseline justify-between pb-4 border-b border-sand-200">
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-1">
                  Activity
                </p>
                <h2 className="font-serif text-2xl font-normal text-sand-900">
                  Recent Updates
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
              <p className="py-6 text-sm text-sand-500">No recent updates.</p>
            ) : (
              <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
                {recentNotifications.map((item) => (
                  <div key={item.id} className="py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-sand-900">{item.title}</p>
                      <span className="text-[11px] text-sand-400 shrink-0">
                        {new Date(item.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-sand-600 leading-relaxed line-clamp-2">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
