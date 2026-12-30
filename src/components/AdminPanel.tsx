import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Download,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import {
  CHILD_AGE_OPTIONS,
  LEAD_STATUS_OPTIONS,
  type ChildAgeOption,
  type LeadFormInput,
  type LeadRecord,
  type LeadStatus,
} from '../types/lead';
import {
  computeLeadStats,
  filterLeads,
  formatLeadSourceLabel,
  formatLeadStatusLabel,
  LEAD_CONSTRAINTS,
  PRIMARY_ADMIN_EMAIL,
  serializeLeadsToCsv,
  validateLeadInput,
} from '../utils/leadValidation';
import {
  createAdminLead,
  deleteLeadRecord,
  fetchAllLeads,
  seedSampleLeads,
  updateLeadRecord,
} from '../services/leadsService';
import { BrandLogo } from './BrandLogo';

interface AdminPanelProps {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  adminCheckPending: boolean;
  onBackToLanding: () => void;
}

const statusTone: Record<LeadStatus, string> = {
  new: 'bg-sky-50 text-[#0B3568] border-sky-200',
  contacted: 'bg-[#FFF6E3] text-[#9A5B06] border-amber-200',
  confirmed: 'bg-[#E9F6F2] text-[#0F6B5C] border-emerald-200',
  archived: 'bg-slate-100 text-slate-600 border-slate-200',
};

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function AdminPanel({
  authReady,
  user,
  isAdmin,
  adminCheckPending,
  onBackToLanding,
}: AdminPanelProps) {
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'all'>('all');
  const [ageFilter, setAgeFilter] = useState<ChildAgeOption | 'all'>('all');

  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [drawerForm, setDrawerForm] = useState<{
    parentName: string;
    mobile: string;
    email: string;
    childAge: ChildAgeOption;
    city: string;
    status: LeadStatus;
    notes: string;
  } | null>(null);
  const [drawerError, setDrawerError] = useState('');
  const [savingDrawer, setSavingDrawer] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<LeadFormInput>({
    parentName: '',
    mobile: '',
    email: '',
    childAge: '6–8 years',
    city: '',
    status: 'new',
    notes: '',
  });
  const [addErrors, setAddErrors] = useState<Partial<Record<keyof LeadFormInput, string>>>({});
  const [addingLead, setAddingLead] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [bannerMessage, setBannerMessage] = useState('');

  const loadLeads = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setLoadError('');
    try {
      const records = await fetchAllLeads();
      setLeads(records);
    } catch (error) {
      console.error('Failed to load leads:', error);
      setLoadError('Could not load saved leads from the database. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadLeads();
    }
  }, [authReady, isAdmin, loadLeads]);

  const filteredLeads = useMemo(
    () =>
      filterLeads(leads, {
        search: searchQuery,
        status: statusFilter,
        age: ageFilter,
      }),
    [leads, searchQuery, statusFilter, ageFilter],
  );

  const stats = useMemo(() => computeLeadStats(leads), [leads]);

  const showTransientMessage = (msg: string) => {
    setBannerMessage(msg);
    window.setTimeout(() => {
      setBannerMessage((current) => (current === msg ? '' : current));
    }, 3500);
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Sign-in failed:', error);
      setAuthError('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setLeads([]);
    setSelectedLead(null);
    setDrawerForm(null);
  };

  const openDrawer = (lead: LeadRecord) => {
    setSelectedLead(lead);
    setDrawerForm({
      parentName: lead.parentName,
      mobile: lead.mobile,
      email: lead.email,
      childAge: lead.childAge,
      city: lead.city,
      status: lead.status,
      notes: lead.notes,
    });
    setDrawerError('');
    setConfirmDeleteId(null);
  };

  const closeDrawer = () => {
    setSelectedLead(null);
    setDrawerForm(null);
    setDrawerError('');
    setConfirmDeleteId(null);
  };

  const handleQuickStatusChange = async (lead: LeadRecord, nextStatus: LeadStatus) => {
    if (lead.status === nextStatus) return;
    setLeads((prev) =>
      prev.map((item) =>
        item.id === lead.id ? { ...item, status: nextStatus, updatedAt: new Date() } : item,
      ),
    );
    try {
      await updateLeadRecord(lead.id, { status: nextStatus });
      showTransientMessage(`Updated ${lead.parentName} to ${formatLeadStatusLabel(nextStatus)}.`);
    } catch (error) {
      console.error('Quick status update failed:', error);
      setLoadError('Could not update lead status. Refreshing list.');
      void loadLeads();
    }
  };

  const handleSaveDrawer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedLead || !drawerForm) return;
    const validation = validateLeadInput(drawerForm);
    if (!validation.valid || validation.sanitized.childAge === '') {
      setDrawerError(
        Object.values(validation.errors)[0] ?? 'Please check the lead fields before saving.',
      );
      return;
    }

    setSavingDrawer(true);
    setDrawerError('');
    try {
      const updates = {
        parentName: validation.sanitized.parentName,
        mobile: validation.sanitized.mobile,
        email: validation.sanitized.email,
        childAge: validation.sanitized.childAge,
        city: validation.sanitized.city,
        status: validation.sanitized.status,
        notes: validation.sanitized.notes,
      };
      await updateLeadRecord(selectedLead.id, updates);
      setLeads((prev) =>
        prev.map((item) =>
          item.id === selectedLead.id ? { ...item, ...updates, updatedAt: new Date() } : item,
        ),
      );
      setSelectedLead({ ...selectedLead, ...updates, updatedAt: new Date() });
      showTransientMessage(`Saved changes for ${updates.parentName}.`);
      closeDrawer();
    } catch (error) {
      console.error('Drawer update failed:', error);
      setDrawerError('Could not save changes. Please verify your connection and retry.');
    } finally {
      setSavingDrawer(false);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    try {
      await deleteLeadRecord(leadId);
      setLeads((prev) => prev.filter((item) => item.id !== leadId));
      if (selectedLead?.id === leadId) {
        closeDrawer();
      }
      setConfirmDeleteId(null);
      showTransientMessage('Lead deleted permanently.');
    } catch (error) {
      console.error('Delete lead failed:', error);
      setLoadError('Could not delete lead. Please try again.');
    }
  };

  const handleAddLeadSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = validateLeadInput(addForm);
    if (!validation.valid) {
      setAddErrors(validation.errors);
      return;
    }
    setAddErrors({});
    setAddingLead(true);
    try {
      const created = await createAdminLead(addForm);
      setLeads((prev) => [created, ...prev]);
      setShowAddModal(false);
      setAddForm({
        parentName: '',
        mobile: '',
        email: '',
        childAge: '6–8 years',
        city: '',
        status: 'new',
        notes: '',
      });
      showTransientMessage(`Added lead for ${created.parentName}.`);
    } catch (error) {
      console.error('Manual add lead failed:', error);
      setLoadError('Could not save the new lead. Please try again.');
    } finally {
      setAddingLead(false);
    }
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    setLoadError('');
    try {
      await seedSampleLeads();
      await loadLeads();
      showTransientMessage('Loaded 5 sample parent leads.');
    } catch (error) {
      console.error('Sample seed failed:', error);
      setLoadError('Could not load sample records.');
    } finally {
      setSeeding(false);
    }
  };

  const handleExportCsv = () => {
    if (filteredLeads.length === 0) return;
    const csv = serializeLeadsToCsv(filteredLeads);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `mind-grow-up-jr-leads-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!authReady || adminCheckPending) {
    return (
      <div className="min-h-screen bg-[#F4F8FB] flex items-center justify-center px-6">
        <div className="flex items-center gap-3 text-sm font-medium text-[#0B3568]">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          Checking admin access...
        </div>
      </div>
    );
  }

  // Sign-In Gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F4F8FB] flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 lg:px-10 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToLanding}
            className="cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0B3568] rounded-md"
          >
            <BrandLogo />
          </button>
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B3568] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to landing page
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 md:p-10">
            <h1 className="font-display text-2xl font-bold text-[#0B3568] mb-2">
              Admin sign in
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-7">
              Sign in with an authorized Google account to view, update, and export parent leads
              collected from the event landing page.
            </p>

            {authError && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#0B3568] px-5 py-3 text-sm font-semibold text-white hover:bg-[#07264B] disabled:opacity-70 transition-colors cursor-pointer"
            >
              {signingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                <>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <path
                      fill="#FFFFFF"
                      d="M21.35 11.1H12v2.92h5.36c-.23 1.24-.93 2.3-1.99 3.01v2.5h3.22c1.89-1.74 2.98-4.3 2.98-7.35 0-.7-.06-1.38-.22-2.08z"
                    />
                    <path
                      fill="#E5E7EB"
                      d="M12 22c2.7 0 4.96-.9 6.61-2.47l-3.22-2.5c-.9.6-2.04.96-3.39.96-2.61 0-4.82-1.76-5.61-4.13H3.06v2.59C4.7 19.72 8.08 22 12 22z"
                    />
                    <path
                      fill="#D1D5DB"
                      d="M6.39 13.86A6.01 6.01 0 0 1 6.08 12c0-.65.11-1.27.31-1.86V7.55H3.06A10 10 0 0 0 2 12c0 1.61.39 3.14 1.06 4.45l3.33-2.59z"
                    />
                    <path
                      fill="#FFFFFF"
                      d="M12 6.01c1.47 0 2.79.5 3.82 1.5l2.87-2.87C16.95 3.02 14.69 2 12 2 8.08 2 4.7 4.28 3.06 7.55l3.33 2.59C7.18 7.77 9.39 6.01 12 6.01z"
                    />
                  </svg>
                  Continue with Google
                </>
              )}
            </button>

            <p className="mt-5 text-xs text-slate-500 leading-relaxed">
              Protected by Firebase Authentication and Firestore access rules. Only approved
              organizer accounts can read parent contact details.
            </p>
          </div>
        </main>
      </div>
    );
  }

  // Unauthorized signed-in user gate
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F4F8FB] flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 lg:px-10 h-16 flex items-center justify-between">
          <BrandLogo />
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B3568] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to landing page
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-amber-50 text-[#9A5B06] flex items-center justify-center mb-4">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#0B3568] mb-2">
              Access restricted
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              You are signed in as <span className="font-medium text-slate-900">{user.email}</span>.
              Lead records are restricted to authorized organizers (such as{' '}
              <span className="font-medium text-slate-900">{PRIMARY_ADMIN_EMAIL}</span>).
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B3568] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#07264B] cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Switch account
              </button>
              <button
                type="button"
                onClick={onBackToLanding}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Return to site
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Authorized Admin Dashboard
  return (
    <div className="min-h-screen bg-[#F4F8FB] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button type="button" onClick={onBackToLanding} className="cursor-pointer">
            <BrandLogo />
          </button>
        </div>

        <nav
          aria-label="Admin sidebar navigation"
          className="p-4 flex lg:flex-col gap-1.5 overflow-x-auto"
        >
          <button
            type="button"
            className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F4F8FB] text-[#0B3568] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            Leads overview
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-[#0B3568] text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add manual lead
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLeads.length === 0}
            className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-[#0B3568] disabled:opacity-45 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-[#0B3568] text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            View landing page
          </button>
        </nav>

        <div className="hidden lg:block mt-auto p-4 border-t border-slate-200">
          <div className="text-xs font-medium text-slate-500 truncate mb-2">
            {user.displayName || user.email}
          </div>
          <div className="text-xs text-slate-400 truncate mb-3">{user.email}</div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 h-16 px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="text-sm text-slate-500 truncate">
            <span>Mind Grow Up Jr.</span>
            <span className="mx-2 text-slate-300">/</span>
            <span className="font-semibold text-[#0B3568]">Saved Leads</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={loadLeads}
              disabled={loading}
              aria-label="Refresh leads"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EE5649] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#D94538] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add lead
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 space-y-6">
          {bannerMessage && (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-[#E9F6F2] px-4 py-2.5 text-sm font-medium text-[#0F6B5C]"
            >
              {bannerMessage}
            </div>
          )}

          {loadError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center justify-between gap-4"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={loadLeads}
                className="text-xs font-semibold underline cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* KPI Strip */}
          <section
            aria-label="Lead summary metrics"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1.5">Total leads</div>
              <div className="font-mono text-3xl font-semibold text-[#0B3568] tabular-nums">
                {stats.total}
              </div>
              <div className="mt-2 text-xs text-slate-500 tabular-nums">
                3–5: {stats.byAge['3–5 years']} · 6–8: {stats.byAge['6–8 years']} · 9–12:{' '}
                {stats.byAge['9–12 years']}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1.5">New inquiries</div>
              <div className="font-mono text-3xl font-semibold text-[#0B3568] tabular-nums">
                {stats.newCount}
              </div>
              <div className="mt-2 text-xs text-slate-500">Awaiting first follow-up</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1.5">Contacted</div>
              <div className="font-mono text-3xl font-semibold text-[#9A5B06] tabular-nums">
                {stats.contactedCount}
              </div>
              <div className="mt-2 text-xs text-slate-500">Outreach sent</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500 mb-1.5">Confirmed</div>
              <div className="font-mono text-3xl font-semibold text-[#0F6B5C] tabular-nums">
                {stats.confirmedCount}
              </div>
              <div className="mt-2 text-xs text-slate-500">Ready for 3 Jan session</div>
            </div>
          </section>

          {/* Filters & Search Toolbar */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                {(['all', ...LEAD_STATUS_OPTIONS] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === status
                        ? 'bg-white text-[#0B3568] shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status === 'all' ? 'All statuses' : formatLeadStatusLabel(status)}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Search leads"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, phone, ref..."
                    className="w-full sm:w-64 rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B3568]/15 focus:border-[#0B3568]"
                  />
                </div>
                <select
                  aria-label="Filter by child age"
                  value={ageFilter}
                  onChange={(e) => setAgeFilter(e.target.value as ChildAgeOption | 'all')}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3568]/15 focus:border-[#0B3568]"
                >
                  <option value="all">All age groups</option>
                  {CHILD_AGE_OPTIONS.map((age) => (
                    <option key={age} value={age}>
                      {age}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table States */}
            {loading && leads.length === 0 ? (
              <div className="p-6 space-y-3" aria-busy="true" aria-label="Loading leads">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="h-11 rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : leads.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h2 className="font-display text-lg font-bold text-[#0B3568] mb-1.5">
                  No leads saved yet
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
                  When parents submit the registration form on the landing page, their contact
                  details appear here automatically.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3568] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#07264B] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add first lead
                  </button>
                  <button
                    type="button"
                    onClick={handleSeedSamples}
                    disabled={seeding}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
                  >
                    {seeding && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    Load sample leads
                  </button>
                </div>
              </div>
            ) : filteredLeads.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <h2 className="font-display text-base font-bold text-[#0B3568] mb-1">
                  No matching leads
                </h2>
                <p className="text-sm text-slate-600 mb-4">
                  Try clearing your search or changing the status and age filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                    setAgeFilter('all');
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4">Parent / guardian</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Child age</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Submitted</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredLeads.map((lead) => (
                      <tr
                        key={lead.id}
                        className="hover:bg-[#F4F8FB]/70 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-xs font-medium text-[#0B3568] tabular-nums whitespace-nowrap">
                          {lead.referenceCode}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{lead.parentName}</div>
                          <div className="text-xs text-slate-500">
                            {lead.city ? `${lead.city} · ` : ''}
                            {formatLeadSourceLabel(lead.source)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono text-xs text-slate-800 tabular-nums">
                            {lead.mobile}
                          </div>
                          {lead.email && (
                            <div className="text-xs text-slate-500 truncate max-w-[200px]">
                              {lead.email}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {lead.childAge}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Update status for ${lead.parentName}`}
                            value={lead.status}
                            onChange={(e) =>
                              handleQuickStatusChange(lead, e.target.value as LeadStatus)
                            }
                            className={`rounded-md border px-2 py-1 text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B3568]/15 ${statusTone[lead.status]}`}
                          >
                            {LEAD_STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>
                                {formatLeadStatusLabel(status)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatDateTime(lead.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openDrawer(lead)}
                            aria-label={`View details for ${lead.parentName}`}
                            className="text-xs font-semibold text-[#0B3568] hover:text-[#EE5649] transition-colors cursor-pointer"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Lead Detail & Edit Slide-over Drawer */}
      {selectedLead && drawerForm && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Manage lead for ${selectedLead.parentName}`}
        >
          <div className="w-full max-w-md bg-white h-full overflow-y-auto border-l border-slate-200 flex flex-col">
            <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="font-mono text-xs font-semibold text-[#EE5649] tabular-nums">
                  {selectedLead.referenceCode}
                </div>
                <h2 className="font-display text-lg font-bold text-[#0B3568]">
                  Manage lead
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close lead details"
                className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveDrawer} className="p-6 flex-1 flex flex-col gap-4">
              <div>
                <label
                  htmlFor="edit-parent-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Parent / guardian name
                </label>
                <input
                  id="edit-parent-name"
                  type="text"
                  required
                  maxLength={LEAD_CONSTRAINTS.parentNameMax}
                  value={drawerForm.parentName}
                  onChange={(e) =>
                    setDrawerForm((prev) => prev && { ...prev, parentName: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#0B3568]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-mobile"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Mobile number
                  </label>
                  <input
                    id="edit-mobile"
                    type="tel"
                    required
                    maxLength={LEAD_CONSTRAINTS.mobileMax}
                    value={drawerForm.mobile}
                    onChange={(e) =>
                      setDrawerForm((prev) => prev && { ...prev, mobile: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 font-mono tabular-nums focus:outline-none focus:border-[#0B3568]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-age"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Child&apos;s age
                  </label>
                  <select
                    id="edit-age"
                    value={drawerForm.childAge}
                    onChange={(e) =>
                      setDrawerForm(
                        (prev) => prev && { ...prev, childAge: e.target.value as ChildAgeOption },
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#0B3568]"
                  >
                    {CHILD_AGE_OPTIONS.map((age) => (
                      <option key={age} value={age}>
                        {age}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-email"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="edit-email"
                    type="email"
                    maxLength={LEAD_CONSTRAINTS.emailMax}
                    value={drawerForm.email}
                    onChange={(e) =>
                      setDrawerForm((prev) => prev && { ...prev, email: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#0B3568]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-city"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    City
                  </label>
                  <input
                    id="edit-city"
                    type="text"
                    maxLength={LEAD_CONSTRAINTS.cityMax}
                    value={drawerForm.city}
                    onChange={(e) =>
                      setDrawerForm((prev) => prev && { ...prev, city: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#0B3568]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-status"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Status
                </label>
                <select
                  id="edit-status"
                  value={drawerForm.status}
                  onChange={(e) =>
                    setDrawerForm(
                      (prev) => prev && { ...prev, status: e.target.value as LeadStatus },
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#0B3568]"
                >
                  {LEAD_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {formatLeadStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="edit-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Organizer follow-up notes
                </label>
                <textarea
                  id="edit-notes"
                  rows={4}
                  maxLength={LEAD_CONSTRAINTS.notesMax}
                  value={drawerForm.notes}
                  onChange={(e) =>
                    setDrawerForm((prev) => prev && { ...prev, notes: e.target.value })
                  }
                  placeholder="Add call notes, preferred batch timing, or questions..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#0B3568]"
                />
              </div>

              {drawerError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {drawerError}
                </p>
              )}

              <div className="pt-4 mt-auto border-t border-slate-200 flex items-center justify-between gap-3">
                {confirmDeleteId === selectedLead.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDeleteLead(selectedLead.id)}
                      className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                    >
                      Confirm delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-xs font-medium text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedLead.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Delete
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingDrawer}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3568] px-4 py-2 text-xs font-semibold text-white hover:bg-[#07264B] disabled:opacity-70 cursor-pointer"
                  >
                    {savingDrawer && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Save changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Add Lead Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Add manual lead"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B3568]">
                Add manual lead
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleAddLeadSubmit} noValidate className="p-6 space-y-4">
              <div>
                <label
                  htmlFor="add-parent-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Parent / guardian name *
                </label>
                <input
                  id="add-parent-name"
                  type="text"
                  required
                  value={addForm.parentName}
                  onChange={(e) => setAddForm((prev) => ({ ...prev, parentName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0B3568]"
                />
                {addErrors.parentName && (
                  <p className="mt-1 text-xs text-red-600">{addErrors.parentName}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="add-mobile"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Mobile number *
                  </label>
                  <input
                    id="add-mobile"
                    type="tel"
                    required
                    value={addForm.mobile}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, mobile: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#0B3568]"
                  />
                  {addErrors.mobile && (
                    <p className="mt-1 text-xs text-red-600">{addErrors.mobile}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="add-age"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Child&apos;s age *
                  </label>
                  <select
                    id="add-age"
                    value={addForm.childAge}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, childAge: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0B3568]"
                  >
                    {CHILD_AGE_OPTIONS.map((age) => (
                      <option key={age} value={age}>
                        {age}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="add-email"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="add-email"
                    type="email"
                    value={addForm.email}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0B3568]"
                  />
                  {addErrors.email && (
                    <p className="mt-1 text-xs text-red-600">{addErrors.email}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="add-city"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    City
                  </label>
                  <input
                    id="add-city"
                    type="text"
                    value={addForm.city}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, city: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0B3568]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="add-status"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Status
                  </label>
                  <select
                    id="add-status"
                    value={addForm.status}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, status: e.target.value as LeadStatus }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0B3568]"
                  >
                    {LEAD_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {formatLeadStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="add-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Notes
                </label>
                <textarea
                  id="add-notes"
                  rows={2}
                  value={addForm.notes ?? ''}
                  onChange={(e) => setAddForm((prev) => ({ ...prev, notes: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0B3568]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingLead}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#EE5649] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D94538] disabled:opacity-70 cursor-pointer"
                >
                  {addingLead && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
