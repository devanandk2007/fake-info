import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  Download,
  Eye,
  FileSpreadsheet,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase';
import {
  EVENT_INFO,
  HACKATHON_DOMAINS,
  REGISTRATION_STATUSES,
  type AdminFilters,
  type AdminUserRecord,
  type DashboardStats,
  type FullRegistrationRecord,
  type RegistrationStatus,
} from '../shared/hackathon';

const INITIAL_FILTERS: AdminFilters = {
  search: '',
  participationType: 'All',
  domain: 'All',
  department: 'All',
  year: 'All',
  status: 'All',
};

function statusLabelClass(status: RegistrationStatus): string {
  switch (status) {
    case 'Approved':
      return 'text-emerald-700';
    case 'Rejected':
      return 'text-red-700';
    default:
      return 'text-amber-700';
  }
}

export function AdminDashboard() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authActionBusy, setAuthActionBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUserRecord | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const [records, setRecords] = useState<FullRegistrationRecord[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [filters, setFilters] = useState<AdminFilters>(INITIAL_FILTERS);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [exporting, setExporting] = useState<'csv' | 'excel' | null>(null);

  const [selectedRecord, setSelectedRecord] = useState<FullRegistrationRecord | null>(null);
  const [editStatus, setEditStatus] = useState<RegistrationStatus>('Pending');
  const [editNotes, setEditNotes] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<FullRegistrationRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminsList, setAdminsList] = useState<AdminUserRecord[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [adminModalError, setAdminModalError] = useState<string | null>(null);
  const [adminModalBusy, setAdminModalBusy] = useState(false);

  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const buildQueryString = (f: AdminFilters) => {
    const params = new URLSearchParams();
    if (f.search.trim()) params.set('search', f.search.trim());
    if (f.participationType !== 'All') params.set('participationType', f.participationType);
    if (f.domain !== 'All') params.set('domain', f.domain);
    if (f.department !== 'All') params.set('department', f.department);
    if (f.year !== 'All') params.set('year', f.year);
    if (f.status !== 'All') params.set('status', f.status);
    return params.toString();
  };

  const fetchDashboardData = useCallback(async (customFilters?: AdminFilters, silent = false) => {
    const activeFilters = customFilters ?? filtersRef.current;
    if (!silent) setDataLoading(true);
    setDataError(null);
    try {
      const qs = buildQueryString(activeFilters);
      const res = await authFetch(`/api/admin/registrations${qs ? `?${qs}` : ''}`);
      if (res.status === 403) {
        setUnauthorized(true);
        setAdminProfile(null);
        return;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || 'Failed to load registrations.');
      }
      const data = await res.json();
      setRecords(data.registrations ?? []);
      setStats(data.stats ?? null);
      setTotalCount(data.totalCount ?? 0);
      setLastUpdated(new Date());
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to refresh dashboard data.');
    } finally {
      if (!silent) setDataLoading(false);
    }
  }, []);

  // Watch Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthError(null);
      setUnauthorized(false);
      setAdminProfile(null);

      if (!user) {
        setRecords([]);
        setStats(null);
        setAuthLoading(false);
        return;
      }

      try {
        const res = await authFetch('/api/admin/me');
        if (res.status === 403) {
          setUnauthorized(true);
          setAuthLoading(false);
          return;
        }
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          setAuthError(body?.error || 'Could not verify administrator session.');
          setAuthLoading(false);
          return;
        }
        const data = await res.json();
        setAdminProfile(data.admin);
        setAuthLoading(false);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Authentication check failed.');
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Load registrations when admin verified or filters change
  useEffect(() => {
    if (!adminProfile) return;
    const timer = setTimeout(() => {
      void fetchDashboardData(filters, false);
    }, 150);
    return () => clearTimeout(timer);
  }, [adminProfile, filters, fetchDashboardData]);

  // Real-time auto-refresh every 15 seconds when enabled
  useEffect(() => {
    if (!adminProfile || !autoRefresh) return;
    const interval = setInterval(() => {
      void fetchDashboardData(filtersRef.current, true);
    }, 15000);
    return () => clearInterval(interval);
  }, [adminProfile, autoRefresh, fetchDashboardData]);

  const handleSignIn = async () => {
    setAuthError(null);
    setAuthActionBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Unable to complete Google sign-in. Please allow popups and try again.');
      }
    } finally {
      setAuthActionBusy(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setAdminProfile(null);
    setUnauthorized(false);
    setSelectedRecord(null);
    setDeleteTarget(null);
    setAdminModalOpen(false);
  };

  const openDetailDrawer = (rec: FullRegistrationRecord) => {
    setSelectedRecord(rec);
    setEditStatus(rec.status);
    setEditNotes(rec.adminNotes ?? '');
    setStatusFeedback(null);
  };

  const handleSaveDetailUpdate = async () => {
    if (!selectedRecord) return;
    setSavingUpdate(true);
    setStatusFeedback(null);
    try {
      const res = await authFetch(`/api/admin/registrations/${selectedRecord.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: editStatus,
          adminNotes: editNotes.trim() || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to update registration.');
      }
      setSelectedRecord(data.registration);
      setStatusFeedback('Changes saved.');
      await fetchDashboardData(filters, true);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to update registration.');
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleQuickStatusChange = async (id: number, newStatus: RegistrationStatus) => {
    try {
      const res = await authFetch(`/api/admin/registrations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || 'Failed to update status.');
      }
      await fetchDashboardData(filters, true);
      if (selectedRecord?.id === id) {
        const updated = await res.json();
        setSelectedRecord(updated.registration);
        setEditStatus(updated.registration.status);
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/admin/registrations/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || 'Failed to delete registration.');
      }
      if (selectedRecord?.id === deleteTarget.id) {
        setSelectedRecord(null);
      }
      setDeleteTarget(null);
      await fetchDashboardData(filters, true);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async (format: 'csv' | 'excel') => {
    setExporting(format);
    setDataError(null);
    try {
      const qs = buildQueryString(filters);
      const url = `/api/admin/export?format=${format}${qs ? `&${qs}` : ''}`;
      const res = await authFetch(url);
      if (!res.ok) {
        throw new Error('Failed to export registration list.');
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      const stamp = new Date().toISOString().slice(0, 10);
      a.download = `apexhack-2026-registrations-${stamp}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(null);
    }
  };

  const loadAdminsList = async () => {
    setAdminModalError(null);
    try {
      const res = await authFetch('/api/admin/users');
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Could not load administrators.');
      setAdminsList(data.admins ?? []);
    } catch (err) {
      setAdminModalError(err instanceof Error ? err.message : 'Could not load administrators.');
    }
  };

  const openAdminModal = () => {
    setAdminModalOpen(true);
    void loadAdminsList();
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    setAdminModalBusy(true);
    setAdminModalError(null);
    try {
      const res = await authFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ email: newAdminEmail.trim().toLowerCase(), role: 'admin' }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Failed to add administrator.');
      setNewAdminEmail('');
      await loadAdminsList();
    } catch (err) {
      setAdminModalError(err instanceof Error ? err.message : 'Failed to add administrator.');
    } finally {
      setAdminModalBusy(false);
    }
  };

  const handleRemoveAdmin = async (id: number) => {
    setAdminModalError(null);
    try {
      const res = await authFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'Failed to remove administrator.');
      await loadAdminsList();
    } catch (err) {
      setAdminModalError(err instanceof Error ? err.message : 'Failed to remove administrator.');
    }
  };

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.participationType !== 'All' ||
    filters.domain !== 'All' ||
    filters.department !== 'All' ||
    filters.year !== 'All' ||
    filters.status !== 'All';

  // Loading auth state
  if (authLoading) {
    return (
      <main className="flex flex-1 items-center justify-center bg-[#FAFAFA] py-24">
        <div className="flex items-center gap-2.5 text-sm text-neutral-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Verifying administrator session...
        </div>
      </main>
    );
  }

  // Unauthenticated Login Gate
  if (!authUser) {
    return (
      <main className="flex flex-1 items-center justify-center bg-[#FAFAFA] px-5 py-20">
        <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A0B0F] text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-5 text-2xl font-bold tracking-tight text-[#0A0B0F]">
            Administrator Sign In
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            Sign in with an authorized organizer Google account to review {EVENT_INFO.title}{' '}
            registrations, team rosters, statistics, and exports.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={authActionBusy}
            onClick={handleSignIn}
            className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-lg bg-[#0A0B0F] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1E2433] disabled:opacity-60 cursor-pointer"
          >
            {authActionBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Signing in...
              </>
            ) : (
              'Continue with Google'
            )}
          </button>

          <p className="mt-4 text-center text-xs text-neutral-500">
            Access is restricted to verified accounts listed in the organizer database.
          </p>
        </div>
      </main>
    );
  }

  // Signed in, but NOT authorized
  if (unauthorized || !adminProfile) {
    return (
      <main className="flex flex-1 items-center justify-center bg-[#FAFAFA] px-5 py-20">
        <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-5 text-2xl font-bold tracking-tight text-[#0A0B0F]">
            Access Restricted
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            You are signed in as{' '}
            <span className="font-medium text-[#0A0B0F]">{authUser.email}</span>, which is not
            authorized to access the {EVENT_INFO.title} administrator console.
          </p>
          {authError && (
            <p className="mt-3 text-xs text-red-600">{authError}</p>
          )}
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0A0B0F] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E2433] cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out & Switch Account
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 bg-[#FAFAFA]">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        {/* Top Toolbar */}
        <div className="flex flex-col gap-5 border-b border-neutral-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-500">
              Admin Dashboard · Signed in as {adminProfile.email}
            </p>
            <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#0A0B0F] sm:text-3xl">
              Registration Management
            </h1>
            {lastUpdated && (
              <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                Last synced {lastUpdated.toLocaleTimeString()}
                {autoRefresh ? ' · Auto-refresh every 15s' : ' · Auto-refresh paused'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setAutoRefresh((prev) => !prev)}
              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                autoRefresh
                  ? 'border-[#2563EB]/30 bg-[#2563EB]/5 text-[#1D4ED8]'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
              }`}
            >
              {autoRefresh ? 'Live Updates: On' : 'Live Updates: Off'}
            </button>

            <button
              type="button"
              onClick={() => void fetchDashboardData(filters, false)}
              disabled={dataLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={openAdminModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admins
            </button>

            <button
              type="button"
              onClick={() => void handleExport('csv')}
              disabled={exporting !== null}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
            </button>

            <button
              type="button"
              onClick={() => void handleExport('excel')}
              disabled={exporting !== null}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A0B0F] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E2433] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              {exporting === 'excel' ? 'Exporting...' : 'Export Excel'}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-600 hover:text-red-700 hover:border-red-200 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Error banner */}
        {dataError && (
          <div
            role="alert"
            className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{dataError}</span>
            </div>
            <button
              type="button"
              onClick={() => setDataError(null)}
              aria-label="Dismiss error"
              className="text-red-600 hover:text-red-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Total Registrations"
            value={stats?.totalRegistrations ?? 0}
            sub={
              stats
                ? `${stats.totalParticipantsIncludingMembers} total students (incl. team members)`
                : 'Loading...'
            }
          />
          <KpiCard
            label="Individual Participants"
            value={stats?.individualCount ?? 0}
            sub="Solo entries"
          />
          <KpiCard
            label="Registered Teams"
            value={stats?.teamCount ?? 0}
            sub="2–4 members per team"
          />
          <KpiCard
            label="Participating Colleges"
            value={stats?.totalColleges ?? 0}
            sub={
              stats
                ? `${stats.statusBreakdown.Approved} approved · ${stats.statusBreakdown.Pending} pending`
                : 'Distinct institutions'
            }
          />
        </div>

        {/* Domain-wise Statistics */}
        {stats && (
          <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#0A0B0F]">
                Domain-wise Statistics
              </h2>
              <span className="text-xs text-neutral-500 tabular-nums">
                Across {totalCount} total {totalCount === 1 ? 'submission' : 'submissions'}
              </span>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-3.5 md:grid-cols-2">
              {stats.domainBreakdown.map((item) => (
                <div key={item.domain}>
                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="truncate font-medium text-neutral-800">{item.domain}</span>
                    <span className="font-mono text-neutral-500 tabular-nums shrink-0">
                      {item.count} ({item.percentage}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#6D28D9] transition-all duration-300"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Filters & Table Section */}
        <section className="mt-6 rounded-xl border border-neutral-200 bg-white">
          <div className="border-b border-neutral-200 p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Search */}
              <div className="relative flex-1 lg:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search registrations"
                  placeholder="Search name, email, college, team, or Reg ID..."
                  value={filters.search}
                  onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                  className="w-full rounded-lg border border-neutral-200 bg-[#FAFAFA] py-2 pl-9 pr-3 text-sm text-[#0A0B0F] placeholder:text-neutral-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Segmented Participation Type Tabs */}
              <div className="inline-flex rounded-lg bg-neutral-100 p-1 self-start">
                {(['All', 'Individual', 'Team'] as const).map((typeOpt) => (
                  <button
                    key={typeOpt}
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, participationType: typeOpt }))}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      filters.participationType === typeOpt
                        ? 'bg-white text-[#0A0B0F] shadow-sm'
                        : 'text-neutral-600 hover:text-[#0A0B0F]'
                    }`}
                  >
                    {typeOpt === 'All' ? 'All Entries' : typeOpt}
                  </button>
                ))}
              </div>
            </div>

            {/* Dropdown Filters */}
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <select
                aria-label="Filter by domain"
                value={filters.domain}
                onChange={(e) => setFilters((f) => ({ ...f, domain: e.target.value }))}
                className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 focus:border-[#2563EB] focus:outline-none"
              >
                <option value="All">All Domains</option>
                {HACKATHON_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by department"
                value={filters.department}
                onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))}
                className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 focus:border-[#2563EB] focus:outline-none"
              >
                <option value="All">All Departments</option>
                {(stats?.departments ?? []).map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by year of study"
                value={filters.year}
                onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
                className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 focus:border-[#2563EB] focus:outline-none"
              >
                <option value="All">All Years</option>
                {(stats?.years ?? []).map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Filter by status"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((f) => ({
                      ...f,
                      status: e.target.value as AdminFilters['status'],
                    }))
                  }
                  className="flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-800 focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  {REGISTRATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                    className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-[#FAFAFA] text-xs font-medium text-neutral-500">
                  <th className="px-5 py-3">Reg ID</th>
                  <th className="px-4 py-3">Participant / Team</th>
                  <th className="px-4 py-3">College & Department</th>
                  <th className="px-4 py-3">Domain</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {dataLoading && records.length === 0 ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={7} className="px-5 py-4">
                        <div className="h-5 w-full animate-pulse rounded bg-neutral-100" />
                      </td>
                    </tr>
                  ))
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-14 text-center">
                      <p className="font-display text-base font-semibold text-[#0A0B0F]">
                        {totalCount === 0
                          ? 'No registrations yet'
                          : 'No registrations match the current filters'}
                      </p>
                      <p className="mt-1 text-sm text-neutral-500">
                        {totalCount === 0
                          ? 'New participant and team submissions will appear here in real time.'
                          : 'Try adjusting your search query or clearing active filters.'}
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={() => setFilters(INITIAL_FILTERS)}
                          className="mt-4 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-50 cursor-pointer"
                        >
                          Reset Filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  records.map((rec) => (
                    <tr
                      key={rec.id}
                      className="transition-colors hover:bg-neutral-50/70"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-medium text-[#0A0B0F] tabular-nums whitespace-nowrap">
                        {rec.registrationId}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#0A0B0F]">
                          {rec.participant.fullName}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {rec.team ? `${rec.team.teamName} · ` : ''}
                          {rec.participant.email}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="max-w-[220px] truncate text-neutral-800">
                          {rec.participant.collegeName}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {rec.participant.department} · {rec.participant.currentYear}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 max-w-[180px] truncate text-xs text-neutral-700">
                        {rec.domain}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-neutral-700 whitespace-nowrap">
                        {rec.participationType}
                        {rec.team ? ` (${rec.team.memberCount})` : ''}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Change status for ${rec.registrationId}`}
                          value={rec.status}
                          onChange={(e) =>
                            void handleQuickStatusChange(
                              rec.id,
                              e.target.value as RegistrationStatus
                            )
                          }
                          className={`rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium focus:border-[#2563EB] focus:outline-none ${statusLabelClass(
                            rec.status
                          )}`}
                        >
                          {REGISTRATION_STATUSES.map((st) => (
                            <option key={st} value={st} className="text-neutral-900">
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetailDrawer(rec)}
                            aria-label={`View details for ${rec.participant.fullName}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-[#0A0B0F] cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rec)}
                            aria-label={`Delete registration ${rec.registrationId}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-neutral-200 text-neutral-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Registration Detail Drawer */}
      {selectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Participant registration details"
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="flex h-full w-full max-w-xl flex-col bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 px-6 py-5">
              <div>
                <p className="font-mono text-xs font-medium text-[#2563EB] tabular-nums">
                  {selectedRecord.registrationId}
                </p>
                <h2 className="font-display mt-1 text-xl font-bold text-[#0A0B0F]">
                  {selectedRecord.participant.fullName}
                </h2>
                <p className="text-xs text-neutral-500 tabular-nums">
                  {selectedRecord.participationType} · Submitted{' '}
                  {new Date(selectedRecord.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close detail drawer"
                onClick={() => setSelectedRecord(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6 text-sm">
              <DetailSection title="Personal Information">
                <DetailRow label="Email" value={selectedRecord.participant.email} />
                <DetailRow label="Mobile" value={selectedRecord.participant.mobileNumber} mono />
                <DetailRow
                  label="WhatsApp"
                  value={selectedRecord.participant.whatsappNumber || '—'}
                  mono
                />
                <DetailRow
                  label="Date of Birth"
                  value={selectedRecord.participant.dateOfBirth}
                  mono
                />
                <DetailRow label="Gender" value={selectedRecord.participant.gender || '—'} />
              </DetailSection>

              <DetailSection title="Educational Information">
                <DetailRow label="College" value={selectedRecord.participant.collegeName} />
                <DetailRow label="Department" value={selectedRecord.participant.department} />
                <DetailRow label="Year" value={selectedRecord.participant.currentYear} />
                <DetailRow label="Degree" value={selectedRecord.participant.degreeCourse} />
                <DetailRow label="Location" value={selectedRecord.participant.collegeLocation} />
                <DetailRow
                  label="Student ID"
                  value={selectedRecord.participant.studentIdRoll || '—'}
                  mono
                />
              </DetailSection>

              <DetailSection title="Hackathon Details">
                <DetailRow
                  label="Domain"
                  value={
                    selectedRecord.otherDomain
                      ? `${selectedRecord.domain} (${selectedRecord.otherDomain})`
                      : selectedRecord.domain
                  }
                />
                <DetailRow
                  label="Experience"
                  value={selectedRecord.previousExperience ? 'Yes' : 'No'}
                />
                <DetailRow label="Skills" value={selectedRecord.technicalSkills} />
                <div className="pt-2">
                  <p className="text-xs font-medium text-neutral-500">Project Idea</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-neutral-800">
                    {selectedRecord.projectIdea}
                  </p>
                </div>
              </DetailSection>

              {selectedRecord.team && (
                <DetailSection title={`Team: ${selectedRecord.team.teamName}`}>
                  <DetailRow label="Team Leader" value={selectedRecord.team.leaderName} />
                  <DetailRow
                    label="Member Count"
                    value={String(selectedRecord.team.memberCount)}
                    mono
                  />
                  <div className="mt-3 divide-y divide-neutral-100 rounded-lg border border-neutral-200">
                    {selectedRecord.team.members.map((m) => (
                      <div key={m.id} className="px-3.5 py-2.5">
                        <p className="font-medium text-[#0A0B0F]">
                          {m.memberNumber}. {m.fullName}
                          {m.isLeader && (
                            <span className="ml-2 text-xs font-normal text-[#6D28D9]">Leader</span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {m.email} · {m.department} · {m.collegeName}
                        </p>
                      </div>
                    ))}
                  </div>
                </DetailSection>
              )}

              <DetailSection title="Review & Status Update">
                <div>
                  <label htmlFor="drawer-status" className="block text-xs font-medium text-neutral-600">
                    Registration Status
                  </label>
                  <select
                    id="drawer-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as RegistrationStatus)}
                    className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-[#0A0B0F] focus:border-[#2563EB] focus:outline-none"
                  >
                    {REGISTRATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mt-3">
                  <label htmlFor="drawer-notes" className="block text-xs font-medium text-neutral-600">
                    Organizer Notes
                  </label>
                  <textarea
                    id="drawer-notes"
                    rows={3}
                    placeholder="Optional internal review note..."
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-[#0A0B0F] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                {statusFeedback && (
                  <p className="mt-2 text-xs font-medium text-emerald-700">{statusFeedback}</p>
                )}
              </DetailSection>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-neutral-200 bg-[#FAFAFA] px-6 py-4">
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedRecord)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete Entry
              </button>
              <button
                type="button"
                disabled={savingUpdate}
                onClick={() => void handleSaveDetailUpdate()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0A0B0F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E2433] disabled:opacity-60 cursor-pointer"
              >
                {savingUpdate && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm registration deletion"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-5"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold text-[#0A0B0F]">
              Delete registration?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              This will permanently remove{' '}
              <span className="font-medium text-[#0A0B0F]">
                {deleteTarget.participant.fullName}
              </span>{' '}
              (<span className="font-mono text-xs">{deleteTarget.registrationId}</span>)
              {deleteTarget.team ? ` and all ${deleteTarget.team.memberCount} linked team member records` : ''}{' '}
              from the database. This action cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Admins Modal */}
      {adminModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Manage authorized administrators"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5"
          onClick={() => setAdminModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0A0B0F]">
                  Authorized Administrators
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Google accounts listed here can access this dashboard and manage registrations.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close administrators dialog"
                onClick={() => setAdminModalOpen(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddAdmin} className="mt-5 flex gap-2">
              <input
                type="email"
                required
                placeholder="organizer@university.edu"
                aria-label="New administrator email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
              <button
                type="submit"
                disabled={adminModalBusy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A0B0F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E2433] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Admin
              </button>
            </form>

            {adminModalError && (
              <p className="mt-3 text-xs text-red-600">{adminModalError}</p>
            )}

            <div className="mt-4 max-h-60 divide-y divide-neutral-100 overflow-y-auto rounded-lg border border-neutral-200">
              {adminsList.map((adm) => {
                const isSelf = adm.email.toLowerCase() === adminProfile.email.toLowerCase();
                return (
                  <div
                    key={adm.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#0A0B0F]">{adm.email}</p>
                      <p className="text-xs text-neutral-500">
                        {adm.role === 'super_admin' ? 'Lead Organizer' : 'Organizer'}
                        {isSelf ? ' · You' : ''}
                      </p>
                    </div>
                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => void handleRemoveAdmin(adm.id)}
                        aria-label={`Remove ${adm.email}`}
                        className="rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function KpiCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: number;
  sub: string;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5">
      <p className="text-xs font-medium text-neutral-500">{label}</p>
      <p className="font-mono mt-2 text-3xl font-semibold tracking-tight text-[#0A0B0F] tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-neutral-500">{sub}</p>
    </div>
  );
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-neutral-100 pt-5 first:border-t-0 first:pt-0">
      <h3 className="font-display text-sm font-semibold text-[#0A0B0F]">{title}</h3>
      <div className="mt-3 space-y-2">{children}</div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-2">
      <span className="text-xs text-neutral-500">{label}</span>
      <span className={`text-neutral-800 break-words ${mono ? 'font-mono text-xs tabular-nums' : ''}`}>
        {value}
      </span>
    </div>
  );
}
