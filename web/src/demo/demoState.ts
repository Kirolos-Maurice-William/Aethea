import type { AuthState, UserProfile } from '@core/auth/auth-types';

export type GuestPersona = 'patient' | 'doctor';

const GUEST_STORAGE_KEY = 'aethea_guest_persona';
export const GUEST_CHANGE_EVENT = 'aethea-guest-persona-change';

export const GUEST_IDS = {
  patientUserId: 'ae0b9899-7075-4b2d-bfaa-93e3aed947bc',
  doctorUserId: 'db2417ae-914d-468f-9db1-0503fb556b24',
  doctorProfileId: 'doc-prof-0001-0001-0001-000000000001',
} as const;

export function getGuestPersona(): GuestPersona | null {
  if (typeof window === 'undefined') return null;
  const raw = window.sessionStorage.getItem(GUEST_STORAGE_KEY);
  if (raw === 'patient' || raw === 'doctor') {
    return raw;
  }
  return null;
}

export function isGuestDemoActive(): boolean {
  return getGuestPersona() !== null;
}

export function enterGuestDemo(persona: GuestPersona): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(GUEST_STORAGE_KEY, persona);
  window.dispatchEvent(new CustomEvent(GUEST_CHANGE_EVENT, { detail: { persona } }));
}

export function exitGuestDemo(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(GUEST_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(GUEST_CHANGE_EVENT, { detail: { persona: null } }));
}

export function buildGuestAuthState(persona: GuestPersona): AuthState {
  const nowIso = new Date().toISOString();

  if (persona === 'doctor') {
    const profile: UserProfile = {
      id: GUEST_IDS.doctorUserId,
      email: 'dr.omar@aethea.me',
      firstName: 'Omar',
      lastName: 'Farouk',
      fullName: 'Dr. Omar Farouk',
      phone: '+201004528910',
      dateOfBirth: '1984-09-12',
      gender: 'male',
      accountType: 'doctor',
      accountStatus: 'active',
      mustChangePassword: false,
      avatarUrl: '/magdy-yacoub.webp',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const user: any = {
      id: GUEST_IDS.doctorUserId,
      aud: 'authenticated',
      role: 'authenticated',
      email: profile.email,
      email_confirmed_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
      app_metadata: {
        provider: 'email',
        account_type: 'doctor',
        account_status: 'active',
        must_change_password: false,
      },
      user_metadata: {
        first_name: 'Omar',
        last_name: 'Farouk',
        full_name: 'Dr. Omar Farouk',
        account_type: 'doctor',
        phone: profile.phone,
        date_of_birth: profile.dateOfBirth,
        gender: profile.gender,
      },
    };

    const session: any = {
      access_token: 'guest-demo-doctor-token',
      refresh_token: 'guest-demo-doctor-refresh',
      expires_in: 86400,
      expires_at: Math.floor(Date.now() / 1000) + 86400,
      token_type: 'bearer',
      user,
    };

    return {
      user,
      session,
      profile,
      loading: false,
      error: null,
    };
  }

  // Default: Patient Persona (Sara El-Sayed)
  const profile: UserProfile = {
    id: GUEST_IDS.patientUserId,
    email: 'sara.patient@aethea.me',
    firstName: 'Sara',
    lastName: 'El-Sayed',
    fullName: 'Sara El-Sayed',
    phone: '+201094823190',
    dateOfBirth: '1996-04-18',
    gender: 'female',
    accountType: 'patient',
    accountStatus: 'active',
    mustChangePassword: false,
    avatarUrl: '/sameera moussa.webp',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const user: any = {
    id: GUEST_IDS.patientUserId,
    aud: 'authenticated',
    role: 'authenticated',
    email: profile.email,
    email_confirmed_at: nowIso,
    created_at: nowIso,
    updated_at: nowIso,
    app_metadata: {
      provider: 'email',
      account_type: 'patient',
      account_status: 'active',
      must_change_password: false,
    },
    user_metadata: {
      first_name: 'Sara',
      last_name: 'El-Sayed',
      full_name: 'Sara El-Sayed',
      account_type: 'patient',
      phone: profile.phone,
      date_of_birth: profile.dateOfBirth,
      gender: profile.gender,
    },
  };

  const session: any = {
    access_token: 'guest-demo-patient-token',
    refresh_token: 'guest-demo-patient-refresh',
    expires_in: 86400,
    expires_at: Math.floor(Date.now() / 1000) + 86400,
    token_type: 'bearer',
    user,
  };

  return {
    user,
    session,
    profile,
    loading: false,
    error: null,
  };
}
