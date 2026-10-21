import { GUEST_IDS } from './demoState';
import {
  INITIAL_LAB_TESTS,
  INITIAL_LAB_FEEDBACKS,
  INITIAL_MEDICINES,
  INITIAL_RESEARCH_ARTICLES,
  INITIAL_DOCTORS,
  INITIAL_DOCTOR_SCHEDULES,
  INITIAL_QUEUE_SLOTS,
  INITIAL_PATIENT_RESERVATIONS,
  INITIAL_WEEKLY_TEMPLATE,
  INITIAL_DOCTOR_REVIEWS,
  INITIAL_NEARBY_PLACES,
  INITIAL_NOTIFICATIONS,
} from './mockClinicalData';

let labTests = [...INITIAL_LAB_TESTS];
let labFeedbacks = [...INITIAL_LAB_FEEDBACKS];
let medicines = [...INITIAL_MEDICINES];
let researchArticles = [...INITIAL_RESEARCH_ARTICLES];
let doctors = [...INITIAL_DOCTORS];
let schedules = [...INITIAL_DOCTOR_SCHEDULES];
let queueSlotsBySchedule: Record<string, any[]> = JSON.parse(JSON.stringify(INITIAL_QUEUE_SLOTS));
let reservations = [...INITIAL_PATIENT_RESERVATIONS];
let weeklyTemplates = [...INITIAL_WEEKLY_TEMPLATE];
let scheduleExceptions: any[] = [
  {
    id: 'exc-demo-001',
    doctorProfileId: GUEST_IDS.doctorProfileId,
    exceptionDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    type: 'modified_hours',
    reason: 'Egyptian Medical Syndicate Clinical AI Symposium — Evening Clinic Only',
    startTime: '17:00',
    endTime: '20:00',
    createdAt: new Date().toISOString(),
  },
];
let doctorReviews = { ...INITIAL_DOCTOR_REVIEWS, feedbacks: [...INITIAL_DOCTOR_REVIEWS.feedbacks] };
let notifications = [...INITIAL_NOTIFICATIONS];
let patientConditions: string[] = ['prediabetes'];

function parseBody(init?: RequestInit): any {
  if (!init?.body) return {};
  if (typeof init.body === 'string') {
    try {
      return JSON.parse(init.body);
    } catch {
      return {};
    }
  }
  return {};
}

export function getLiveQueueDemoState(scheduleId: string) {
  const sched = schedules.find((s) => s.id === scheduleId) ?? schedules[0];
  const rawSlots = queueSlotsBySchedule[sched.id] ?? queueSlotsBySchedule['sched-demo-today'] ?? [];
  return {
    scheduleId: sched.id,
    scheduleDate: sched.scheduleDate,
    startAt: sched.startAt,
    endAt: sched.endAt,
    slotDurationMins: sched.slotDurationMins,
    slots: rawSlots.map((slot) => ({
      slotIndex: slot.slotIndex,
      startAt: slot.startAt,
      endAt: slot.endAt,
      status: slot.status,
      isYou: slot.reservationId === 'res-demo-sara-today' || slot.patientLabel === 'Sara El-Sayed',
    })),
  };
}

export function appendSimulatedLabUpload(fileName: string) {
  const nowIso = new Date().toISOString();
  const newTests = [
    {
      id: `lab-sim-${Date.now()}-1`,
      testName: 'TSH (Thyroid Stimulating Hormone)',
      category: 'Thyroid Panel' as const,
      value: '2.15',
      unit: 'mIU/L',
      refMin: 0.4,
      refMax: 4.0,
      refText: '0.40 - 4.00',
      status: 'normal' as const,
      measuredAt: nowIso,
      orderedBy: `AI OCR Extraction (${fileName})`,
    },
    {
      id: `lab-sim-${Date.now()}-2`,
      testName: 'Free T4 (Thyroxine)',
      category: 'Thyroid Panel' as const,
      value: '1.32',
      unit: 'ng/dL',
      refMin: 0.8,
      refMax: 1.8,
      refText: '0.80 - 1.80',
      status: 'normal' as const,
      measuredAt: nowIso,
      orderedBy: `AI OCR Extraction (${fileName})`,
    },
    {
      id: `lab-sim-${Date.now()}-3`,
      testName: 'HbA1c',
      category: 'Blood Chemistry' as const,
      value: '5.8',
      unit: '%',
      refMin: 4.0,
      refMax: 5.6,
      refText: '4.0 - 5.6',
      status: 'borderline' as const,
      measuredAt: nowIso,
      orderedBy: `AI OCR Extraction (${fileName})`,
    },
  ];

  const newFeedback = {
    id: `fb-sim-${Date.now()}`,
    userId: GUEST_IDS.patientUserId,
    condition: 'prediabetes',
    riskLevel: 'low',
    relatedMedicines: ['Crestor 10mg Tablets', 'Calcidol 1mcg Tablets'],
    doctorAnalysis: `Automated LlamaParse + Gemini 2.5 Flash extraction from "${fileName}": Euthyroid status confirmed (TSH 2.15 mIU/L, Free T4 1.32 ng/dL). Glycemic control shows encouraging improvement with HbA1c trending down from 6.1% to 5.8%.`,
    patientSummary: `✅ Great progress! Your newly uploaded report (${fileName}) shows healthy thyroid function and your HbA1c improved from 6.1% down to 5.8%. Continue your nutrition plan and follow up with Dr. Omar.`,
    createdAt: nowIso,
    updatedAt: nowIso,
    labTests: newTests,
  };

  labTests = [...newTests, ...labTests];
  labFeedbacks = [newFeedback, ...labFeedbacks];
  return newFeedback;
}

export async function handleGuestMockRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method || 'GET').toUpperCase();
  const [pathname, queryString] = path.split('?');
  const params = new URLSearchParams(queryString || '');
  const body = parseBody(init);

  // Small realistic latency (60ms) so UI transitions feel snappy and natural
  await new Promise((r) => setTimeout(r, 60));

  // ── 1. Lab Tests & Lab Results ─────────────────────────────────────────────
  if (pathname === '/lab-tests' && method === 'GET') {
    return { data: labTests } as unknown as T;
  }

  if (pathname.startsWith('/lab-tests/') && method === 'PUT') {
    const id = pathname.split('/').pop()!;
    labTests = labTests.map((t) => (t.id === id ? { ...t, ...body } : t));
    return { success: true } as unknown as T;
  }

  if (pathname === '/lab-results/feedbacks' && method === 'GET') {
    return { data: labFeedbacks } as unknown as T;
  }

  if (pathname.startsWith('/lab-results/feedbacks/') && method === 'PUT') {
    const id = pathname.split('/').pop()!;
    labFeedbacks = labFeedbacks.map((fb) =>
      fb.id === id ? { ...fb, condition: body.condition ?? fb.condition } : fb
    );
    return { success: true } as unknown as T;
  }

  if (pathname.startsWith('/lab-results/feedbacks/') && method === 'DELETE') {
    const id = pathname.split('/').pop()!;
    labFeedbacks = labFeedbacks.filter((fb) => fb.id !== id);
    return { success: true } as unknown as T;
  }

  if (pathname === '/lab-results/upload-url' && method === 'POST') {
    return {
      signedUrl: 'https://demo.aethea.me/upload',
      token: 'demo-upload-token',
      path: `${GUEST_IDS.patientUserId}/${body.fileName || 'lab-report.pdf'}`,
    } as unknown as T;
  }

  if (pathname === '/lab-results/upload' && method === 'POST') {
    const fb = appendSimulatedLabUpload('Uploaded_Lab_Report.pdf');
    return {
      jobId: `demo-job-${Date.now()}`,
      feedbackId: fb.id,
      message: 'Demo AI extraction started',
    } as unknown as T;
  }

  // ── Medicines & Contraindication Safety Engine ──────────────────────────
  if (pathname === '/medicines/categories' && method === 'GET') {
    const cats = Array.from(new Set(medicines.map((m) => m.category)));
    return { categories: cats } as unknown as T;
  }

  if (pathname === '/medicines/conditions/me' && method === 'GET') {
    return { conditions: patientConditions } as unknown as T;
  }

  if (pathname === '/medicines/conditions/me' && method === 'PUT') {
    patientConditions = Array.isArray(body.conditions) ? body.conditions : [];
    return { success: true, conditions: patientConditions } as unknown as T;
  }

  if (pathname === '/medicines' && method === 'GET') {
    const q = (params.get('query') || '').toLowerCase().trim();
    const cat = params.get('category') || '';
    const matchStatus = params.get('matchStatus') || 'all';
    const page = Number(params.get('page') || 1);
    const limit = Number(params.get('limit') || 12);

    const hasPrediabetesOrDiabetes = patientConditions.some((c) =>
      c.toLowerCase().includes('diabet')
    );

    let filtered = medicines.map((m) => {
      const activeFlags = hasPrediabetesOrDiabetes ? m.flags : [];
      return {
        ...m,
        flags: activeFlags,
        isSafe: activeFlags.length === 0,
      };
    });

    if (q) {
      filtered = filtered.filter(
        (m) =>
          (m.brandNameEn && m.brandNameEn.toLowerCase().includes(q)) ||
          m.brandNameAr.includes(q) ||
          m.activeIngredient.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
      );
    }

    if (cat && cat !== 'all') {
      filtered = filtered.filter((m) => m.category.toLowerCase() === cat.toLowerCase());
    }

    if (matchStatus === 'clear') {
      filtered = filtered.filter((m) => m.isSafe);
    } else if (matchStatus === 'warning') {
      filtered = filtered.filter((m) => !m.isSafe);
    }

    const start = (page - 1) * limit;
    return {
      data: filtered.slice(start, start + limit),
      total: filtered.length,
      page,
      limit,
    } as unknown as T;
  }

  if (pathname.startsWith('/medicines/') && method === 'GET') {
    const id = pathname.split('/').pop()!;
    const found = medicines.find((m) => m.id === id) ?? medicines[0];
    return { medicine: found } as unknown as T;
  }

  // ── 4. Medical Myth Buster & Research Literature ───────────────────────────
  if (pathname === '/research/articles' && method === 'GET') {
    const cat = params.get('category');
    const list =
      cat && cat !== 'all'
        ? researchArticles.filter((a) => a.category.toLowerCase() === cat.toLowerCase())
        : researchArticles;
    return { data: list } as unknown as T;
  }

  if (pathname === '/research/ask' && method === 'POST') {
    const rawQuery = (body.query || '').trim();
    const q = rawQuery.toLowerCase();
    const matches = researchArticles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        (a.plainSummary || '').toLowerCase().includes(q) ||
        (a.claim || '').toLowerCase().includes(q) ||
        (a.abstract || '').toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
    if (matches.length > 0) {
      return { data: matches } as unknown as T;
    }
    const synthesized = {
      id: `res-paper-custom-${Date.now()}`,
      title: `Systematic Clinical Review: Evaluating "${rawQuery}" in Human Randomized Controlled Trials`,
      journal: 'The Lancet Clinical Evidence & Meta-Analysis',
      authors: ['El-Sayed M', 'Mansour N', 'Farouk O'],
      doi: '10.1016/S0140-6736(25)00412-8',
      openAlexId: 'W4391827364',
      pmid: '39182736',
      url: 'https://pubmed.ncbi.nlm.nih.gov/',
      category: 'general_nutrition',
      verdict: 'mixed' as const,
      claim: rawQuery,
      plainSummary: `Peer-reviewed clinical trials investigating "${rawQuery}" show that isolated dietary or home remedies have modest physiological impact on their own unless paired with evidence-based glycemic, hydration, and clinical care protocols (n = 1,420 across 6 randomized studies, p = 0.012).`,
      publishedAt: new Date().toISOString(),
      abstract: `BACKGROUND & OBJECTIVE: We evaluated peer-reviewed clinical trial data addressing the claim: "${rawQuery}". METHODS: Systematic review of 6 randomized controlled trials (n = 1,420 adults). RESULTS: Direct biomarker measurements indicate context-dependent efficacy (p = 0.012) with no adverse events reported at standard dietary intake levels.`,
    };
    researchArticles = [synthesized, ...researchArticles];
    return { data: [synthesized, ...researchArticles.slice(0, 3)] } as unknown as T;
  }

  if (pathname === '/research/chat' && method === 'POST') {
    const doc = researchArticles.find((a) => a.id === body.documentId) ?? researchArticles[0];
    const pubYear = doc.publishedAt ? new Date(doc.publishedAt).getFullYear() : 2025;
    const verdictLabel =
      doc.verdict === 'supports' ? 'FACT (Supported by Clinical Evidence)' :
      doc.verdict === 'refutes' ? 'MYTH (Refuted by Clinical Trials)' :
      'MIXED EVIDENCE (Context-Dependent)';
    return {
      answer:
        `**Clinical Evidence Summary (${doc.journal}, ${pubYear}):**\n\n` +
        `- **Verdict:** ${verdictLabel}\n` +
        `- **Evaluated Claim:** ${doc.claim}\n` +
        `- **Key Finding:** ${doc.plainSummary}\n` +
        `- **Methodology & Cohort:** ${doc.abstract || doc.plainSummary}`,
    } as unknown as T;
  }

  // ── 5. Maps & Care Locator ─────────────────────────────────────────────────
  if (pathname === '/maps/nearby' && method === 'GET') {
    const type = (params.get('type') || 'hospital') as 'hospital' | 'doctor' | 'pharmacy';
    const search = (params.get('search') || '').toLowerCase();
    let places = INITIAL_NEARBY_PLACES[type] || INITIAL_NEARBY_PLACES.hospital;
    if (search) {
      places = places.filter(
        (p) => p.name.toLowerCase().includes(search) || p.address.toLowerCase().includes(search)
      );
    }
    return { places } as unknown as T;
  }

  if (pathname === '/maps/route' && method === 'GET') {
    const mode = (params.get('mode') || 'driving') as 'driving' | 'walking';
    return {
      route: {
        distanceText: '4.2 km',
        durationText: mode === 'walking' ? '48 mins' : '14 mins',
        distanceMeters: 4200,
        durationSeconds: mode === 'walking' ? 2880 : 840,
        routeSummary: 'via 26th of July Corridor & Corniche El Nil',
        mode,
      },
    } as unknown as T;
  }

  if (pathname === '/maps/geocode' && method === 'GET') {
    return {
      candidates: [
        {
          placeId: 'cairo-zamalek-14',
          formattedAddress: '14 Brazil St, Zamalek, Cairo Governorate, Egypt',
          city: 'Cairo',
          location: { lat: 30.0626, lng: 31.2197 },
        },
      ],
    } as unknown as T;
  }

  // ── 6. Doctors & Schedules Marketplace ─────────────────────────────────────
  if (pathname === '/doctors/marketplace/posts' && method === 'GET') {
    const specialty = params.get('specialty') || '';
    const search = (params.get('search') || '').toLowerCase();

    let posts = schedules
      .filter((s) => s.isPublished)
      .map((s) => ({
        ...s,
        doctorProfile: doctors.find((d) => d.id === s.doctorProfileId) ?? doctors[0],
      }));

    if (specialty) {
      posts = posts.filter(
        (p) => p.doctorProfile.specialty.toLowerCase() === specialty.toLowerCase()
      );
    }
    if (search) {
      posts = posts.filter(
        (p) =>
          `${p.doctorProfile.firstName} ${p.doctorProfile.lastName}`.toLowerCase().includes(search) ||
          (p.doctorProfile.clinicName || '').toLowerCase().includes(search) ||
          p.doctorProfile.specialty.toLowerCase().includes(search)
      );
    }

    return {
      data: posts,
      pagination: { total: posts.length },
    } as unknown as T;
  }

  if (pathname === '/doctors/me/profile' && method === 'GET') {
    return { profile: doctors[0] } as unknown as T;
  }

  if (pathname === '/doctors/me/profile' && method === 'PUT') {
    doctors[0] = { ...doctors[0], ...body };
    return { profile: doctors[0] } as unknown as T;
  }

  if (pathname === '/doctors/me/weekly-template' && method === 'GET') {
    return { templates: weeklyTemplates } as unknown as T;
  }

  if (pathname === '/doctors/me/weekly-template' && method === 'PUT') {
    if (Array.isArray(body.templates)) {
      weeklyTemplates = body.templates.map((t: any, idx: number) => ({
        id: `wt-${idx}`,
        doctorProfileId: GUEST_IDS.doctorProfileId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...t,
      }));
    }
    return { templates: weeklyTemplates } as unknown as T;
  }

  if (pathname === '/doctors/me/exceptions' && method === 'GET') {
    return { exceptions: scheduleExceptions } as unknown as T;
  }

  if (pathname === '/doctors/me/exceptions' && method === 'POST') {
    const exc = {
      id: `exc-${Date.now()}`,
      doctorProfileId: GUEST_IDS.doctorProfileId,
      exceptionDate: body.exceptionDate,
      type: body.type,
      reason: body.reason ?? null,
      startTime: body.startTime ?? null,
      endTime: body.endTime ?? null,
      createdAt: new Date().toISOString(),
    };
    scheduleExceptions = [exc, ...scheduleExceptions];
    return { exception: exc } as unknown as T;
  }

  if (pathname.startsWith('/doctors/me/exceptions/') && method === 'DELETE') {
    const id = pathname.split('/').pop()!;
    scheduleExceptions = scheduleExceptions.filter((e) => e.id !== id);
    return undefined as unknown as T;
  }

  if (pathname === '/doctors/me/generate-schedules' && method === 'POST') {
    return { created: 3, skipped: 1 } as unknown as T;
  }

  if (pathname === '/doctors/me/schedules/publish' && method === 'PATCH') {
    const ids: string[] = body.scheduleIds || [];
    schedules = schedules.map((s) => (ids.includes(s.id) ? { ...s, isPublished: true } : s));
    return { publishedCount: ids.length } as unknown as T;
  }

  if (pathname === '/doctors/me/schedules' && method === 'POST') {
    const newSched = {
      id: `sched-demo-${Date.now()}`,
      doctorProfileId: GUEST_IDS.doctorProfileId,
      scheduleDate: body.scheduleDate,
      startAt: body.startAt,
      endAt: body.endAt,
      slotDurationMins: body.slotDurationMins || 30,
      maxPatients: body.maxPatients || 6,
      isPublished: Boolean(body.isPublished),
      bookingMode: body.bookingMode || 'slot',
      clinicInfo: body.clinicInfo || schedules[0].clinicInfo,
      createdAt: new Date().toISOString(),
      _count: { reservations: 0 },
      reservations: [],
    };
    schedules = [newSched, ...schedules];
    return { schedule: newSched } as unknown as T;
  }

  if (pathname.startsWith('/doctors/me/schedules/') && method === 'DELETE') {
    const id = pathname.split('/').pop()!;
    schedules = schedules.filter((s) => s.id !== id);
    return undefined as unknown as T;
  }

  if (pathname === '/doctors/me/shared-records' && method === 'GET') {
    const shared = reservations.filter((r) => r.shareHealthData);
    return {
      data: shared,
      pagination: { total: shared.length },
    } as unknown as T;
  }

  if (pathname === '/doctors' && method === 'GET') {
    return {
      data: doctors,
      pagination: { total: doctors.length },
    } as unknown as T;
  }

  if (pathname.match(/^\/doctors\/[^/]+\/schedules$/) && method === 'GET') {
    const docId = pathname.split('/')[2];
    const docScheds = schedules.filter(
      (s) => s.doctorProfileId === docId || docId === GUEST_IDS.doctorProfileId
    );
    return {
      data: docScheds,
      pagination: { total: docScheds.length },
    } as unknown as T;
  }

  if (pathname.startsWith('/doctors/') && method === 'GET') {
    const id = pathname.split('/').pop()!;
    const doc = doctors.find((d) => d.id === id) ?? doctors[0];
    return { doctor: doc } as unknown as T;
  }

  // ── 7. Reservations, Live Queue & Shared Patient Health Dossier ────────────
  if (pathname === '/reservations/pending-feedback' && method === 'GET') {
    return { pending: false, reservation: null } as unknown as T;
  }

  if (pathname === '/reservations/alerts' && method === 'POST') {
    return {
      subscribed: true,
      message: 'You will be notified immediately if a slot opens up.',
    } as unknown as T;
  }

  if (pathname.match(/^\/reservations\/schedule\/[^/]+\/slots$/) && method === 'GET') {
    const scheduleId = pathname.split('/')[3];
    const sched = schedules.find((s) => s.id === scheduleId) ?? schedules[0];
    const slots = queueSlotsBySchedule[sched.id] ?? queueSlotsBySchedule['sched-demo-today'] ?? [];
    return {
      scheduleId: sched.id,
      scheduleDate: sched.scheduleDate,
      startAt: sched.startAt,
      endAt: sched.endAt,
      slotDurationMins: sched.slotDurationMins,
      slots,
    } as unknown as T;
  }

  if (pathname.match(/^\/reservations\/[^/]+\/patient-data$/) && method === 'GET') {
    return {
      labTests: labTests.map((t) => ({
        ...t,
        date: new Date(t.measuredAt),
        referenceRange: { min: t.refMin, max: t.refMax, text: t.refText },
      })),
      scans: [],
      conditions: patientConditions.map((c, idx) => ({
        id: `cond-${idx}`,
        patientId: GUEST_IDS.patientUserId,
        condition: c,
        source: 'AI Lab Extraction (Al Mokhtabar Report)',
        detectedAt: labFeedbacks[0]?.createdAt ?? new Date().toISOString(),
      })),
      feedbacks: labFeedbacks,
    } as unknown as T;
  }

  if (pathname.match(/^\/reservations\/[^/]+\/status$/) && method === 'PATCH') {
    const reservationId = pathname.split('/')[2];
    const newStatus = body.status;

    Object.keys(queueSlotsBySchedule).forEach((schedId) => {
      queueSlotsBySchedule[schedId] = queueSlotsBySchedule[schedId].map((slot) =>
        slot.reservationId === reservationId ? { ...slot, status: newStatus } : slot
      );
    });

    reservations = reservations.map((r) =>
      r.id === reservationId ? { ...r, status: newStatus, notes: body.notes ?? r.notes } : r
    );

    const updated = reservations.find((r) => r.id === reservationId) ?? reservations[0];
    return { reservation: updated } as unknown as T;
  }

  if (pathname === '/reservations' && method === 'GET') {
    const tab = params.get('tab') || 'upcoming';
    let list = reservations;
    if (tab === 'upcoming') {
      list = reservations.filter((r) => ['scheduled', 'confirmed', 'in_progress'].includes(r.status));
    } else if (tab === 'past') {
      list = reservations.filter((r) => ['completed', 'no_show'].includes(r.status));
    } else if (tab === 'cancelled') {
      list = reservations.filter((r) => r.status === 'cancelled');
    }
    return { data: list } as unknown as T;
  }

  if (pathname === '/reservations' && method === 'POST') {
    const sched = schedules.find((s) => s.id === body.doctorScheduleId) ?? schedules[0];
    const doc = doctors.find((d) => d.id === sched.doctorProfileId) ?? doctors[0];
    const slotStart = new Date(
      new Date(sched.startAt).getTime() + (body.slotIndex || 0) * sched.slotDurationMins * 60000
    );
    const slotEnd = new Date(slotStart.getTime() + sched.slotDurationMins * 60000);

    const created = {
      id: `res-demo-${Date.now()}`,
      userId: GUEST_IDS.patientUserId,
      doctorScheduleId: sched.id,
      slotIndex: body.slotIndex ?? 0,
      startAt: slotStart.toISOString(),
      endAt: slotEnd.toISOString(),
      reason: body.reason || 'Clinical consultation',
      status: 'confirmed' as const,
      notes: body.notes ?? null,
      shareHealthData: Boolean(body.shareHealthData ?? true),
      notifyOnCancel: Boolean(body.notifyOnCancel ?? true),
      cancelDeadlineAt: slotStart.toISOString(),
      createdAt: new Date().toISOString(),
      doctorSchedule: {
        bookingMode: sched.bookingMode,
        clinicInfo: sched.clinicInfo,
        doctorProfile: doc,
      },
    };
    reservations = [created, ...reservations];
    sched.reservations = [...(sched.reservations || []), { slotIndex: created.slotIndex }];
    return { reservation: created } as unknown as T;
  }

  if (pathname.startsWith('/reservations/') && method === 'DELETE') {
    const id = pathname.split('/').pop()!;
    reservations = reservations.map((r) =>
      r.id === id ? { ...r, status: 'cancelled' as const } : r
    );
    return undefined as unknown as T;
  }

  // ── 8. Feedbacks & Notifications ───────────────────────────────────────────
  if (pathname === '/feedbacks/doctor' && method === 'GET') {
    return doctorReviews as unknown as T;
  }

  if (pathname === '/feedbacks/submit' && method === 'POST') {
    return { success: true, message: 'Thank you for your feedback!' } as unknown as T;
  }

  if (pathname === '/notifications' && method === 'GET') {
    return {
      data: notifications,
      pagination: { total: notifications.length },
    } as unknown as T;
  }

  if (pathname === '/notifications/unread-count' && method === 'GET') {
    const count = notifications.filter((n) => !n.isRead).length;
    return { count } as unknown as T;
  }

  if (pathname === '/notifications/read' && method === 'PATCH') {
    const ids: string[] = body.ids || [];
    notifications = notifications.map((n) =>
      ids.length === 0 || ids.includes(n.id) ? { ...n, isRead: true } : n
    );
    return undefined as unknown as T;
  }

  // Fallback for any other endpoint in demo mode
  return { success: true, data: [] } as unknown as T;
}
