import {
  CHILD_AGE_OPTIONS,
  LEAD_STATUS_OPTIONS,
  type ChildAgeOption,
  type LeadFormInput,
  type LeadRecord,
  type LeadStats,
  type LeadStatus,
  type LeadValidationResult,
} from '../types/lead';

// Exact schema limits mirrored from firebase-blueprint.json & firestore.rules
export const LEAD_CONSTRAINTS = {
  parentNameMin: 2,
  parentNameMax: 120,
  mobileMin: 7,
  mobileMax: 20,
  mobilePattern: /^[0-9+()\-\s]{7,20}$/,
  emailMax: 160,
  emailPattern: /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/,
  cityMax: 80,
  notesMax: 1000,
  referenceCodePattern: /^MGU-[A-Z0-9]{4,12}$/,
} as const;

export const PRIMARY_ADMIN_EMAIL = 'sumitsanjaypandey910@gmail.com';

export function sanitizeSingleLine(value: string, maxLength: number): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function validateLeadInput(input: LeadFormInput): LeadValidationResult {
  const parentName = sanitizeSingleLine(input.parentName ?? '', LEAD_CONSTRAINTS.parentNameMax);
  const mobile = sanitizeSingleLine(input.mobile ?? '', LEAD_CONSTRAINTS.mobileMax);
  const email = sanitizeSingleLine(input.email ?? '', LEAD_CONSTRAINTS.emailMax);
  const city = sanitizeSingleLine(input.city ?? '', LEAD_CONSTRAINTS.cityMax);
  const rawNotes = (input.notes ?? '').trim().slice(0, LEAD_CONSTRAINTS.notesMax);
  const rawAge = (input.childAge ?? '').trim();
  const status: LeadStatus =
    input.status && LEAD_STATUS_OPTIONS.includes(input.status) ? input.status : 'new';

  const errors: Partial<Record<keyof LeadFormInput, string>> = {};

  if (parentName.length < LEAD_CONSTRAINTS.parentNameMin) {
    errors.parentName = 'Please enter the parent or guardian full name.';
  }

  if (!mobile) {
    errors.mobile = 'Please enter a mobile number so we can share session details.';
  } else {
    const digitCount = mobile.replace(/\D/g, '').length;
    if (!LEAD_CONSTRAINTS.mobilePattern.test(mobile) || digitCount < 7 || digitCount > 15) {
      errors.mobile = 'Please enter a valid contact number (7–15 digits).';
    }
  }

  if (email !== '' && !LEAD_CONSTRAINTS.emailPattern.test(email)) {
    errors.email = 'Please enter a valid email address or leave this field blank.';
  }

  const isValidAge = (CHILD_AGE_OPTIONS as readonly string[]).includes(rawAge);
  if (!isValidAge) {
    errors.childAge = "Please select your child's age group.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      parentName,
      mobile,
      email,
      childAge: isValidAge ? (rawAge as ChildAgeOption) : '',
      city,
      notes: rawNotes,
      status,
    },
  };
}

export function generateReferenceCode(randomFn: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(randomFn() * alphabet.length) % alphabet.length;
    suffix += alphabet[idx];
  }
  return `MGU-${suffix}`;
}

export function filterLeads(
  leads: LeadRecord[],
  options: {
    search?: string;
    status?: LeadStatus | 'all';
    age?: ChildAgeOption | 'all';
  },
): LeadRecord[] {
  const query = (options.search ?? '').trim().toLowerCase();
  const statusFilter = options.status ?? 'all';
  const ageFilter = options.age ?? 'all';

  return leads.filter((lead) => {
    if (statusFilter !== 'all' && lead.status !== statusFilter) {
      return false;
    }
    if (ageFilter !== 'all' && lead.childAge !== ageFilter) {
      return false;
    }
    if (query) {
      const haystack = [
        lead.parentName,
        lead.mobile,
        lead.email,
        lead.city,
        lead.referenceCode,
        lead.notes,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function computeLeadStats(leads: LeadRecord[]): LeadStats {
  const byAge: Record<ChildAgeOption, number> = {
    '3–5 years': 0,
    '6–8 years': 0,
    '9–12 years': 0,
  };

  let newCount = 0;
  let contactedCount = 0;
  let confirmedCount = 0;
  let archivedCount = 0;

  for (const lead of leads) {
    if (lead.status === 'new') newCount += 1;
    else if (lead.status === 'contacted') contactedCount += 1;
    else if (lead.status === 'confirmed') confirmedCount += 1;
    else if (lead.status === 'archived') archivedCount += 1;

    if (lead.childAge in byAge) {
      byAge[lead.childAge] += 1;
    }
  }

  return {
    total: leads.length,
    newCount,
    contactedCount,
    confirmedCount,
    archivedCount,
    byAge,
  };
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(normalized) ? `'${normalized}` : normalized;
  if (/[",]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function serializeLeadsToCsv(leads: LeadRecord[]): string {
  const headers = [
    'Reference Code',
    'Parent / Guardian Name',
    'Mobile Number',
    'Email',
    "Child's Age",
    'City',
    'Status',
    'Source',
    'Notes',
    'Submitted At',
  ];

  const rows = leads.map((lead) =>
    [
      lead.referenceCode,
      lead.parentName,
      lead.mobile,
      lead.email,
      lead.childAge,
      lead.city,
      lead.status,
      lead.source,
      lead.notes,
      lead.createdAt.toISOString(),
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}

export function formatLeadStatusLabel(status: LeadStatus): string {
  switch (status) {
    case 'new':
      return 'New';
    case 'contacted':
      return 'Contacted';
    case 'confirmed':
      return 'Confirmed';
    case 'archived':
      return 'Archived';
  }
}

export function formatLeadSourceLabel(source: LeadRecord['source']): string {
  switch (source) {
    case 'landing_page':
      return 'Landing page';
    case 'admin_manual':
      return 'Added manually';
    case 'sample_seed':
      return 'Sample record';
  }
}

export function buildSampleLeads(): Array<{
  parentName: string;
  mobile: string;
  email: string;
  childAge: ChildAgeOption;
  city: string;
  status: LeadStatus;
  notes: string;
  source: 'sample_seed';
  referenceCode: string;
}> {
  return [
    {
      parentName: 'Ananya Deshmukh',
      mobile: '+91 98201 44512',
      email: 'ananya.deshmukh@example.com',
      childAge: '6–8 years',
      city: 'Pune',
      status: 'confirmed',
      notes: 'Confirmed over phone. Interested in desk posture and pencil grip.',
      source: 'sample_seed',
      referenceCode: 'MGU-24A8K1',
    },
    {
      parentName: 'Rohan Kulkarni',
      mobile: '+91 98670 31804',
      email: 'rohan.kulkarni@example.com',
      childAge: '3–5 years',
      city: 'Mumbai',
      status: 'new',
      notes: 'Submitted inquiry from event landing page.',
      source: 'sample_seed',
      referenceCode: 'MGU-59C2M7',
    },
    {
      parentName: 'Meera Nair',
      mobile: '+91 97412 88219',
      email: '',
      childAge: '9–12 years',
      city: 'Bengaluru',
      status: 'contacted',
      notes: 'Sent joining details via WhatsApp; awaiting confirmation.',
      source: 'sample_seed',
      referenceCode: 'MGU-73D4P9',
    },
    {
      parentName: 'Siddharth Joshi',
      mobile: '+91 99104 67231',
      email: 'siddharth.j@example.com',
      childAge: '6–8 years',
      city: 'Nagpur',
      status: 'new',
      notes: 'Asked about schoolbag weight guidance.',
      source: 'sample_seed',
      referenceCode: 'MGU-81E6Q3',
    },
    {
      parentName: 'Kavita Iyer',
      mobile: '+91 98450 12098',
      email: 'kavita.iyer@example.com',
      childAge: '3–5 years',
      city: 'Thane',
      status: 'confirmed',
      notes: 'Attending with spouse and 4-year-old daughter.',
      source: 'sample_seed',
      referenceCode: 'MGU-94F7R5',
    },
  ];
}
