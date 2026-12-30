import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  type ChildAgeOption,
  type LeadFormInput,
  type LeadRecord,
  type LeadSource,
  type LeadStatus,
} from '../types/lead';
import {
  buildSampleLeads,
  generateReferenceCode,
  PRIMARY_ADMIN_EMAIL,
  validateLeadInput,
} from '../utils/leadValidation';

const LEADS_COLLECTION = 'leads';
const ADMINS_COLLECTION = 'admins';

function toDate(value: unknown): Date {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (value instanceof Date) {
    return value;
  }
  return new Date();
}

function mapLeadDoc(id: string, data: DocumentData): LeadRecord {
  return {
    id,
    parentName: String(data.parentName ?? ''),
    mobile: String(data.mobile ?? ''),
    email: String(data.email ?? ''),
    childAge: data.childAge as ChildAgeOption,
    city: String(data.city ?? ''),
    status: (data.status as LeadStatus) ?? 'new',
    notes: String(data.notes ?? ''),
    source: (data.source as LeadSource) ?? 'landing_page',
    referenceCode: String(data.referenceCode ?? ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    return false;
  }
  if (user.email === PRIMARY_ADMIN_EMAIL) {
    return true;
  }
  const path = `${ADMINS_COLLECTION}/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, user.uid));
    return snap.exists();
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.toLowerCase().includes('missing or insufficient permissions')
    ) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitPublicLead(input: LeadFormInput): Promise<{
  id: string;
  referenceCode: string;
  parentName: string;
  childAge: ChildAgeOption;
}> {
  const validation = validateLeadInput(input);
  if (!validation.valid || validation.sanitized.childAge === '') {
    throw new Error('Please check the highlighted fields before submitting.');
  }

  const docRef = doc(collection(db, LEADS_COLLECTION));
  const referenceCode = generateReferenceCode();
  const payload = {
    parentName: validation.sanitized.parentName,
    mobile: validation.sanitized.mobile,
    email: validation.sanitized.email,
    childAge: validation.sanitized.childAge,
    city: validation.sanitized.city,
    status: 'new' as const,
    notes: '',
    source: 'landing_page' as const,
    referenceCode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, payload);
    return {
      id: docRef.id,
      referenceCode,
      parentName: validation.sanitized.parentName,
      childAge: validation.sanitized.childAge,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${LEADS_COLLECTION}/${docRef.id}`);
  }
}

export async function createAdminLead(input: LeadFormInput): Promise<LeadRecord> {
  const validation = validateLeadInput(input);
  if (!validation.valid || validation.sanitized.childAge === '') {
    throw new Error('Please complete all required lead fields with valid information.');
  }

  const docRef = doc(collection(db, LEADS_COLLECTION));
  const referenceCode = generateReferenceCode();
  const now = new Date();

  const payload = {
    parentName: validation.sanitized.parentName,
    mobile: validation.sanitized.mobile,
    email: validation.sanitized.email,
    childAge: validation.sanitized.childAge,
    city: validation.sanitized.city,
    status: validation.sanitized.status,
    notes: validation.sanitized.notes,
    source: 'admin_manual' as const,
    referenceCode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, payload);
    return {
      id: docRef.id,
      parentName: payload.parentName,
      mobile: payload.mobile,
      email: payload.email,
      childAge: payload.childAge,
      city: payload.city,
      status: payload.status,
      notes: payload.notes,
      source: payload.source,
      referenceCode,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${LEADS_COLLECTION}/${docRef.id}`);
  }
}

export async function fetchAllLeads(): Promise<LeadRecord[]> {
  try {
    const q = query(
      collection(db, LEADS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(250),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => mapLeadDoc(docSnap.id, docSnap.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, LEADS_COLLECTION);
  }
}

export async function updateLeadRecord(
  leadId: string,
  updates: {
    parentName?: string;
    mobile?: string;
    email?: string;
    childAge?: ChildAgeOption;
    city?: string;
    status?: LeadStatus;
    notes?: string;
  },
): Promise<void> {
  const path = `${LEADS_COLLECTION}/${leadId}`;
  try {
    await updateDoc(doc(db, LEADS_COLLECTION, leadId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLeadRecord(leadId: string): Promise<void> {
  const path = `${LEADS_COLLECTION}/${leadId}`;
  try {
    await deleteDoc(doc(db, LEADS_COLLECTION, leadId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleLeads(): Promise<void> {
  const samples = buildSampleLeads();
  const batch = writeBatch(db);
  for (const sample of samples) {
    const ref = doc(collection(db, LEADS_COLLECTION));
    batch.set(ref, {
      ...sample,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, LEADS_COLLECTION);
  }
}
