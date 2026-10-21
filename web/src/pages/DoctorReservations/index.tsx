import { useState, useEffect, useMemo } from 'react';
import { Calendar, Clock, MapPin, Plus, Trash2, Check } from 'lucide-react';
import type { DoctorProfile, WeeklyTemplateInput, UpsertProfilePayload } from '../../services/medicalApi';
import { useWeeklyTemplate, useScheduleExceptions, useDoctorSchedules } from '../../hooks/useDoctors';
import { medicalApi } from '../../services/medicalApi';
import { useAuth } from '@core/auth/useAuth';
import { useUiNotifications } from '../../contexts/UiNotificationsProvider';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Label } from '../../components/ui/Label';
import { FilterSelect } from '../../components/ui/FilterSelect';
import { FeatureHeader } from '../../components/FeatureHeader';
import type { SavedClinic } from './components/ClinicSettingsDrawer';

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

type HubTab = 'sessions' | 'weekly' | 'clinics' | 'timeoff';

export default function DoctorReservationsPage() {
  const { session, user, profile } = useAuth();
  const { notifySuccess, notifyError } = useUiNotifications();

  const tokenType =
    session?.user?.app_metadata?.account_type ||
    session?.user?.user_metadata?.account_type ||
    undefined;
  const accountType = profile?.accountType || tokenType;
  const isAdminReadonly = accountType === 'admin';

  const [activeTab, setActiveTab] = useState<HubTab>('sessions');
  const [profileId, setProfileId] = useState<string | null>(null);
  const [myProfile, setMyProfile] = useState<DoctorProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [publishingMultiple, setPublishingMultiple] = useState(false);
  const [generatingWeeks, setGeneratingWeeks] = useState(false);

  const {
    schedules,
    loading: schedulesLoading,
    error: schedulesError,
    refresh: refreshSchedules,
  } = useDoctorSchedules(profileId || '');
  const {
    templates,
    save: saveTemplates,
    generate: generateSchedules,
    loading: templatesLoading,
    refresh: refreshTemplates,
  } = useWeeklyTemplate();
  const {
    exceptions,
    create: createException,
    remove: removeException,
    loading: exceptionsLoading,
    error: exceptionsError,
  } = useScheduleExceptions();

  const draftSchedules = useMemo(
    () => schedules?.filter((s) => !s.isPublished) || [],
    [schedules]
  );

  // Weekly template form state
  const [templateFormState, setTemplateFormState] = useState<WeeklyTemplateInput[]>([]);
  const [templateSaving, setTemplateSaving] = useState(false);

  // Clinic inline form state
  const [editingClinicId, setEditingClinicId] = useState<string | null>(null);
  const [clinicName, setClinicName] = useState('');
  const [clinicCity, setClinicCity] = useState('');
  const [clinicFee, setClinicFee] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');
  const [clinicLocationUrl, setClinicLocationUrl] = useState('');
  const [clinicFormSaving, setClinicFormSaving] = useState(false);

  // Time off form state
  const [exceptionDate, setExceptionDate] = useState('');
  const [exceptionReason, setExceptionReason] = useState('');
  const [exceptionSaving, setExceptionSaving] = useState(false);

  useEffect(() => {
    if (isAdminReadonly) {
      setProfileLoading(false);
      return;
    }
    medicalApi
      .fetchMyDoctorProfile()
      .then((p) => {
        setProfileId(p.id);
        setMyProfile(p);
      })
      .catch((err) => {
        setProfileError(
          err instanceof Error ? err.message : 'Could not load your doctor profile.'
        );
      })
      .finally(() => {
        setProfileLoading(false);
      });
  }, [isAdminReadonly]);

  useEffect(() => {
    if (!templatesLoading && templates) {
      const initial: WeeklyTemplateInput[] = DAYS_OF_WEEK.map((day) => {
        const existing = templates.find((t) => t.dayOfWeek === day.value);
        if (existing) {
          return {
            dayOfWeek: day.value,
            startTime: existing.startTime,
            endTime: existing.endTime,
            slotDurationMins: existing.slotDurationMins,
            maxCases: existing.maxCases ?? 30,
            bookingMode: existing.bookingMode ?? 'slot',
            isActive: existing.isActive,
            clinicInfo: existing.clinicInfo ?? undefined,
          };
        }
        return {
          dayOfWeek: day.value,
          startTime: '09:00',
          endTime: '17:00',
          slotDurationMins: 30,
          maxCases: 30,
          bookingMode: 'slot',
          isActive: false,
          clinicInfo: undefined,
        };
      });
      setTemplateFormState(initial);
    }
  }, [templates, templatesLoading]);

  const getClinicsList = (prof: DoctorProfile | null): SavedClinic[] => {
    if (!prof) return [];
    if (Array.isArray(prof.savedClinics) && prof.savedClinics.length > 0) {
      return prof.savedClinics as SavedClinic[];
    }
    const hasDetails = prof.clinicName || prof.address || prof.city || prof.consultFee;
    if (hasDetails) {
      return [
        {
          id: 'primary-clinic',
          clinicName: prof.clinicName || 'Primary Clinic',
          city: prof.city || '',
          consultFee: prof.consultFee || 0,
          address: prof.address || '',
          locationUrl: prof.locationUrl || '',
        },
      ];
    }
    return [];
  };

  const clinicsList = getClinicsList(myProfile);
  const activeDaysCount = templateFormState.filter((t) => t.isActive).length;
  const bookingsCount =
    schedules?.reduce((sum, s) => sum + (s.bookedCount || 0), 0) || 0;

  const saveClinicsList = async (updatedList: SavedClinic[]) => {
    if (!myProfile) return;
    const primaryClinic = updatedList[0];
    const payload: UpsertProfilePayload = {
      firstName: myProfile.firstName,
      lastName: myProfile.lastName,
      specialty: myProfile.specialty,
      bio: myProfile.bio ?? undefined,
      languages: myProfile.languages,
      savedClinics: updatedList,
      clinicName: primaryClinic ? primaryClinic.clinicName : '',
      city: primaryClinic ? primaryClinic.city : '',
      consultFee: primaryClinic ? primaryClinic.consultFee : 0,
      address: primaryClinic ? primaryClinic.address : '',
      locationUrl: primaryClinic ? primaryClinic.locationUrl : '',
    };

    const updated = await medicalApi.upsertMyDoctorProfile(payload);
    setMyProfile(updated);
  };

  const handlePublishIndividual = async (scheduleId: string) => {
    try {
      await medicalApi.publishDoctorSchedules([scheduleId]);
      notifySuccess('Session Published', 'The session is now live for patient booking.');
      refreshSchedules();
    } catch (err) {
      notifyError(
        'Publish Failed',
        err instanceof Error ? err.message : 'Failed to publish schedule'
      );
    }
  };

  const handlePublishAllDrafts = async () => {
    if (draftSchedules.length === 0) return;
    setPublishingMultiple(true);
    try {
      await medicalApi.publishDoctorSchedules(draftSchedules.map((d) => d.id));
      notifySuccess(
        'All Drafts Published',
        `${draftSchedules.length} session(s) are now live.`
      );
      refreshSchedules();
    } catch (err) {
      notifyError(
        'Publish Failed',
        err instanceof Error ? err.message : 'Failed to publish drafts'
      );
    } finally {
      setPublishingMultiple(false);
    }
  };

  const handleDeleteDraft = async (scheduleId: string) => {
    try {
      await medicalApi.deleteMySchedule(scheduleId, 'Schedule adjustment');
      notifySuccess('Draft Removed', 'The draft session has been removed.');
      refreshSchedules();
    } catch (err) {
      notifyError(
        'Delete Failed',
        err instanceof Error ? err.message : 'Failed to remove draft'
      );
    }
  };

  const handleQuickGenerate = async (weeks = 4) => {
    if (clinicsList.length === 0) {
      setActiveTab('clinics');
      setEditingClinicId('new');
      notifyError('Clinic Required', 'Please add your clinic location first.');
      return;
    }
    if (activeDaysCount === 0) {
      setActiveTab('weekly');
      notifyError('Weekly Hours Required', 'Enable at least one working day first.');
      return;
    }

    setGeneratingWeeks(true);
    try {
      const primaryClinic = clinicsList[0];
      const updatedTemplates = templateFormState.map((t) =>
        t.isActive
          ? {
              ...t,
              clinicInfo: {
                id: primaryClinic.id,
                clinicName: primaryClinic.clinicName,
                city: primaryClinic.city,
                consultFee: primaryClinic.consultFee,
                address: primaryClinic.address,
                locationUrl: primaryClinic.locationUrl,
              },
            }
          : t
      );
      await saveTemplates(updatedTemplates);
      const result = await generateSchedules(weeks);
      refreshTemplates();
      refreshSchedules();
      setActiveTab('sessions');
      notifySuccess(
        'Sessions Generated',
        `Created ${result.created} upcoming session(s) from your weekly hours.`
      );
    } catch (err) {
      notifyError(
        'Generation Failed',
        err instanceof Error ? err.message : 'Could not generate sessions'
      );
    } finally {
      setGeneratingWeeks(false);
    }
  };

  const handleToggleDay = (dayValue: number) => {
    setTemplateFormState((prev) =>
      prev.map((t) => (t.dayOfWeek === dayValue ? { ...t, isActive: !t.isActive } : t))
    );
  };

  const handleTemplateFieldChange = (
    dayValue: number,
    field: keyof WeeklyTemplateInput,
    value: string | number | boolean
  ) => {
    setTemplateFormState((prev) =>
      prev.map((t) => (t.dayOfWeek === dayValue ? { ...t, [field]: value } : t))
    );
  };

  const handleSaveTemplatesOnly = async () => {
    setTemplateSaving(true);
    try {
      await saveTemplates(templateFormState);
      notifySuccess('Weekly Hours Saved', 'Your recurring weekly hours have been updated.');
      refreshTemplates();
    } catch (err) {
      notifyError(
        'Save Failed',
        err instanceof Error ? err.message : 'Failed to save weekly hours.'
      );
    } finally {
      setTemplateSaving(false);
    }
  };

  const resetClinicForm = () => {
    setEditingClinicId(null);
    setClinicName('');
    setClinicCity('');
    setClinicFee('');
    setClinicAddress('');
    setClinicLocationUrl('');
  };

  const handleEditClinic = (clinic: SavedClinic) => {
    setEditingClinicId(clinic.id);
    setClinicName(clinic.clinicName);
    setClinicCity(clinic.city);
    setClinicFee(clinic.consultFee.toString());
    setClinicAddress(clinic.address);
    setClinicLocationUrl(clinic.locationUrl);
  };

  const handleSaveClinic = async () => {
    if (!clinicName.trim() || !clinicCity.trim() || !clinicAddress.trim()) {
      notifyError('Missing Details', 'Please provide clinic name, city, and address.');
      return;
    }
    setClinicFormSaving(true);
    try {
      const clinicObj: SavedClinic = {
        id:
          editingClinicId === 'new' || !editingClinicId
            ? `clinic-${Date.now()}`
            : editingClinicId,
        clinicName: clinicName.trim(),
        city: clinicCity.trim(),
        consultFee: parseInt(clinicFee, 10) || 0,
        address: clinicAddress.trim(),
        locationUrl: clinicLocationUrl.trim(),
      };
      const updated =
        editingClinicId && editingClinicId !== 'new'
          ? clinicsList.map((c) => (c.id === editingClinicId ? clinicObj : c))
          : [...clinicsList, clinicObj];
      await saveClinicsList(updated);
      resetClinicForm();
      notifySuccess('Clinic Saved', 'Your clinic location has been updated.');
    } catch (err) {
      notifyError(
        'Save Failed',
        err instanceof Error ? err.message : 'Could not save clinic'
      );
    } finally {
      setClinicFormSaving(false);
    }
  };

  const handleDeleteClinic = async (clinicId: string) => {
    try {
      const updated = clinicsList.filter((c) => c.id !== clinicId);
      await saveClinicsList(updated);
      notifySuccess('Clinic Removed', 'Clinic location removed.');
    } catch (err) {
      notifyError(
        'Delete Failed',
        err instanceof Error ? err.message : 'Could not remove clinic'
      );
    }
  };

  const handleAddException = async () => {
    if (!exceptionDate) return;
    setExceptionSaving(true);
    try {
      await createException({
        exceptionDate,
        type: 'unavailable',
        reason: exceptionReason.trim() || undefined,
      });
      setExceptionDate('');
      setExceptionReason('');
      notifySuccess('Date Blocked', 'Selected date has been marked as unavailable.');
      refreshSchedules();
    } catch (err) {
      notifyError(
        'Could Not Block Date',
        err instanceof Error ? err.message : 'Failed to add time off'
      );
    } finally {
      setExceptionSaving(false);
    }
  };

  const handleCreateProfile = async () => {
    const emailPrefix = user?.email?.split('@')[0] ?? 'doctor';
    const safeName = emailPrefix.replace(/[^a-zA-Z]/g, ' ').trim() || 'Doctor';
    const [first = 'Doctor', ...rest] = safeName.split(/\s+/);
    const last = rest.length > 0 ? rest.join(' ') : 'Account';

    setCreatingProfile(true);
    setProfileError(null);
    try {
      const p = await medicalApi.upsertMyDoctorProfile({
        firstName: first.slice(0, 50),
        lastName: last.slice(0, 50),
        specialty: 'General Practice',
        bio: 'Specialist profile.',
        clinicName: 'Aethea Clinic',
        city: 'Cairo',
        consultFee: 300,
        languages: ['Arabic', 'English'],
      });
      setProfileId(p.id);
      setMyProfile(p);
      notifySuccess('Profile Created', 'Your doctor profile is ready.');
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Could not create your doctor profile.'
      );
    } finally {
      setCreatingProfile(false);
    }
  };

  if (isAdminReadonly) {
    return (
      <div className="max-w-5xl mx-auto p-10 space-y-10">
        <FeatureHeader title="Clinic Hub" subtitle="Administrators have read-only access." />
      </div>
    );
  }

  if (profileLoading) {
    return (
      <div className="max-w-5xl mx-auto p-10">
        <p className="text-sm text-sand-500">Loading clinic hub...</p>
      </div>
    );
  }

  if (profileError || !myProfile) {
    return (
      <div className="max-w-5xl mx-auto p-10 space-y-8">
        <FeatureHeader
          title="Clinic Hub"
          subtitle="Create your specialist profile to configure clinic hours and locations."
        />
        {profileError && <p className="text-sm text-sand-700">{profileError}</p>}
        <Button
          variant="primary"
          onClick={() => void handleCreateProfile()}
          disabled={creatingProfile}
        >
          {creatingProfile ? 'Creating...' : 'Create Specialist Profile'}
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-10 py-8 sm:py-12 space-y-12">
      {/* Header */}
      <FeatureHeader
        eyebrow="Schedule & Practice Management"
        title="Clinic Hub"
        subtitle="Manage your published sessions, recurring weekly hours, clinic locations, and time off in one place."
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {draftSchedules.length > 0 && (
            <Button
              variant="outline"
              onClick={() => void handlePublishAllDrafts()}
              disabled={publishingMultiple}
            >
              {publishingMultiple
                ? 'Publishing...'
                : `Publish ${draftSchedules.length} Draft${draftSchedules.length > 1 ? 's' : ''}`}
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => void handleQuickGenerate(4)}
            disabled={generatingWeeks}
          >
            <Plus className="w-4 h-4" />
            {generatingWeeks ? 'Generating...' : 'Generate Next 4 Weeks'}
          </Button>
        </div>
      </FeatureHeader>

      {/* Open Hairline Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('sessions')}
          className="text-left border-t border-sand-200 pt-5 transition-colors hover:border-sand-400"
        >
          <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            Active Sessions
          </p>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {schedules?.length || 0}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">
            {draftSchedules.length > 0
              ? `${draftSchedules.length} draft(s) awaiting publish`
              : 'All sessions live'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sessions')}
          className="text-left border-t border-sand-200 pt-5 transition-colors hover:border-sand-400"
        >
          <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            Booked Patients
          </p>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {bookingsCount}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">Total scheduled consultations</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('weekly')}
          className="text-left border-t border-sand-200 pt-5 transition-colors hover:border-sand-400"
        >
          <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            Weekly Pattern
          </p>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {activeDaysCount}
          </p>
          <p className="text-xs text-sand-500 mt-1.5">Active working days per week</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('clinics')}
          className="text-left border-t border-sand-200 pt-5 transition-colors hover:border-sand-400"
        >
          <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sand-500 mb-2">
            Clinic Locations
          </p>
          <p className="font-serif text-4xl font-normal text-sand-900 tracking-tight">
            {clinicsList.length}
          </p>
          <p className="text-xs text-sand-500 mt-1.5 truncate">
            {clinicsList[0]?.clinicName || 'Add a clinic location'}
          </p>
        </button>
      </section>

      {/* Clean Horizontal Tabs */}
      <div className="flex flex-wrap items-center gap-8 border-b border-sand-200">
        {(
          [
            { id: 'sessions', label: `Upcoming Sessions (${schedules?.length || 0})` },
            { id: 'weekly', label: `Weekly Hours (${activeDaysCount} days)` },
            { id: 'clinics', label: `Clinics (${clinicsList.length})` },
            { id: 'timeoff', label: `Time Off (${exceptions?.length || 0})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.id
                ? 'border-sand-900 text-sand-900'
                : 'border-transparent text-sand-500 hover:text-sand-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: UPCOMING SESSIONS */}
      {activeTab === 'sessions' && (
        <section className="space-y-6">
          {schedulesError && (
            <p className="text-sm text-sand-800 bg-sand-200/60 px-4 py-3 rounded-lg">
              {schedulesError}
            </p>
          )}

          {schedulesLoading && (!schedules || schedules.length === 0) ? (
            <p className="py-12 text-sm text-sand-500">Loading sessions...</p>
          ) : !schedules || schedules.length === 0 ? (
            <div className="py-12 border-b border-sand-200/80 space-y-4">
              <h3 className="font-serif text-2xl font-normal text-sand-900">
                No sessions generated yet
              </h3>
              <p className="text-sm text-sand-600 max-w-md">
                Configure your recurring weekly hours once, then generate upcoming clinic dates with a single click.
              </p>
              <div className="flex items-center gap-3 pt-1">
                <Button variant="primary" onClick={() => setActiveTab('weekly')}>
                  Set Weekly Hours
                </Button>
                <Button variant="outline" onClick={() => void handleQuickGenerate(4)}>
                  Generate Next 4 Weeks
                </Button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
              {schedules.map((schedule) => {
                const isDraft = !schedule.isPublished;
                const formattedDate = new Date(schedule.scheduleDate).toLocaleDateString(
                  'en-US',
                  {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  }
                );
                const startStr = new Date(schedule.startAt).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                });
                const endStr = new Date(schedule.endAt).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                });
                const clinicSnapshot = schedule.clinicInfo as
                  | { clinicName?: string; city?: string; address?: string }
                  | undefined;
                const clinicLabel =
                  clinicSnapshot?.clinicName || myProfile.clinicName || 'Primary Clinic';
                const cityLabel = clinicSnapshot?.city || myProfile.city || '';

                return (
                  <div
                    key={schedule.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-serif text-xl font-normal text-sand-900">
                          {formattedDate}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded text-[11px] font-medium ${
                            isDraft
                              ? 'bg-sand-200/70 text-sand-700'
                              : 'bg-organic-terracotta/50 text-sand-900'
                          }`}
                        >
                          {isDraft ? 'Draft' : 'Live'}
                        </span>
                        <span className="text-xs text-sand-500">
                          {schedule.bookingMode === 'token' ? 'Walk-in Queue' : 'Time Slots'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-sand-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-sand-400" />
                          {schedule.bookingMode === 'token'
                            ? `Starts at ${startStr}`
                            : `${startStr} to ${endStr}`}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-sand-400" />
                          {clinicLabel}
                          {cityLabel ? `, ${cityLabel}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <span className="font-serif text-xl text-sand-900">
                          {schedule.bookedCount || 0}
                        </span>
                        <span className="text-xs text-sand-500">
                          {' '}
                          / {schedule.maxPatients} booked
                        </span>
                      </div>

                      {isDraft && (
                        <div className="flex items-center gap-2">
                          <Button
                            variant="primary"
                            onClick={() => void handlePublishIndividual(schedule.id)}
                            className="h-9 px-3 text-xs"
                          >
                            Publish
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={() => void handleDeleteDraft(schedule.id)}
                            className="h-9 px-2.5 text-xs text-sand-500 hover:text-sand-900"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: WEEKLY HOURS */}
      {activeTab === 'weekly' && (
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-sand-600 max-w-xl">
              Toggle the days you see patients and set your consultation window. Saving your weekly hours lets you generate upcoming dates anytime.
            </p>
            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                variant="outline"
                onClick={() => void handleSaveTemplatesOnly()}
                disabled={templateSaving}
              >
                {templateSaving ? 'Saving...' : 'Save Weekly Hours'}
              </Button>
              <Button
                variant="primary"
                onClick={() => void handleQuickGenerate(4)}
                disabled={generatingWeeks}
              >
                {generatingWeeks ? 'Generating...' : 'Save & Generate 4 Weeks'}
              </Button>
            </div>
          </div>

          <div className="divide-y divide-sand-200/80 border-y border-sand-200/80">
            {templateFormState.map((day) => {
              const dayName = DAYS_OF_WEEK.find((d) => d.value === day.dayOfWeek)?.label;
              return (
                <div
                  key={day.dayOfWeek}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-[180px]">
                    <button
                      type="button"
                      onClick={() => handleToggleDay(day.dayOfWeek)}
                      className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                        day.isActive
                          ? 'bg-organic-terracotta/65 text-sand-900'
                          : 'bg-sand-200/60 text-sand-400 hover:text-sand-700'
                      }`}
                      aria-pressed={day.isActive}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <div>
                      <p className="text-sm font-medium text-sand-900">{dayName}</p>
                      <p className="text-xs text-sand-500">
                        {day.isActive ? 'Working day' : 'Day off'}
                      </p>
                    </div>
                  </div>

                  {day.isActive ? (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 flex-1 max-w-2xl">
                      <div>
                        <Label className="text-[11px] text-sand-500">Booking Mode</Label>
                        <FilterSelect
                          className="sm:w-full"
                          value={day.bookingMode}
                          onChange={(e) =>
                            handleTemplateFieldChange(
                              day.dayOfWeek,
                              'bookingMode',
                              e.target.value
                            )
                          }
                        >
                          <option value="slot">Time Slots</option>
                          <option value="token">Walk-in Queue</option>
                        </FilterSelect>
                      </div>

                      <div>
                        <Label className="text-[11px] text-sand-500">Start Time</Label>
                        <Input
                          type="time"
                          value={day.startTime}
                          onChange={(e) =>
                            handleTemplateFieldChange(
                              day.dayOfWeek,
                              'startTime',
                              e.target.value
                            )
                          }
                        />
                      </div>

                      {day.bookingMode === 'slot' ? (
                        <>
                          <div>
                            <Label className="text-[11px] text-sand-500">End Time</Label>
                            <Input
                              type="time"
                              value={day.endTime}
                              onChange={(e) =>
                                handleTemplateFieldChange(
                                  day.dayOfWeek,
                                  'endTime',
                                  e.target.value
                                )
                              }
                            />
                          </div>
                          <div>
                            <Label className="text-[11px] text-sand-500">Slot (Mins)</Label>
                            <Input
                              type="number"
                              min="10"
                              max="120"
                              value={day.slotDurationMins}
                              onChange={(e) =>
                                handleTemplateFieldChange(
                                  day.dayOfWeek,
                                  'slotDurationMins',
                                  parseInt(e.target.value, 10) || 30
                                )
                              }
                            />
                          </div>
                        </>
                      ) : (
                        <div className="sm:col-span-2">
                          <Label className="text-[11px] text-sand-500">Max Patients</Label>
                          <Input
                            type="number"
                            min="1"
                            max="100"
                            value={day.maxCases}
                            onChange={(e) =>
                              handleTemplateFieldChange(
                                day.dayOfWeek,
                                'maxCases',
                                parseInt(e.target.value, 10) || 20
                              )
                            }
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-sand-400">No consultations scheduled</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: CLINIC LOCATIONS */}
      {activeTab === 'clinics' && (
        <section className="space-y-8">
          <div className="flex items-center justify-between">
            <p className="text-sm text-sand-600">
              Manage the clinic locations and consultation fees shown to patients.
            </p>
            {editingClinicId === null && (
              <Button variant="primary" onClick={() => setEditingClinicId('new')}>
                <Plus className="w-4 h-4" />
                Add Clinic
              </Button>
            )}
          </div>

          {editingClinicId !== null && (
            <div className="py-6 border-y border-sand-200 space-y-4">
              <h3 className="font-serif text-xl font-normal text-sand-900">
                {editingClinicId === 'new' ? 'New Clinic Location' : 'Edit Clinic Location'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label>Clinic Name</Label>
                  <Input
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="e.g. Maadi Heart & Vascular Center"
                  />
                </div>
                <div>
                  <Label>City</Label>
                  <Input
                    value={clinicCity}
                    onChange={(e) => setClinicCity(e.target.value)}
                    placeholder="e.g. Cairo"
                  />
                </div>
                <div>
                  <Label>Consultation Fee (EGP)</Label>
                  <Input
                    type="number"
                    value={clinicFee}
                    onChange={(e) => setClinicFee(e.target.value)}
                    placeholder="e.g. 600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>Street Address</Label>
                  <Input
                    value={clinicAddress}
                    onChange={(e) => setClinicAddress(e.target.value)}
                    placeholder="e.g. 14 Road 9, Maadi"
                  />
                </div>
                <div>
                  <Label>Google Maps Link (Optional)</Label>
                  <Input
                    value={clinicLocationUrl}
                    onChange={(e) => setClinicLocationUrl(e.target.value)}
                    placeholder="https://maps.google.com/..."
                  />
                </div>
              </div>
              <div className="flex items-center gap-2.5 pt-2">
                <Button
                  variant="primary"
                  onClick={() => void handleSaveClinic()}
                  disabled={clinicFormSaving}
                >
                  {clinicFormSaving ? 'Saving...' : 'Save Clinic'}
                </Button>
                <Button variant="ghost" onClick={resetClinicForm}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {clinicsList.length === 0 ? (
            <p className="py-8 text-sm text-sand-500 border-b border-sand-200/80">
              No clinic locations saved yet.
            </p>
          ) : (
            <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
              {clinicsList.map((clinic, idx) => (
                <div
                  key={clinic.id}
                  className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <h4 className="font-serif text-xl font-normal text-sand-900">
                        {clinic.clinicName}
                      </h4>
                      {idx === 0 && (
                        <span className="px-2 py-0.5 rounded bg-organic-terracotta/45 text-sand-800 text-[11px] font-medium">
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-sand-600">
                      {clinic.city} · {clinic.consultFee} EGP consultation fee
                    </p>
                    <p className="text-xs text-sand-500">{clinic.address}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      onClick={() => handleEditClinic(clinic)}
                      className="h-9 px-3 text-xs"
                    >
                      Edit
                    </Button>
                    {clinicsList.length > 1 && (
                      <Button
                        variant="ghost"
                        onClick={() => void handleDeleteClinic(clinic.id)}
                        className="h-9 px-2.5 text-xs text-sand-500 hover:text-sand-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: TIME OFF */}
      {activeTab === 'timeoff' && (
        <section className="space-y-8">
          {exceptionsError && (
            <p className="text-sm text-sand-800 bg-sand-200/60 px-4 py-3 rounded-lg">
              {exceptionsError}
            </p>
          )}

          <div className="pb-8 border-b border-sand-200/80 space-y-4">
            <p className="text-sm text-sand-600 max-w-xl">
              Block specific dates for holidays or leave. Any sessions on a blocked date are automatically cleared.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 items-end max-w-2xl">
              <div className="w-full sm:w-48">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={exceptionDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setExceptionDate(e.target.value)}
                />
              </div>
              <div className="flex-1 w-full">
                <Label>Note (Optional)</Label>
                <Input
                  value={exceptionReason}
                  onChange={(e) => setExceptionReason(e.target.value)}
                  placeholder="e.g. Conference travel, public holiday"
                />
              </div>
              <Button
                variant="primary"
                onClick={() => void handleAddException()}
                disabled={exceptionSaving || !exceptionDate}
              >
                {exceptionSaving ? 'Saving...' : 'Block Date'}
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-serif text-xl font-normal text-sand-900">
              Upcoming Blocked Dates
            </h3>
            {exceptionsLoading ? (
              <p className="text-sm text-sand-500">Loading blocked dates...</p>
            ) : exceptions.length === 0 ? (
              <p className="py-6 text-sm text-sand-500 border-b border-sand-200/80">
                No upcoming blocked dates scheduled.
              </p>
            ) : (
              <div className="divide-y divide-sand-200/80 border-b border-sand-200/80">
                {exceptions.map((exc) => (
                  <div
                    key={exc.id}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-sand-900 flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-sand-400" />
                        {new Date(exc.exceptionDate).toLocaleDateString('en-US', {
                          weekday: 'long',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                      <p className="text-xs text-sand-500">
                        {exc.reason || 'Unavailable'}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        void removeException(exc.id).then(() => refreshSchedules())
                      }
                      className="h-9 px-3 text-xs text-sand-600 hover:text-sand-900"
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
