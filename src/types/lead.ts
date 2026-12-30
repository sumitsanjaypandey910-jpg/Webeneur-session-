export const CHILD_AGE_OPTIONS = ['3–5 years', '6–8 years', '9–12 years'] as const;
export type ChildAgeOption = (typeof CHILD_AGE_OPTIONS)[number];

export const LEAD_STATUS_OPTIONS = ['new', 'contacted', 'confirmed', 'archived'] as const;
export type LeadStatus = (typeof LEAD_STATUS_OPTIONS)[number];

export const LEAD_SOURCE_OPTIONS = ['landing_page', 'admin_manual', 'sample_seed'] as const;
export type LeadSource = (typeof LEAD_SOURCE_OPTIONS)[number];

export interface LeadRecord {
  id: string;
  parentName: string;
  mobile: string;
  email: string;
  childAge: ChildAgeOption;
  city: string;
  status: LeadStatus;
  notes: string;
  source: LeadSource;
  referenceCode: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LeadFormInput {
  parentName: string;
  mobile: string;
  email: string;
  childAge: string;
  city: string;
  notes?: string;
  status?: LeadStatus;
}

export interface LeadValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof LeadFormInput, string>>;
  sanitized: {
    parentName: string;
    mobile: string;
    email: string;
    childAge: ChildAgeOption | '';
    city: string;
    notes: string;
    status: LeadStatus;
  };
}

export interface LeadStats {
  total: number;
  newCount: number;
  contactedCount: number;
  confirmedCount: number;
  archivedCount: number;
  byAge: Record<ChildAgeOption, number>;
}
