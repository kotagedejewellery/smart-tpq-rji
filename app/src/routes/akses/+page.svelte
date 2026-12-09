<script lang="ts">
  import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
  import { navigating } from '$app/state';
  import { onMount, tick } from 'svelte';
  import { uiRequest, RequestError } from '#lib/ui-request.ts';
  import DownloadLink from '#lib/DownloadLink.svelte';
  import ReportClassWorkspace from '#lib/ReportClassWorkspace.svelte';
  import ReportHistory from '#lib/ReportHistory.svelte';
  import { formatScore } from '#lib/report-presentation.ts';
  import ConfirmationDialog from '#lib/ConfirmationDialog.svelte';
  let confirmation: ConfirmationDialog;
  const confirmAction = (message: string, title = 'Konfirmasi tindakan', confirm = 'Lanjutkan', danger = false) => confirmation.ask({title,message,confirm,danger});
  const confirmDiscard = (message: string) => confirmation.ask({title:'Perubahan belum disimpan',message,confirm:'Tinggalkan perubahan',danger:true,cancel:'Tetap mengedit'});
  let allowedNavigation = '', discardAfterNavigation = '', navigationPrompt = false;
  let matrixWorkspace = $state<ReportClassWorkspace>();
  let logoutPending = false;
  import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
  import Users from '@lucide/svelte/icons/users';
  import School from '@lucide/svelte/icons/school';
  import rjiMark from '#lib/assets/rji-mark.svg';
  import BookOpenCheck from '@lucide/svelte/icons/book-open-check';
  import ClipboardList from '@lucide/svelte/icons/clipboard-list';
  import FileText from '@lucide/svelte/icons/file-text';
  import UserCheck from '@lucide/svelte/icons/user-check';
  import Settings from '@lucide/svelte/icons/settings';
  import History from '@lucide/svelte/icons/history';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import Menu from '@lucide/svelte/icons/menu';
  import X from '@lucide/svelte/icons/x';
  import { matchesReportPeriod, summarizeAttendance, parseStudentCsv } from '#lib/operations.ts';
  import { monthlyProgress } from '#lib/monthly-progress.ts';
  let { data } = $props();
  type Account = { id: string; name: string; email: string; role: string; enabled: boolean };
  type Class = { id: string; name: string };
  type Student = { id: string; nis: string; nisTemporary: boolean; name: string; className: string | null; active: boolean };
  type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string };
  type Link = { userId: string; userName: string; role: 'guru' | 'wali'; targetId: string; targetName: string };
  type LessonEntry = { studentId: string; name: string; nis: string; attendance: string | null; jilid: string | null; page: number | null; fluency: string | null; note: string | null };
  type Lesson = { id: string; classId: string; date: string; number: number; state: 'draft' | 'submitted'; version: number; source?: 'app' | 'history'; entries: LessonEntry[] };
  type LessonSummary = Omit<Lesson, 'entries'>;
  type Progress = { id: string; date: string; number: number; className: string; attendance: string | null; jilid: string | null; page: number | null; fluency: string | null; note: string | null };
  type ClassReport = { classId: string; date: string; period: string; offset: number; limit: number; summary: { sessions: number; students: number; records: number; hadir: number; izin: number; sakit: number; alpa: number; lancar: number; attendancePercent: number | null; fluencyPercent: number | null }; items: { date: string; number: number; studentId: string; name: string; nis: string; attendance: string; jilid: string | null; page: number | null; fluency: string | null; note: string | null }[] };
  type TeacherRecord = { date: string; version: number; h: boolean | null; session1: boolean | null; session2: boolean | null; session3: boolean | null; ev: boolean | null; tb: boolean | null; arrival: string | null; departure: string | null; note: string | null };
  type TeacherReport = { teacherId: string; date: string; current: TeacherRecord | null; monthCount: number; summary: { h: number; session1: number; session2: number; session3: number; ev: number; tb: number; activities: number }; weeklyMinutes: number | null; estimatedFourWeeksMinutes: number | null; schedules: { id: string; sourceLabel: string; createdAt: string; entries: { weekday: string; arrival: string | null; departure: string | null }[] }[] };
  type ReportItem = { id: string; version: number; schoolYear: string; semester: number; revision: number; state: 'draft' | 'returned' | 'submitted' | 'approved'; grade: string | null; averageTenths: number | null };
  type ReportCard = ReportItem & { studentId: string; studentName: string; studentNis: string; className: string; periodStart: string; periodEnd: string; components: { id: string; group: string; label: string }[]; scores: Record<string, number>; jilid: string; memorization: string; advice: string; returnReason: string | null; attendance: { hadir: number; izin: number; sakit: number; alpa: number; total: number; percent: number | null } | null; approvedByName: string | null; approvedAt: string | null };
  type AuditPage = { offset: number; limit: number; hasMore: boolean; items: { id: string; actorName: string; created_at: string; category: string; action: string; target: string; correctionReason: string | null }[] };
  type AuditDetail = { actorName: string; className: string; date: string; number: number; reason: string; createdAt: string; changes: { name: string; nis: string; fields: { field: string; before: string | number | null; after: string | number | null }[] }[] };
  type Dashboard = { sessions: number; records: number; hadir: number; izin: number; sakit: number; alpa: number; lancar: number; attendancePercent: number | null; fluencyPercent: number | null; month: string; classId: string; offset: number; hasMore: boolean; trend: { week: number; records: number; attendancePercent: number | null; fluencyPercent: number | null }[]; classes: { id: string; name: string; records: number; hadir: number; lancar: number; attendancePercent: number | null; fluencyPercent: number | null }[] };
  let accounts = $state<Account[]>([]), classes = $state<Class[]>([]), students = $state<Student[]>([]), links = $state<Link[]>([]), periods = $state<Period[]>([]);
  let studentSearch = $state(''), studentClass = $state(''), studentStatus = $state('');
  const studentClassNames = $derived([...new Set(students.flatMap(student => student.className ? [student.className] : []))].sort((a, b) => a.localeCompare(b, 'id')));
  const filteredStudents = $derived(students.filter(student =>
    `${student.name} ${student.nis}`.toLocaleLowerCase('id').includes(studentSearch.trim().toLocaleLowerCase('id')) &&
    (!studentClass || student.className === studentClass) &&
    (!studentStatus || String(student.active) === studentStatus)
  ));
  function resetStudentFilters() { studentSearch = ''; studentClass = ''; studentStatus = ''; }
  let initialError = $state('');
  let feedbackTarget = $state('');
  async function focusActionFeedback() {
    await tick();
    const target = document.getElementById(`feedback-${feedbackTarget}`);
    if (target?.getClientRects().length) { target.focus(); target.scrollIntoView({ block: 'nearest' }); }
  }
  let loading = $state(true), busy = $state(false), message = $state(''), failed = $state(false), failedStatus = $state(0);
  let dashboard = $state<Dashboard | null>(null), dashboardMonth = $state(''), dashboardClass = $state(''), dashboardBusy = $state(false), dashboardError = $state('');
  let linkRole = $state<'guru' | 'wali'>('guru');
  let editStudentId = $state(''), editStudentName = $state(''), editStudentActive = $state('true');
  let importError = $state(false), historyError = $state(false), teacherHistoryError = $state(false);
  let importDirty = $state(false), historyDirty = $state(false), teacherHistoryDirty = $state(false);
  let activeEditStudent = $state(''), activeEditPeriod = '';
  let importCsv = $state(''), importDate = $state(''), importConfirmed = $state(false), importMessage = $state('');
  type HistoryPreview = { className: string; sheet: string; entries: { date: string; name: string; nis: string; attendance: string }[]; issues: string[] };
  let historyFile = $state(''), historyClass = $state(''), historySheet = $state(''), historyPreview = $state<HistoryPreview | null>(null), historyBusy = $state(false), historyMessage = $state('');
  async function selectHistory(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0]; historyDirty = false; historyFile = ''; historyPreview = null; historyMessage = ''; historyError = false;
    if (!file) return;
    if (file.size > 2_000_000) { historyError = true; historyMessage = 'Berkas melebihi 2 MB.'; return; }
    try { const reader = new FileReader(); historyFile = await new Promise<string>((resolve, reject) => { reader.onload = () => resolve(String(reader.result).split(',')[1] ?? ''); reader.onerror = () => reject(); reader.readAsDataURL(file); }); historyDirty = true; }
    catch (err) { historyError = true; historyMessage = errorText(err, 'Berkas tidak dapat dibaca.'); }
  }
  function changeHistoryContext() { historyPreview = null; historyDirty = !!historyFile; historyMessage = ''; historyError = false; }
  async function runHistory(confirmed: boolean) {
    if (!historyFile || !historyClass || !historySheet || historyBusy || (confirmed && (!historyPreview || historyPreview.issues.length))) return;
    if (!confirmed) historyDirty = true;
    historyBusy = true; historyMessage = ''; historyError = false;
    try {
      const response = await request('/api/history/students', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file: historyFile, classId: historyClass, sheet: historySheet, year: 2026, confirmed }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Impor tidak dapat diproses.');
      if (confirmed) { historyDirty = false; historyPreview = null; historyMessage = `${result.imported} catatan dari ${result.sessions} pertemuan berhasil diimpor.`; }
      else historyPreview = result;
    } catch (err) { historyError = true; historyMessage = err instanceof Error ? err.message : 'Impor tidak dapat diproses.'; }
    finally { historyBusy = false; }
  }

  let importPreview = $derived(parseStudentCsv(importCsv));
  let importIssues = $derived([...importPreview.errors, ...importPreview.valid.flatMap(row => [
    ...(students.some(student => student.nis.toLowerCase() === row.id.toLowerCase()) ? [`NIS ${row.id} sudah ada.`] : []),
    ...(classes.filter(cls => cls.name === row.className).length !== 1 ? [`Kelas ${row.className} tidak cocok dengan data kelas.`] : []),
    ...(row.id.length > 50 || row.name.length > 150 ? [`NIS atau nama ${row.id} terlalu panjang.`] : [])
  ])]);
  let editPeriodId = $state(''), editPeriodYear = $state(''), editPeriodSemester = $state('1'), editPeriodStart = $state(''), editPeriodEnd = $state('');
  let lessonClass = $state(''), activeLessonClass = '', lessonDate = $state(''), lessonNumber = $state(1);
  let lessons = $state<LessonSummary[]>([]), lesson = $state<Lesson | null>(null);
  let lessonBusy = $state(false), lessonDirty = $state(false), lessonMessage = $state(''), lessonFailed = $state(false);
  let lessonCorrecting = $state(false), lessonReason = $state('');
  let progress = $state<Progress[]>([]), progressName = $state(''), progressStudentId = $state(''), progressLoading = $state(false), progressError = $state('');
  let progressPeriod = $state('Semua'), progressDate = $state('');
  let reportClass = $state(''), reportPeriod = $state('Bulanan'), reportDate = $state('');
  let classReport = $state<ClassReport | null>(null), reportBusy = $state(false), reportError = $state('');
  let attendanceTeacher = $state(''), attendanceDate = $state('');
  let teacherReport = $state<TeacherReport | null>(null), teacherBusy = $state(false), teacherDirty = $state(false), teacherMessage = $state(''), teacherError = $state(false);
  type TeacherHistoryEntry = { date?: string; weekday?: string; h?: boolean | null; session1?: boolean | null; session2?: boolean | null; session3?: boolean | null; ev?: boolean | null; tb?: boolean | null; note?: string | null; arrival?: string | null; departure?: string | null };
  type TeacherHistoryPreview = { kind: 'attendance' | 'schedule'; sourceName: string; teacherName: string; entries: TeacherHistoryEntry[]; issues: string[] };
  let teacherHistoryFile = $state(''), teacherHistoryTeacher = $state(''), teacherHistoryKind = $state<'attendance' | 'schedule'>('attendance'), teacherHistorySheet = $state('NOV.26'), teacherHistoryRow = $state(5), teacherHistoryColumn = $state(2), teacherHistoryPreview = $state<TeacherHistoryPreview | null>(null), teacherHistoryConfirmed = $state(false), teacherHistoryBusy = $state(false), teacherHistoryMessage = $state('');
  function resetTeacherHistoryPreview() { teacherHistoryPreview = null; teacherHistoryConfirmed = false; }
  function changeTeacherHistoryContext() { resetTeacherHistoryPreview(); teacherHistoryDirty = !!teacherHistoryFile; teacherHistoryMessage = ''; teacherHistoryError = false; }
  async function selectTeacherHistory(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0]; teacherHistoryDirty = false; teacherHistoryFile = ''; resetTeacherHistoryPreview(); teacherHistoryMessage = ''; teacherHistoryError = false;
    if (!file) return;
    if (file.size > 2_000_000) { teacherHistoryError = true; teacherHistoryMessage = 'Berkas melebihi 2 MB.'; return; }
    try { const reader = new FileReader(); teacherHistoryFile = await new Promise<string>((resolve, reject) => { reader.onload = () => resolve(String(reader.result).split(',')[1] ?? ''); reader.onerror = () => reject(); reader.readAsDataURL(file); }); teacherHistoryDirty = true; }
    catch (err) { teacherHistoryError = true; teacherHistoryMessage = errorText(err, 'Berkas tidak dapat dibaca.'); }
  }
  async function runTeacherHistory(confirmed: boolean) {
    if (!teacherHistoryFile || !teacherHistoryTeacher || teacherHistoryBusy || (confirmed && (!teacherHistoryPreview || teacherHistoryPreview.issues.length || !teacherHistoryConfirmed))) return;
    if (!confirmed) teacherHistoryDirty = true;
    teacherHistoryBusy = true; teacherHistoryMessage = ''; teacherHistoryError = false;
    try {
      const response = await request('/api/history/teachers', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file: teacherHistoryFile, teacherId: teacherHistoryTeacher, kind: teacherHistoryKind, sheet: teacherHistorySheet, row: teacherHistoryRow, column: teacherHistoryColumn, confirmed }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Impor tidak dapat diproses.');
      if (confirmed) { teacherHistoryDirty = false; resetTeacherHistoryPreview(); teacherHistoryMessage = `${result.imported} catatan berhasil diimpor.`; }
      else { teacherHistoryPreview = result; teacherHistoryConfirmed = false; }
    } catch (err) { teacherHistoryError = true; teacherHistoryMessage = err instanceof Error ? err.message : 'Impor tidak dapat diproses.'; }
    finally { teacherHistoryBusy = false; }
  }
  function flagLabel(value: boolean | null | undefined) { return value === true ? 'Ya' : value === false ? 'Tidak' : '-'; }

  let teacherForm = $state<{ h: boolean | null; session1: boolean | null; session2: boolean | null; session3: boolean | null; ev: boolean | null; tb: boolean | null; arrival: string; departure: string; note: string }>({ h: false, session1: false, session2: false, session3: false, ev: false, tb: false, arrival: '', departure: '', note: '' });
  let cardStudent = $state(''), activeCardStudent = '', cardPeriod = $state('');
  let matrixRevision = $state(0);
  let matrixDirty = $state(false), matrixBusy = $state(false);
  let cards = $state<ReportItem[]>([]), card = $state<ReportCard | null>(null), cardScores = $state<Record<string, string | number | undefined>>({});
  let cardJilid = $state(''), cardMemorization = $state(''), cardAdvice = $state(''), cardReason = $state('');
  let cardBusy = $state(false), cardDirty = $state(false), cardMessage = $state(''), cardError = $state(false);
  let audit = $state<AuditPage | null>(null), auditBusy = $state(false), auditError = $state('');
  let auditDetail = $state<AuditDetail | null>(null), auditDetailBusy = $state(false), auditDetailError = $state('');
  let visibleProgress = $derived(progressPeriod === 'Semua' ? progress : progress.filter(item => matchesReportPeriod(item.date, progressDate, progressPeriod)));
  let progressSummary = $derived(summarizeAttendance(visibleProgress.map(item => ({ id: '', name: '', className: '', jilid: '', page: '', attendance: item.attendance ?? '', fluency: item.fluency ?? '' }))));
  let monthlySummary = $derived(monthlyProgress(visibleProgress, progressDate.slice(0, 4)));
  let availableAccounts = $derived(accounts.filter(account => account.role === linkRole && account.enabled));
  let targets = $derived(linkRole === 'guru' ? classes : students);

  let sessionExpired = $state(false);
  let reloadNeeded = $state<Record<string, boolean>>({});
  let retryBusy = $state(false);
  let sessionFailure = 0;
  async function request(url: string, init: RequestInit = {}) {
    const generation = sessionFailure;
    try { const response = await uiRequest(url, init); if (generation === sessionFailure) sessionExpired = false; return response; }
    catch (error) { if (error instanceof RequestError && error.status === 401) { sessionFailure++; sessionExpired = true; } throw error; }
  }
  async function retryList(kind: string) {
    if (retryBusy) return;
    retryBusy = true;
    const wasSaved = reloadNeeded[kind];
    try {
      if (kind === 'lesson') await updateLessonList();
      else if (kind === 'card') await updateCardList();
      else if (kind === 'teacher' && teacherReport) {
        const original = teacherReport;
        const latest = await readJson(`/api/teacher-attendance?${new URLSearchParams({teacherId:original.teacherId,date:original.date})}`);
        // A recap refresh must not advance the version belonging to the editor's draft.
        if (teacherReport === original) teacherReport = {...latest, current:original.current};
      }
      else await refresh();
      reloadNeeded[kind] = false;
      if (wasSaved) {
        const refreshed = 'Daftar berhasil diperbarui. Isian yang sedang diedit tetap dipertahankan.';
        if (kind === 'lesson') lessonMessage = refreshed;
        else if (kind === 'card') cardMessage = refreshed;
        else if (kind === 'teacher') teacherMessage = 'Rekap berhasil diperbarui. Isian yang sedang diedit tetap dipertahankan.';
        else if (feedbackTarget === 'student-csv') importMessage = refreshed;
        else message = refreshed;
      }
    } catch { /* Keep the saved-result warning and read-only retry available. */ }
    finally { retryBusy = false; }
  }
  const errorText = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;
  async function readJson(url: string) {
    const response = await request(url);

    return response.json();
  }
  async function selectImport(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    importDirty = false; importCsv = ''; importConfirmed = false; importMessage = ''; importError = false;
    if (!file) return;
    if (file.size > 200_000) { importError = true; importMessage = 'Berkas terlalu besar; batas 200 KB.'; return; }
    try { importCsv = await file.text(); importDirty = true; } catch (err) { importError = true; importMessage = errorText(err, 'Berkas tidak dapat dibaca.'); }
  }
  async function submitImport(event: SubmitEvent) {
    event.preventDefault();
    if (busy || !importCsv || !importPreview.valid.length || importPreview.valid.length > 500 || importIssues.length || !importConfirmed) return;
    const form = event.currentTarget as HTMLFormElement;
    feedbackTarget = 'student-csv';
    busy = true; importMessage = ''; importError = false;
    try {
      const response = await request('/api/students/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ csv: importCsv, startsOn: importDate, confirmed: importConfirmed }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Impor gagal.');
      importDirty = false; importCsv = ''; importConfirmed = false;
      const fileInput = form.querySelector<HTMLInputElement>('input[type="file"]');
      if (fileInput) fileInput.value = '';
      try { await refresh(); importMessage = `${result.imported} santri berhasil diimpor.`; }
      catch { reloadNeeded.master = true; importMessage = `${result.imported} santri berhasil diimpor. Daftar belum diperbarui; gunakan Muat ulang daftar.`; }
    } catch (err) { importError = true; importMessage = err instanceof Error ? err.message : 'Impor gagal.'; }
    finally { busy = false; }
  }
  async function loadDashboard(event?: SubmitEvent) {
    event?.preventDefault();
    await loadDashboardPage(0, dashboardMonth, dashboardClass);
  }
  let failedDashboardRequest: { offset: number; month: string; classId: string } | null = null;
  function retryDashboard() {
    if (failedDashboardRequest) {
      const { offset, month, classId } = failedDashboardRequest;
      void loadDashboardPage(offset, month, classId);
    }
  }
  async function loadDashboardPage(offset: number, month: string, classId: string) {
    if (!month || dashboardBusy) return;
    dashboardBusy = true; dashboardError = '';
    try {
      const query = new URLSearchParams({ date: `${month}-01`, classId, offset: String(offset) });
      dashboard = { ...(await readJson(`/api/dashboard?${query}`)), month, classId };
      failedDashboardRequest = null;
    } catch { failedDashboardRequest = { offset, month, classId }; dashboardError = 'Ringkasan tidak dapat dimuat. Coba kembali.'; }
    finally { dashboardBusy = false; }
  }
  async function refresh() {
    const [classData, studentData, accountData, linkData, periodData] = await Promise.all([
      readJson('/api/classes'), readJson('/api/students'),
      data.role === 'admin' ? readJson('/api/accounts') : Promise.resolve([]),
      data.role === 'admin' ? readJson('/api/access-links') : Promise.resolve([]), readJson('/api/periods')
    ]);
    reloadNeeded.master = false;
    classes = classData; students = studentData; accounts = accountData; links = linkData; periods = periodData;
  }
  async function loadInitialData() {
    loading = true; initialError = '';
    try { await refresh(); await loadDashboard(); }
    catch (err) { initialError = errorText(err, 'Data belum dapat dimuat. Periksa koneksi Anda lalu coba lagi.'); }
    finally { loading = false; }
  }
  const monthLabel = (month: string) => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(`${month}-01T12:00:00`));
  const filtersChanged = $derived(!!dashboard && (dashboardMonth !== dashboard.month || dashboardClass !== dashboard.classId));
  let activeView = $state('ringkasan');
  let menuOpen = $state(false);
  async function openMenu() {
    menuOpen = true;
    await tick();
    document.querySelector<HTMLButtonElement>('.close-nav')?.focus();
  }
  function closeMenu(restoreFocus = true) {
    const wasOpen = menuOpen;
    menuOpen = false;
    if (wasOpen && restoreFocus) void tick().then(() => document.querySelector<HTMLButtonElement>('.mobile-menu')?.focus());
  }
  function handleNavigationKey(event: KeyboardEvent) {
    if (!menuOpen || document.querySelector('.confirmation-dialog[open]')) return;
    if (event.key === 'Escape') { event.preventDefault(); closeMenu(); }
    if (event.key !== 'Tab') return;
    const controls = [...document.querySelectorAll<HTMLElement>('#access-navigation button, #access-navigation a')].filter(el => el.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  const aliases: Record<string, string> = { 'data-santri': 'kelola-santri', 'akun-akses': 'akun', 'rapor-semester': 'rapor', 'santri-terakses': 'santri', 'laporan-kelas': 'laporan', 'presensi-guru': 'presensi' };
  const navigation = [
    { id: 'ringkasan', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'guru', 'wali'] },
    { id: 'santri', label: 'Daftar santri', icon: Users, roles: ['admin', 'guru', 'wali'], hash: 'santri-terakses' },
    { id: 'kelas', label: 'Kelas', icon: School, roles: ['admin', 'guru'] },
    { id: 'pembelajaran', label: 'Pembelajaran', icon: BookOpenCheck, roles: ['admin', 'guru'] },
    { id: 'laporan', label: 'Laporan Kelas', icon: ClipboardList, roles: ['admin', 'guru'], hash: 'laporan-kelas' },
    { id: 'rapor', label: 'Rapor Santri', icon: FileText, roles: ['admin', 'guru', 'wali'], hash: 'rapor-semester' },
    { id: 'presensi', label: 'Presensi Guru', icon: UserCheck, roles: ['admin', 'guru'], hash: 'presensi-guru' },
    { id: 'kelola-santri', label: 'Kelola data santri', icon: Users, roles: ['admin'], hash: 'data-santri' },
    { id: 'periode', label: 'Periode Semester', icon: CalendarDays, roles: ['admin'] },
    { id: 'akun', label: 'Akun dan Akses', icon: Settings, roles: ['admin'], hash: 'akun-akses' },
    { id: 'audit', label: 'Riwayat Audit', icon: History, roles: ['admin'] },
    { id: 'kata-sandi', label: 'Kata Sandi', icon: Settings, roles: ['admin', 'guru', 'wali'] }
  ];
  const availableNavigation = $derived(navigation.filter(item => data.role && item.roles.includes(data.role)));
  const navigationGroups = [
    { label: 'Ringkasan', ids: ['ringkasan'] },
    { label: 'Akademik', ids: ['santri', 'kelas', 'pembelajaran', 'laporan', 'rapor', 'presensi'] },
    { label: 'Pengelolaan', ids: ['kelola-santri', 'periode', 'akun'] },
    { label: 'Sistem', ids: ['audit', 'kata-sandi'] }
  ];
  const currentTitle = $derived(availableNavigation.find(item => item.id === activeView)?.label ?? 'Dashboard');
  const cardStateLabel = (state: string) => ({ draft: 'Draf', returned: 'Dikembalikan', submitted: 'Diajukan', approved: 'Disahkan' }[state] ?? state);
  const viewDescriptions: Record<string, string> = $derived({
    santri: 'Lihat santri dalam cakupan akses Anda dan buka riwayat pembelajarannya.',
    kelas: 'Tinjau kelas yang dapat Anda akses untuk kegiatan pembelajaran.',
    pembelajaran: 'Pilih kelas dan pertemuan, catat pembelajaran, lalu kirim hasil yang sudah diperiksa.',
    laporan: 'Tinjau pertemuan terkirim berdasarkan kelas dan periode, lalu unduh atau cetak laporan.',
    rapor: 'Pilih santri dan semester untuk melihat rapor sesuai kewenangan Anda.',
    presensi: data.role === 'admin' ? 'Pilih guru dan tanggal untuk mencatat presensi serta meninjau jam amal.' : 'Pilih tanggal untuk melihat presensi dan jam amal Anda. Pencatatan dilakukan oleh pengelola TPQ.',
    'kelola-santri': 'Tambahkan santri, perbarui identitas, pindahkan kelas, atau impor data yang sudah diperiksa.',
    periode: 'Tetapkan rentang semester dan perbarui periode yang belum digunakan oleh rapor.',
    akun: 'Kelola akun guru dan wali, penugasan kelas, serta hubungan akses santri.',
    audit: 'Telusuri perubahan data, pelaku, dan alasan koreksi yang tercatat.',
    'kata-sandi': 'Perbarui kata sandi akun Anda. Sesi lain akan berakhir setelah perubahan berhasil.'
  });
  async function navigateView(event: MouseEvent, action?: () => void) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const target = (event.currentTarget as HTMLAnchorElement).href;
    if (target === window.location.href) return;
    if (hasUnsavedChanges()) {
      if (!await confirmDiscard('Ada isian yang belum disimpan. Tetap mengedit atau buka halaman tujuan?')) return;
      discardAfterNavigation = target;
    }
    allowedNavigation = target;
    // The router guard also protects Back/Forward and ordinary internal links.
    try {
      await goto(target);
      if (window.location.href === target) action?.();
    } catch { discardAfterNavigation = ''; allowedNavigation = ''; feedbackTarget = ''; failed = true; message = 'Menu belum dapat dibuka. Silakan coba lagi.'; }
  }
  function syncNavigation() {
    const hash = window.location.hash.slice(1);
    const view = aliases[hash] ?? hash;
    activeView = availableNavigation.some(item => item.id === view) ? view : 'ringkasan';
    closeMenu(false);
    void tick().then(() => document.querySelector<HTMLElement>('.access-heading h1')?.focus());
  }
  let dirtyForms = $state<Record<string, boolean>>({});
  const formBaselines = new Map<string, () => void>();
  const formDiscards = new Map<string, () => void>();
  // Track only mutation forms; filters and read-only selectors never block navigation.
  function protectForm(form: HTMLFormElement) {
    const values = () => JSON.stringify([...new FormData(form).entries()]);
    let baseline = values();
    let restoreFields: (() => void)[] = [];
    const clean = () => {
      baseline = values(); dirtyForms[form.id] = false;
      restoreFields = [...form.elements].flatMap(field => {
        if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
          const value = field.value;
          return [() => { field.defaultValue = value; }];
        }
        if (field instanceof HTMLSelectElement) {
          const selected = [...field.options].map(option => option.selected);
          return [() => { [...field.options].forEach((option, index) => { option.defaultSelected = selected[index]; }); }];
        }
        return [];
      });
    };
    formDiscards.set(form.id, () => { restoreFields.forEach(restore => restore()); form.reset(); dirtyForms[form.id] = false; });
    const changed = (event: Event) => { if (!(event.target as HTMLElement).hasAttribute('data-record-selector')) { dirtyForms[form.id] = values() !== baseline; if (feedbackTarget === form.id && !failed && !reloadNeeded.master) message = ''; } };
    const invalid = (event: Event) => {
      const field = event.target as HTMLInputElement;
      field.setAttribute('aria-invalid', 'true');
      const id = `${form.id}-${field.name}-error`;
      let hint = document.getElementById(id);
      if (!hint) { hint = document.createElement('small'); hint.id = id; hint.className = 'field-error'; field.after(hint); }
      hint.textContent = field.validationMessage;
      field.setAttribute('aria-describedby', id);
    };
    const clearInvalid = (event: Event) => {
      const field = event.target as HTMLInputElement;
      field.setCustomValidity?.('');
      if (form.id === 'password-change' && ['newPassword','confirmation'].includes(field.name)) {
        const confirmationField = form.elements.namedItem('confirmation') as HTMLInputElement;
        confirmationField.setCustomValidity(''); confirmationField.removeAttribute('aria-invalid'); confirmationField.removeAttribute('aria-describedby');
        document.getElementById('password-change-confirmation-error')?.remove();
      }
      if (field.validity?.valid) { field.removeAttribute('aria-invalid'); document.getElementById(`${form.id}-${field.name}-error`)?.remove(); field.removeAttribute('aria-describedby'); }
    };
    form.addEventListener('invalid', invalid, true);
    form.addEventListener('input', clearInvalid);
    const reset = () => { form.querySelectorAll<HTMLInputElement>('[aria-invalid=true]').forEach(field => { field.setCustomValidity(''); field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); }); form.querySelectorAll('.field-error').forEach(hint => hint.remove()); void tick().then(clean); };
    formBaselines.set(form.id, clean);
    void tick().then(clean);
    form.addEventListener('input', changed);
    form.addEventListener('change', changed);
    form.addEventListener('reset', reset);
    return { destroy() {
      form.removeEventListener('invalid', invalid, true); form.removeEventListener('input', clearInvalid);
      form.removeEventListener('input', changed); form.removeEventListener('change', changed); form.removeEventListener('reset', reset);
      formBaselines.delete(form.id); formDiscards.delete(form.id); delete dirtyForms[form.id];
    } };
  }
  const hasUnsavedChanges = () => matrixDirty || lessonDirty || cardDirty || teacherDirty || !!cardReason.trim() || importDirty || historyDirty || teacherHistoryDirty || Object.values(dirtyForms).some(Boolean);
  beforeNavigate((navigation) => {
    if (logoutPending) { navigation.cancel(); return; }
    if (navigation.willUnload) return; // Closing/reloading a tab keeps the browser's native warning.
    const target = navigation.to?.url.href;
    if (allowedNavigation && allowedNavigation === target) { allowedNavigation = ''; return; }
    if (!hasUnsavedChanges() || !target || target === navigation.from?.url.href) return;
    navigation.cancel();
    if (navigationPrompt) return;
    navigationPrompt = true;
    // A cancelled popstate must finish its rollback before replaying its original delta.
    const restored = navigation.type === 'popstate' ? new Promise<void>(resolve => {
      const restore = () => { if (location.href === navigation.from?.url.href) { window.removeEventListener('popstate', restore); resolve(); } };
      window.addEventListener('popstate', restore);
    }) : Promise.resolve();
    void (async () => {
      try {
        await restored;
        if (!await confirmDiscard('Ada isian yang belum disimpan. Tetap mengedit atau buka halaman tujuan?')) return;
        discardAfterNavigation = target;
        allowedNavigation = target;
        if (navigation.type === 'popstate') history.go(navigation.delta);
        else await goto(target);
      } catch { discardAfterNavigation = ''; allowedNavigation = ''; feedbackTarget = ''; failed = true; message = 'Menu belum dapat dibuka. Silakan coba lagi.'; }
      finally { navigationPrompt = false; }
    })();
  });
  function discardLocalChanges() {
    for (const [id, dirty] of Object.entries(dirtyForms)) if (dirty) formDiscards.get(id)?.();
    if (matrixDirty) { matrixWorkspace?.discardChanges(); matrixDirty = false; }
    if (lessonDirty) { lesson = null; lessonDirty = false; lessonCorrecting = false; lessonReason = ''; lessonMessage = ''; lessonFailed = false; }
    if (cardDirty || cardReason.trim()) { if (card) displayCard(card); cardDirty = false; cardReason = ''; cardMessage = ''; cardError = false; }
    if (teacherDirty) { teacherReport = null; teacherDirty = false; teacherMessage = ''; teacherError = false; }
    if (importDirty) {
      importCsv = ''; importDate = ''; importConfirmed = false; importDirty = false; importMessage = ''; importError = false;
      const input = document.querySelector<HTMLInputElement>('#student-csv input[type=file]'); if (input) input.value = '';
    }
    if (historyDirty) {
      historyFile = ''; historyPreview = null; historyDirty = false; historyMessage = ''; historyError = false;
      const input = document.querySelector<HTMLInputElement>('#student-history-import input[type=file]'); if (input) input.value = '';
    }
    if (teacherHistoryDirty) {
      teacherHistoryFile = ''; resetTeacherHistoryPreview(); teacherHistoryDirty = false; teacherHistoryMessage = ''; teacherHistoryError = false;
      const input = document.querySelector<HTMLInputElement>('#teacher-history-import input[type=file]'); if (input) input.value = '';
    }
  }
  afterNavigate(() => {
    if (discardAfterNavigation === window.location.href) { discardAfterNavigation = ''; discardLocalChanges(); }
    syncNavigation();
  });
  // Ignore transient hashes during confirmation/rollback; native hashes remain supported.
  const syncNativeHash = () => { if (!navigating.to && !navigationPrompt) syncNavigation(); };
  onMount(() => {
    if (data.role === 'guru') attendanceTeacher = data.id;
    const today = new Date();
    dashboardMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const beforeUnload = (event: BeforeUnloadEvent) => { if (logoutPending || hasUnsavedChanges()) event.preventDefault(); };
    window.addEventListener('beforeunload', beforeUnload);
    syncNavigation();
    window.addEventListener('hashchange', syncNativeHash);
    void loadInitialData();
    const desktop = window.matchMedia('(min-width: 761px)');
    const closeDesktopMenu = () => { if (desktop.matches) closeMenu(false); };
    desktop.addEventListener('change', closeDesktopMenu);
    window.addEventListener('keydown', handleNavigationKey);
    return () => { desktop.removeEventListener('change', closeDesktopMenu); window.removeEventListener('keydown', handleNavigationKey); window.removeEventListener('beforeunload', beforeUnload); window.removeEventListener('hashchange', syncNativeHash); };
  });
  async function write(event: SubmitEvent, url: string, method = 'POST') {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget as HTMLFormElement;
    feedbackTarget = form.id;
    let saved = false;
    const input: Record<string, unknown> = Object.fromEntries(new FormData(form).entries());
    if ('active' in input) input.active = input.active === 'true';
    if (url.startsWith('/api/periods')) input.semester = Number(input.semester);
    const studentName = students.find(item => item.id === input.studentId)?.name ?? editStudentName;
    const accountName = accounts.find(item => item.id === input.accountId)?.name ?? '';
    const targetName = targets.find(item => item.id === input.targetId)?.name ?? '';
    const prompts: Record<string, string> = {
      'account-password': `Atur ulang kata sandi ${accountName}? Seluruh sesi akun tersebut akan diakhiri.`,
      'student-transfer': `Pindahkan ${studentName} ke ${classes.find(item => item.id === input.classId)?.name ?? ''} mulai ${input.startsOn}? Penempatan sebelumnya akan diakhiri sesuai tanggal tersebut.`,
      'access-links': `Berikan akses ${accounts.find(item => item.id === input.userId)?.name ?? ''} ke ${targetName}? Pengguna dapat mengakses data sesuai perannya.`,
      'student-update': input.active === false && students.find(item => item.id === input.studentId)?.active ? `Nonaktifkan santri ${studentName}? Riwayat tetap tersimpan.` : ''
    };
    const success: Record<string, string> = {
      'class-create': `Kelas ${input.name} berhasil dibuat.`, 'student-create': `Santri ${input.name} berhasil ditambahkan.`,
      'student-update': `Data santri ${input.name} berhasil diperbarui.`, 'student-transfer': `Santri ${studentName} berhasil dipindahkan.`,
      'period-create': `Periode ${input.schoolYear} semester ${input.semester} berhasil dibuat.`, 'period-update': `Periode ${input.schoolYear} berhasil diperbarui.`,
      'account-create': `Akun ${input.name} berhasil dibuat.`, 'account-password': `Kata sandi ${accountName} berhasil diatur ulang. Sesi akun tersebut telah diakhiri.`,
      'access-links': `Akses ke ${targetName} berhasil diberikan.`
    };
    busy = true; message = ''; failed = false; failedStatus = 0; reloadNeeded.master = false;
    try {
      const actionLabel = ({'account-password':'Atur ulang kata sandi','student-transfer':'Pindahkan santri','student-update':'Nonaktifkan santri','access-links':'Berikan akses'} as Record<string,string>)[form.id];
      if (prompts[form.id] && !await confirmAction(prompts[form.id], `${actionLabel}?`, actionLabel, form.id === 'student-update' || form.id === 'account-password')) return;
      const response = await request(url, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || 'Data tidak dapat disimpan.');
      }
      saved = true; form.reset();
      if (url === '/api/access-links') linkRole = 'guru';
      if (method === 'PATCH' && url.startsWith('/api/students/')) { editStudentId = ''; activeEditStudent = ''; editStudentName = ''; editStudentActive = 'true'; }
      if (method === 'PATCH' && url.startsWith('/api/periods/')) { editPeriodId = ''; editPeriodYear = ''; editPeriodSemester = '1'; editPeriodStart = ''; editPeriodEnd = ''; }
      message = success[form.id] ?? 'Perubahan berhasil disimpan.';
      try { await refresh(); } catch { reloadNeeded.master = true; message += ' Daftar belum diperbarui.'; }
    } catch (err) { failed = true; failedStatus = err instanceof RequestError ? err.status : 0; message = err instanceof Error ? err.message : 'Data tidak dapat disimpan.'; }
    finally { busy = false; await tick(); if (saved) formBaselines.get(form.id)?.(); await focusActionFeedback(); }
  }
  function changeStudent(event: SubmitEvent, transfer: boolean) {
    const form = event.currentTarget as HTMLFormElement;
    const id = String(new FormData(form).get('studentId') ?? '');
    return write(event, `/api/students/${encodeURIComponent(id)}${transfer ? '/transfer' : ''}`, transfer ? 'POST' : 'PATCH');
  }
  function resetPassword(event: SubmitEvent) {
    const form = event.currentTarget as HTMLFormElement;
    const id = String(new FormData(form).get('accountId') ?? '');
    return write(event, `/api/accounts/${encodeURIComponent(id)}/reset-password`);
  }
  async function loadStudentEdit() {
    if (dirtyForms['student-update'] && !await confirmDiscard('Perubahan santri belum disimpan. Ganti santri dan abaikan perubahan?')) { editStudentId = activeEditStudent; return; }
    activeEditStudent = editStudentId;
    const student = students.find(item => item.id === editStudentId);
    editStudentName = student?.name ?? '';
    editStudentActive = student?.active === false ? 'false' : 'true';
    void tick().then(() => {
      const nis = document.querySelector<HTMLInputElement>('#student-update input[name=nis]');
      if (nis) nis.value = '';
      formBaselines.get('student-update')?.();
    });
  }
  async function loadPeriodEdit() {
    if (dirtyForms['period-update'] && !await confirmDiscard('Perubahan periode belum disimpan. Ganti periode dan abaikan perubahan?')) { editPeriodId = activeEditPeriod; return; }
    activeEditPeriod = editPeriodId;
    const period = periods.find(item => item.id === editPeriodId);
    editPeriodYear = period?.schoolYear ?? ''; editPeriodSemester = String(period?.semester ?? 1);
    editPeriodStart = period?.startsOn ?? ''; editPeriodEnd = period?.endsOn ?? '';
    void tick().then(() => formBaselines.get('period-update')?.());
  }
  function changePeriod(event: SubmitEvent) { return write(event, `/api/periods/${encodeURIComponent(editPeriodId)}`, 'PATCH'); }
  let fieldErrors = $state<Record<string, string>>({});
  function validateAcademic(kind: 'lesson' | 'card', complete: boolean) {
    const errors: Record<string, string> = {};
    const check = (id: string, label: string, required: boolean) => {
      const field = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
      if (!field) return;
      if (required && (!field.value.trim() || (field instanceof HTMLSelectElement && field.selectedIndex === 0))) errors[id] = `${label}: wajib diisi.`;
      else if (!field.validity.valid) errors[id] = `${label}: ${field.validationMessage}`;
    };
    if (kind === 'lesson' && lesson) for (const entry of lesson.entries) {
      for (const key of ['attendance','jilid','page','fluency'] as const) {
        const required = complete && (key === 'attendance' || (lesson.source !== 'history' && entry.attendance === 'Hadir'));
        check(`lesson-${entry.studentId}-${key}`, `${entry.name}: ${{attendance:'Kehadiran',jilid:'Jilid',page:'Halaman',fluency:'Kelancaran'}[key]}`, required);
      }
    }
    if (kind === 'card' && card) for (const component of card.components) check(`card-${component.id}`, `${component.group}: ${component.label}`, complete);
    fieldErrors = errors;
    if (Object.keys(errors).length) {
      void tick().then(() => document.getElementById(Object.keys(errors)[0])?.focus());
      return false;
    }
    return true;
  }
  function clearFieldError(event: Event) {
    const field = event.target as HTMLElement;
    if (field.id && fieldErrors[field.id]) { const copy = {...fieldErrors}; delete copy[field.id]; fieldErrors = copy; }
  }
  async function reloadRecord(kind: 'lesson' | 'card') {
    if (kind === 'lesson') await cancelLessonCorrection();
    else if (card && !cardBusy && await mayDiscardCard()) {
      cardBusy = true;
      try { displayCard(await readJson(`/api/report-cards/${encodeURIComponent(card.id)}`)); cardMessage = 'Data rapor terbaru dimuat.'; cardError = false; fieldErrors = {}; }
      catch (err) { cardMessage = errorText(err, 'Rapor belum dapat dimuat.'); cardError = true; }
      finally { cardBusy = false; await tick(); if (cardMessage) document.getElementById('card-feedback')?.focus(); }
    }
  }
  async function canDiscardLesson() { return !lessonDirty || await confirmDiscard('Perubahan pembelajaran belum disimpan. Abaikan perubahan?'); }
  async function lessonRequest(url: string, method = 'GET', body?: unknown) {
    const response = await request(url, method === 'GET' ? {} : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!response.ok) { const result = await response.json().catch(() => ({})); throw new Error(result.message || 'Pembelajaran tidak dapat diproses.'); }
    return response.json();
  }
  async function updateLessonList() {
    lessons = lessonClass ? await lessonRequest(`/api/lessons?classId=${encodeURIComponent(lessonClass)}`) : []; reloadNeeded.lesson = false;
  }
  async function switchLessonClass() {
    if (!await canDiscardLesson()) { lessonClass = activeLessonClass; return; }
    activeLessonClass = lessonClass; lesson = null; fieldErrors = {}; lessonDirty = false; lessonCorrecting = false; lessonReason = ''; lessonBusy = true; lessonMessage = ''; lessonFailed = false;
    try { await updateLessonList(); }
    catch (err) { lessons = []; lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Daftar pertemuan tidak dapat dimuat.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); }
  }
  async function openLesson(event: Event) {
    const select = event.currentTarget as HTMLSelectElement;
    if (!await canDiscardLesson()) { select.value = lesson?.id ?? ''; return; }
    if (!select.value) { lesson = null; fieldErrors = {}; lessonDirty = false; lessonCorrecting = false; lessonReason = ''; return; }
    lessonBusy = true; lessonMessage = ''; lessonFailed = false;
    try { lesson = await lessonRequest(`/api/lessons/${encodeURIComponent(select.value)}`); lessonDirty = false; lessonCorrecting = false; lessonReason = ''; fieldErrors = {}; }
    catch (err) { select.value = lesson?.id ?? ''; lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Pertemuan tidak dapat dimuat.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); }
  }
  async function createLesson(event: SubmitEvent) {
    event.preventDefault();
    if (lessonBusy || !await canDiscardLesson()) return;
    lessonBusy = true; lessonMessage = ''; lessonFailed = false;
    try {
      lesson = await lessonRequest('/api/lessons', 'POST', { classId: lessonClass, date: lessonDate, number: Number(lessonNumber) });
      lessonDirty = false; lessonCorrecting = false; lessonReason = ''; lessonMessage = 'Draf pertemuan dibuat dan tersimpan.';
      try { await updateLessonList(); } catch { reloadNeeded.lesson = true; lessonMessage = 'Draf dibuat, tetapi daftar tidak dapat dimuat ulang.'; }
    } catch (err) { lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Pertemuan tidak dapat dibuat.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); }
  }
  async function saveLesson(state: 'draft' | 'submitted') {
    if (!lesson || lessonBusy) return;
    if (!validateAcademic('lesson', state === 'submitted')) return;
    const correcting = lesson.state === 'submitted';
    if (correcting && (!lessonCorrecting || lessonReason.trim().length < 3)) { lessonFailed = true; lessonMessage = 'Isi alasan koreksi minimal 3 karakter.'; return; }
    if (correcting && !await confirmAction('Laporan berjalan akan diperbarui; rapor yang telah disahkan tetap menggunakan snapshot sebelumnya.', 'Simpan koreksi pertemuan?', 'Simpan koreksi')) return;
    if (!correcting && state === 'submitted' && !await confirmAction(`Kirim pertemuan ${lesson.number}, ${lesson.date}, kelas ${classes.find(item => item.id === lesson?.classId)?.name ?? ''}? Catatan akan masuk laporan. Perubahan berikutnya membutuhkan alasan koreksi.`, 'Kirim pertemuan?', 'Kirim pertemuan')) return;
    lessonBusy = true; lessonMessage = ''; lessonFailed = false; reloadNeeded.lesson = false;
    try {
      const updated = await lessonRequest(`/api/lessons/${encodeURIComponent(lesson.id)}`, 'PUT', {
        version: lesson.version, state, reason: correcting ? lessonReason : undefined,
        entries: lesson.entries.map(entry => ({ studentId: entry.studentId, attendance: entry.attendance || null, jilid: entry.jilid || null, page: entry.page ?? null, fluency: entry.fluency || null, note: entry.note || null }))
      });
      lesson = { ...lesson, ...updated }; lessonDirty = false; lessonCorrecting = false; lessonReason = '';
      lessonMessage = correcting ? 'Koreksi pertemuan tersimpan.' : state === 'submitted' ? 'Pertemuan dikirim.' : 'Draf tersimpan.';
      lessonMessage += ` Pertemuan ${lesson?.number}, ${lesson?.date}.`;
      try { await updateLessonList(); } catch { reloadNeeded.lesson = true; lessonMessage += ' Daftar pertemuan tidak dapat dimuat ulang.'; }
    } catch (err) { lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Pertemuan tidak dapat disimpan.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); }
  }
  async function cancelLessonCorrection() {
    if (!lesson || lessonBusy || !await canDiscardLesson()) return;
    lessonBusy = true; lessonMessage = ''; lessonFailed = false;
    try { lesson = await lessonRequest(`/api/lessons/${encodeURIComponent(lesson.id)}`); lessonDirty = false; lessonCorrecting = false; lessonReason = ''; fieldErrors = {}; }
    catch (err) { lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Pertemuan tidak dapat dimuat ulang.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); }
  }
  async function unlink(link: Link) {
    if (busy || !await confirmAction(`Akses ${link.userName} ke ${link.targetName} akan dicabut.`, 'Cabut akses pengguna?', 'Cabut akses', true)) return;
    feedbackTarget = 'access-links';
    busy = true; message = ''; failed = false;
    try {
      const response = await request('/api/access-links', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role: link.role, userId: link.userId, targetId: link.targetId }) });
      if (!response.ok) throw new Error('Akses tidak dapat dicabut.');
      message = 'Akses dicabut.';
      try { await refresh(); } catch { reloadNeeded.master = true; message = 'Akses dicabut, tetapi daftar tidak dapat dimuat ulang.'; }
    } catch (err) { failed = true; message = err instanceof Error ? err.message : 'Akses tidak dapat dicabut.'; }
    finally { busy = false; await focusActionFeedback(); }
  }
  async function setStatus(account: Account) {
    if (busy || !await confirmAction(`${account.enabled ? 'Nonaktifkan' : 'Aktifkan'} akun ${account.name}?${account.enabled ? ' Sesi aktif akan berakhir.' : ''}`, 'Ubah status akun?', account.enabled ? 'Nonaktifkan akun' : 'Aktifkan akun', account.enabled)) return;
    feedbackTarget = 'account-status';
    busy = true; message = ''; failed = false;
    try {
      const response = await request(`/api/accounts/${encodeURIComponent(account.id)}/status`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enabled: !account.enabled }) });
      if (!response.ok) throw new Error('Status akun tidak dapat diubah.');
      message = 'Status akun diperbarui.';
      try { await refresh(); } catch { reloadNeeded.master = true; message = 'Status diperbarui, tetapi daftar tidak dapat dimuat ulang.'; }
    } catch (err) { failed = true; message = err instanceof Error ? err.message : 'Status akun tidak dapat diubah.'; }
    finally { busy = false; await focusActionFeedback(); }
  }
  async function signOut() {
    if (matrixBusy || busy || lessonBusy || cardBusy || teacherBusy || historyBusy || teacherHistoryBusy) return;
    const accepted = await confirmation.ask({
      title: 'Keluar dari akun?',
      message: hasUnsavedChanges() ? 'Ada isian yang belum disimpan. Jika keluar, isian tersebut akan hilang. Anda perlu masuk kembali untuk menggunakan RJI Smart TPQ.' : 'Anda perlu masuk kembali untuk menggunakan RJI Smart TPQ.',
      confirm: 'Keluar', pending: 'Sedang keluar...',
      action: async () => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15_000);
        logoutPending = true;
        try { const response = await fetch('/api/auth/sign-out', {method:'POST', signal:controller.signal}); if (!response.ok) throw new Error(); }
        catch { throw new Error(controller.signal.aborted ? 'Waktu tunggu habis. Status keluar belum dapat dipastikan. Periksa koneksi lalu coba keluar lagi.' : 'Tidak dapat keluar. Periksa koneksi dan coba lagi.'); }
        finally { clearTimeout(timeout); logoutPending = false; }
      }
    });
    if (!accepted) return;
    matrixDirty = false; lessonDirty = false; cardDirty = false; teacherDirty = false; cardReason = ''; importDirty = false; historyDirty = false; teacherHistoryDirty = false; dirtyForms = {};
    // A fresh document also works when client-side route loading is broken.
    window.location.replace('/login');
  }
  async function changePassword(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget as HTMLFormElement;
    feedbackTarget = form.id;
    let saved = false;
    const input = new FormData(form);
    if (input.get('newPassword') !== input.get('confirmation')) { failed = true; message = 'Konfirmasi kata sandi baru tidak cocok.'; const field = form.elements.namedItem('confirmation') as HTMLInputElement; field.setCustomValidity(message); field.reportValidity(); await focusActionFeedback(); return; }
    busy = true; failed = false; message = '';
    try {
      const response = await request('/api/me/password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ currentPassword: input.get('currentPassword'), newPassword: input.get('newPassword') }) });
      if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.message || 'Kata sandi tidak dapat diubah.'); }
      saved = true; form.reset(); message = 'Kata sandi diubah. Sesi lain telah diakhiri.';
    } catch (err) { failed = true; message = err instanceof Error ? err.message : 'Kata sandi tidak dapat diubah.'; }
    finally { busy = false; await tick(); if (saved) formBaselines.get(form.id)?.(); await focusActionFeedback(); }
  }
  async function showProgress(student: Student) {
    progressName = student.name; progressStudentId = student.id; progress = []; progressError = ''; progressLoading = true;
    await tick();
    document.querySelector<HTMLElement>('#student-history')?.focus();
    try { progress = await readJson(`/api/progress?studentId=${encodeURIComponent(student.id)}`); }
    catch (err) { progressError = errorText(err, 'Riwayat tidak dapat dimuat. Periksa sesi dan coba lagi.'); }
    finally { progressLoading = false; }
  }
  async function loadClassReport(classId: string, date: string, period: string, offset = 0) {
    reportBusy = true; reportError = '';
    try {
      const query = new URLSearchParams({ classId, date, period, offset: String(offset) });
      classReport = await readJson(`/api/reports?${query}`);
    } catch (err) { reportError = errorText(err, 'Laporan tidak dapat dimuat. Periksa akses, tanggal, dan koneksi.'); }
    finally { reportBusy = false; }
  }
  async function loadAudit(offset = 0) {
    if (auditBusy || auditDetailBusy) return;
    auditBusy = true; auditError = ''; auditDetail = null; auditDetailError = '';
    try { audit = await readJson(`/api/audit?offset=${offset}`); }
    catch (err) { auditError = errorText(err, 'Riwayat audit tidak dapat dimuat.'); }
    finally { auditBusy = false; }
  }
  async function loadAuditDetail(id: string) {
    if (auditBusy || auditDetailBusy) return;
    auditDetailBusy = true; auditDetailError = ''; auditDetail = null;
    try { auditDetail = await readJson(`/api/audit/${encodeURIComponent(id)}`); }
    catch (err) { auditDetailError = errorText(err, 'Detail koreksi tidak dapat dimuat. Periksa akses dan coba lagi.'); }
    finally { auditDetailBusy = false; }
  }
  function auditAction(action: string) {
    return ({ account_created: 'Akun dibuat', account_enabled: 'Akun diaktifkan', account_disabled: 'Akun dinonaktifkan', teacher_assigned: 'Guru ditugaskan', guardian_linked: 'Wali dihubungkan', teacher_unassigned: 'Penugasan dicabut', guardian_unlinked: 'Hubungan dicabut', password_reset: 'Kata sandi diatur ulang', password_changed: 'Kata sandi diubah', student_imported: 'Santri diimpor', student_updated: 'Data santri diubah', class_transferred: 'Santri dipindahkan', created: 'Dibuat', updated: 'Diubah', saved: 'Disimpan', draft_saved: 'Draf disimpan', submitted: 'Diajukan atau dikirim', corrected: 'Pertemuan dikoreksi', returned: 'Dikembalikan', approved: 'Disahkan', revised: 'Revisi dibuat' } as Record<string, string>)[action] ?? action;
  }
  function requestReport(event: SubmitEvent) { event.preventDefault(); if (!reportBusy) void loadClassReport(reportClass, reportDate, reportPeriod); }
  function openClassDetails(classId: string) {
    if (!dashboard || reportBusy) return;
    reportClass = classId;
    reportDate = `${dashboard.month}-01`;
    reportPeriod = 'Bulanan';
    classReport = null;
    reportError = '';
    if (reportClass) void loadClassReport(reportClass, reportDate, reportPeriod);
  }
  function openDashboardReport() { if (dashboard) openClassDetails(dashboard.classId); }
  function minutes(value: number | null) { return value === null ? '-' : `${Math.floor(value / 60)} jam ${value % 60} menit`; }
  async function loadTeacherAttendance(event: SubmitEvent) {
    event.preventDefault();
    if (teacherBusy) return;
    if (teacherDirty && !await confirmDiscard('Perubahan presensi belum disimpan. Abaikan perubahan?')) return;
    teacherBusy = true; teacherMessage = ''; teacherError = false;
    try {
      const query = new URLSearchParams({ teacherId: attendanceTeacher, date: attendanceDate });
      teacherReport = await readJson(`/api/teacher-attendance?${query}`);
      const row = teacherReport?.current;
      teacherForm = { h: row ? row.h : false, session1: row ? row.session1 : false, session2: row ? row.session2 : false, session3: row ? row.session3 : false, ev: row ? row.ev : false, tb: row ? row.tb : false, arrival: row?.arrival ?? '', departure: row?.departure ?? '', note: row?.note ?? '' };
      teacherDirty = false; reloadNeeded.teacher = false;
    } catch (err) { teacherError = true; teacherMessage = errorText(err, 'Presensi guru tidak dapat dimuat. Periksa akses dan koneksi.'); }
    finally { teacherBusy = false; await tick(); if (teacherMessage) document.getElementById('teacher-feedback')?.focus(); }
  }
  async function saveTeacherAttendance() {
    if (!teacherReport || teacherBusy || teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate) return;
    teacherBusy = true; teacherMessage = ''; teacherError = false; reloadNeeded.teacher = false;
    try {
      const response = await request('/api/teacher-attendance', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ teacherId: attendanceTeacher, date: attendanceDate, version: teacherReport.current?.version ?? null, ...teacherForm }) });
      if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.message || 'Presensi tidak dapat disimpan.'); }
      teacherReport.current = await response.json(); teacherDirty = false; teacherMessage = `Presensi tersimpan. ${accounts.find(account => account.id === attendanceTeacher)?.name ?? data.name}, ${attendanceDate}.`;
      try { teacherReport = await readJson(`/api/teacher-attendance?${new URLSearchParams({ teacherId: attendanceTeacher, date: attendanceDate })}`); }
      catch { reloadNeeded.teacher = true; teacherMessage = 'Presensi tersimpan, tetapi rekap tidak dapat dimuat ulang.'; }
    } catch (err) { teacherError = true; teacherMessage = err instanceof Error ? err.message : 'Presensi tidak dapat disimpan.'; }
    finally { teacherBusy = false; await tick(); if (teacherMessage) document.getElementById('teacher-feedback')?.focus(); }
  }
  async function mayDiscardCard() { return !(cardDirty || cardReason.trim()) || await confirmDiscard('Nilai atau alasan pengembalian rapor belum disimpan. Abaikan perubahan?'); }
  function displayCard(value: ReportCard) {
    card = value; fieldErrors = {};
    cards = cards.map(item => item.id === value.id && item.version <= value.version ? {...item, state:value.state, version:value.version, averageTenths:value.averageTenths, grade:value.grade} : item);
    cardScores = Object.fromEntries(Object.entries(value.scores).map(([id, cents]) => [id, (cents / 100).toFixed(2)]));
    cardJilid = value.jilid; cardMemorization = value.memorization; cardAdvice = value.advice; cardReason = ''; cardDirty = false;
  }
  async function updateCardList() { cards = cardStudent ? await readJson(`/api/report-cards?studentId=${encodeURIComponent(cardStudent)}`) : []; reloadNeeded.card = false; }
  async function switchCardStudent() {
    if (!await mayDiscardCard()) { cardStudent = activeCardStudent; return; }
    activeCardStudent = cardStudent; cardReason = ''; card = null; cardDirty = false; cardBusy = true; cardMessage = ''; cardError = false;
    try { await updateCardList(); } catch (err) { cards = []; cardError = true; cardMessage = errorText(err, 'Daftar rapor tidak dapat dimuat.'); }
    finally { cardBusy = false; await tick(); if (cardMessage) document.getElementById('card-feedback')?.focus(); }
  }
  async function openCard(event: Event) {
    const select = event.currentTarget as HTMLSelectElement;
    if (!await mayDiscardCard()) { select.value = card?.id ?? ''; return; }
    if (!select.value) { card = null; cardReason = ''; cardDirty = false; return; }
    cardBusy = true; cardMessage = ''; cardError = false;
    try { displayCard(await lessonRequest(`/api/report-cards/${encodeURIComponent(select.value)}`)); }
    catch (err) { select.value = card?.id ?? ''; cardError = true; cardMessage = err instanceof Error ? err.message : 'Rapor tidak dapat dimuat.'; }
    finally { cardBusy = false; await tick(); if (cardMessage) document.getElementById('card-feedback')?.focus(); }
  }
  async function openMatrixCard(studentId: string, id: string) {
    if (cardBusy || !await mayDiscardCard()) return;
    cardBusy = true; cardError = false; cardMessage = '';
    try {
      const value = await readJson(`/api/report-cards/${encodeURIComponent(id)}`);
      const list = await readJson(`/api/report-cards?studentId=${encodeURIComponent(studentId)}`);
      cardStudent = studentId; activeCardStudent = studentId; cards = list; displayCard(value);
      await tick(); document.querySelector<HTMLElement>('#rapor-semester .annual-summary h3')?.focus();
    } catch(err) { cardError = true; cardMessage = errorText(err,'Rapor belum dapat dibuka.'); }
    finally { cardBusy = false; await tick(); if(cardError) document.getElementById('card-feedback')?.focus(); }
  }
  async function createCard(event: SubmitEvent) {
    event.preventDefault();
    if (cardBusy || !await mayDiscardCard()) return;
    cardBusy = true; cardMessage = ''; cardError = false;
    try {
      displayCard(await lessonRequest('/api/report-cards', 'POST', { studentId: cardStudent, periodId: cardPeriod }));
      matrixRevision++; cardMessage = 'Draf rapor dibuat.';
      try { await updateCardList(); } catch { reloadNeeded.card = true; cardMessage = 'Draf dibuat, tetapi daftar rapor tidak dapat dimuat ulang.'; }
    } catch (err) { cardError = true; cardMessage = err instanceof Error ? err.message : 'Rapor tidak dapat dibuat.'; }
    finally { cardBusy = false; await tick(); if (cardMessage) document.getElementById('card-feedback')?.focus(); }
  }
  async function saveCard() {
    if (!card || cardBusy) return;
    if (!validateAcademic('card', false)) return;
    cardBusy = true; cardMessage = ''; cardError = false; reloadNeeded.card = false;
    try {
      displayCard(await lessonRequest(`/api/report-cards/${encodeURIComponent(card.id)}`, 'PUT', { version: card.version, scores: cardScores, jilid: cardJilid, memorization: cardMemorization, advice: cardAdvice }));
      matrixRevision++; cardMessage = `Draf rapor tersimpan. ${card?.studentName}, ${card?.schoolYear}, semester ${card?.semester}.`;
      try { await updateCardList(); } catch { reloadNeeded.card = true; cardMessage = 'Draf tersimpan, tetapi daftar rapor tidak dapat dimuat ulang.'; }
    } catch (err) { cardError = true; cardMessage = err instanceof Error ? err.message : 'Rapor tidak dapat disimpan.'; }
    finally { cardBusy = false; await tick(); if (cardMessage) document.getElementById('card-feedback')?.focus(); }
  }
  async function actOnCard(action: 'submit' | 'return' | 'approve' | 'revise') {
    if (!card || cardBusy || cardDirty) return;
    if (action === 'submit' && !validateAcademic('card', true)) return;
    const actions = {submit:['Ajukan rapor', 'Nilai akan dikirim untuk diperiksa dan tidak dapat diedit sampai dikembalikan.'], return:['Kembalikan rapor', 'Guru dapat memperbaiki rapor berdasarkan alasan pengembalian.'], approve:['Sahkan rapor', 'Rapor disahkan beserta snapshot kehadiran. Wali dapat melihatnya.'], revise:['Buat revisi', 'Draf revisi baru dibuat. Rapor yang telah disahkan tetap tersimpan.']};
    if (!await confirmAction(`${card.studentName}, ${card.schoolYear}, semester ${card.semester}, revisi ${card.revision}. ${actions[action][1]}`, `${actions[action][0]}?`, actions[action][0])) return;
    cardBusy = true; cardMessage = ''; cardError = false;
    try {
      displayCard(await lessonRequest(`/api/report-cards/${encodeURIComponent(card.id)}/action`, 'POST', { action, version: card.version, reason: cardReason }));
      matrixRevision++; cardMessage = action === 'submit' ? 'Rapor diajukan.' : action === 'return' ? 'Rapor dikembalikan.' : action === 'approve' ? 'Rapor disahkan.' : 'Draf revisi dibuat.';
      try { await updateCardList(); } catch { reloadNeeded.card = true; cardMessage += ' Daftar rapor tidak dapat dimuat ulang.'; }
    } catch (err) { cardError = true; cardMessage = err instanceof Error ? err.message : 'Tindakan rapor gagal.'; }
    finally { cardBusy = false; await tick(); if (cardMessage) document.getElementById('card-feedback')?.focus(); }
  }
</script>

{#snippet fieldError(id: string)}
  {#if fieldErrors[id]}<small class="field-error" id={`${id}-error`}>{fieldErrors[id]}</small>{/if}
{/snippet}
{#snippet errorSummary(kind: string)}
  {@const errors = Object.entries(fieldErrors).filter(([id]) => id.startsWith(kind + '-'))}
  {#if errors.length}<div class="notice validation-summary" role="alert"><strong>Periksa {errors.length} isian berikut.</strong><ul>{#each errors as [id, text]}<li><button type="button" class="error-link" onclick={() => document.getElementById(id)?.focus()}>{text}</button></li>{/each}</ul></div>{/if}
{/snippet}
{#snippet reloadFeedback(kind: string)}
  {#if reloadNeeded[kind]}<div class="notice warning" role="status">Tindakan sudah tersimpan. Tampilan daftar belum diperbarui. <button class="outline" disabled={retryBusy} onclick={() => retryList(kind)}>{retryBusy ? 'Memuat...' : 'Muat ulang daftar'}</button></div>{/if}
{/snippet}

{#snippet actionFeedback(target: string)}
  {#if feedbackTarget === target}{@render reloadFeedback('master')}{/if}
  {#if dirtyForms[target]}<p class="workspace-hint">Ada isian yang belum disimpan.</p>{/if}
  <div id={'feedback-' + target} tabindex="-1" class:notice={feedbackTarget === target && !!(busy || message)} role={feedbackTarget === target && failed ? 'alert' : 'status'} aria-atomic="true">{#if feedbackTarget === target}{busy ? 'Sedang memproses tindakan Anda...' : message}{#if failed && !busy && failedStatus !== 403 && target !== 'password-change'}<button class="outline" disabled={retryBusy} onclick={() => retryList('master')}>Periksa daftar terbaru</button>{/if}{/if}</div>
{/snippet}

<svelte:head><title>{currentTitle} | RJI Smart TPQ</title></svelte:head>
<ConfirmationDialog bind:this={confirmation}/>
<div class="app-shell access-shell">
  {#if menuOpen}<button class="backdrop" aria-label="Tutup navigasi" onclick={() => closeMenu()}></button>{/if}
  <aside id="access-navigation" class:open={menuOpen} class="sidebar" aria-label="Navigasi utama">
    <div class="brand"><img class="rji-brand-mark" src={rjiMark} width="42" height="42" alt=""/><div><strong>RJI Smart TPQ</strong><span>Riyadhul Jannah Indonesia</span></div><button class="close-nav icon-button" aria-label="Tutup navigasi" onclick={() => closeMenu()}><X size={20}/></button></div>
    <nav aria-label="Menu utama">{#each navigationGroups as group}
      {@const items = availableNavigation.filter(item => group.ids.includes(item.id))}
      {#if items.length}<div class="navigation-group"><p class="side-caption">{group.label}</p>
        {#each items as item}<a href={'#' + (item.hash ?? item.id)} class:active={activeView === item.id} aria-current={activeView === item.id ? 'page' : undefined} onclick={(event) => navigateView(event)}><item.icon size={18} strokeWidth={1.8} aria-hidden="true"/><span>{item.label}</span></a>{/each}
      </div>{/if}
    {/each}</nav>
    <div class="side-footer">RJI Smart TPQ | Riyadhul Jannah Indonesia</div>
  </aside>
  <div class="main-area" inert={menuOpen}>
    <header class="topbar"><div class="top-left"><button class="mobile-menu icon-button" aria-label="Buka navigasi" aria-controls="access-navigation" aria-expanded={menuOpen} onclick={openMenu}><Menu size={22}/></button><span>RJI Smart TPQ</span><strong>{currentTitle}</strong></div><div class="top-right"><div class="profile"><div class="avatar">{(data.name ?? 'A').slice(0, 1).toUpperCase()}</div><div class="profile-text"><strong>{data.name}</strong><span>{data.role === 'admin' ? 'Admin' : data.role === 'guru' ? 'Guru / Wali Kelas' : 'Wali Santri'}</span></div></div><button class="outline" onclick={signOut} disabled={matrixBusy || busy || lessonBusy || cardBusy || teacherBusy || historyBusy || teacherHistoryBusy}>Keluar</button></div></header>
    <main class="access-page" class:dashboard-page={activeView === 'ringkasan'} class:workspace-page={activeView !== 'ringkasan'}>
      <div class="page-heading access-heading"><div><h1 tabindex="-1">{activeView === 'ringkasan' ? `Assalamu'alaikum, ${data.name}` : currentTitle}</h1><p>{activeView === 'ringkasan' ? 'Pantau pembelajaran dan perkembangan santri dalam satu tempat.' : viewDescriptions[activeView]}</p></div></div>
      {#if busy && !feedbackTarget}<p class="workspace-hint" role="status">Sedang memproses tindakan Anda...</p>{/if}
      {#if message && !feedbackTarget}<div class="notice" role={failed ? 'alert' : 'status'}>{message}</div>{/if}
      {#if sessionExpired}<div class="notice warning" role="alert">Sesi berakhir. Isian Anda tetap tersedia. <a href="/login" target="_blank" rel="noopener">Masuk kembali di tab baru</a></div>{/if}
  {#if loading}<section class="panel dashboard-loading" aria-busy="true"><p role="status">Memuat data TPQ...</p><div class="loading-placeholder" aria-hidden="true"></div></section>
      {:else if initialError}<section class="panel dashboard-error"><h2>Data gagal dimuat</h2><p role="alert">{initialError}</p><button class="primary" onclick={loadInitialData}>Coba lagi</button></section>
      {:else}
      {#if (activeView === 'pembelajaran' || activeView === 'laporan') && !classes.length}
        <div class="notice">Belum ada kelas dalam cakupan akses Anda. {#if data.role === 'admin'}<a href="#kelas" onclick={(event) => navigateView(event)}>Tambahkan kelas</a> untuk memulai.{:else}Hubungi pengelola untuk memeriksa penugasan kelas.{/if}</div>
      {:else if activeView === 'rapor' && !students.length}
        <div class="notice">Belum ada santri dalam cakupan akses Anda. {#if data.role === 'admin'}<a href="#data-santri" onclick={(event) => navigateView(event)}>Buka pengelolaan santri</a>.{:else}Hubungi pengelola untuk memeriksa hubungan akses Anda.{/if}</div>
      {/if}
    {#if activeView === 'ringkasan'}
      <h2 class="overview-title">Data yang dapat diakses</h2>
      <div class="access-overview" aria-label="Ringkasan data yang dapat diakses">
        <div><Users size={20}/><span>Santri aktif<strong>{students.filter(student => student.active).length}</strong></span></div>
        {#if data.role !== 'wali'}<div><School size={20}/><span>Kelas yang dapat diakses<strong>{classes.length}</strong></span></div>{/if}
        {#if data.role === 'admin'}<div><UserCheck size={20}/><span>Guru aktif<strong>{accounts.filter(account => account.role === 'guru' && account.enabled).length}</strong></span></div>{/if}
      </div>
    {/if}
    <section class="panel dashboard-panel" id="ringkasan" hidden={activeView !== 'ringkasan'}>
      <h2>Ringkasan pembelajaran</h2>
      <p class="muted">{data.role === 'wali' ? 'Hanya santri yang terhubung dengan akun Anda.' : data.role === 'guru' ? 'Hanya kelas yang ditugaskan kepada Anda.' : 'Semua kelas yang dapat diakses admin.'} Hanya pertemuan terkirim yang dihitung.</p>
      <form class="dashboard-filters" onsubmit={loadDashboard}>
        <label>Bulan<input type="month" bind:value={dashboardMonth} required disabled={dashboardBusy}/></label>
        {#if data.role !== 'wali'}<label>Kelas<select bind:value={dashboardClass} disabled={dashboardBusy}><option value="">Semua kelas yang dapat diakses</option>{#each classes as cls}<option value={cls.id}>{cls.name}</option>{/each}</select></label>{/if}
        <button class="primary" disabled={dashboardBusy}>{dashboardBusy ? 'Memuat...' : 'Terapkan filter'}</button>
      </form>
      {#if filtersChanged}<p class="filter-pending" role="status">Perubahan filter belum diterapkan.</p>{/if}
      <p class="dashboard-status" role="status">{dashboardBusy ? 'Memperbarui ringkasan pembelajaran...' : dashboard && !dashboardError ? `Ringkasan ${monthLabel(dashboard.month)} ditampilkan.` : ''}</p>
      {#if dashboardError}<div class="dashboard-error"><p role="alert">{dashboardError}{dashboard ? ' Hasil terakhir masih ditampilkan; pembaruan belum berhasil.' : ''}</p><button class="outline" disabled={dashboardBusy} onclick={retryDashboard}>Coba lagi</button></div>{/if}
      {#if dashboard}
        <div class="dashboard-result" aria-busy={dashboardBusy}>
        <h3>Hasil: {monthLabel(dashboard.month)} &middot; {data.role === 'wali' ? 'Santri terhubung' : dashboard.classId ? classes.find(cls => cls.id === dashboard?.classId)?.name ?? 'Kelas terpilih' : 'Semua kelas yang dapat diakses'}</h3>
        {#if dashboard.records > 0}
          <dl class="dashboard-metrics">
            <div><dt>Pertemuan terkirim</dt><dd>{dashboard.sessions}</dd></div>
            <div><dt>Kehadiran</dt><dd>{dashboard.attendancePercent === null ? '\u2014' : `${dashboard.attendancePercent}%`}</dd></div>
            <div><dt>Kelancaran</dt><dd>{dashboard.fluencyPercent === null ? '\u2014' : `${dashboard.fluencyPercent}%`}</dd></div>
          </dl>
          <div class="attendance-breakdown" aria-label="Rincian catatan kehadiran"><strong>{dashboard.records} catatan</strong><span>Hadir <b>{dashboard.hadir}</b></span><span>Izin <b>{dashboard.izin}</b></span><span>Sakit <b>{dashboard.sakit}</b></span><span>Alpa <b>{dashboard.alpa}</b></span></div>
          <details class="dashboard-explainer"><summary>Cara membaca ringkasan</summary><p>Kehadiran = hadir dibagi seluruh catatan; kelancaran = lancar dibagi catatan hadir yang dinilai. Persentase dibulatkan ke bilangan bulat. Angka kehadiran adalah jumlah catatan, bukan santri unik. Tanda &mdash; berarti belum ada data yang dapat dihitung.</p></details>
        {:else}
          <div class="dashboard-empty">
            <BookOpenCheck size={28} aria-hidden="true"/>
            {#if data.role === 'admin' && !classes.length}<h3>Mulai dengan menambahkan kelas</h3><p>Belum ada kelas yang tersedia. Setelah membuat kelas, tambahkan santri dan periode semester.</p><a class="primary" href="#kelas" onclick={(event) => navigateView(event)}>Tambah kelas</a>
            {:else if data.role === 'guru' && !classes.length}<h3>Belum ada kelas yang ditugaskan</h3><p>Hubungi pengelola TPQ untuk menghubungkan akun Anda dengan kelas.</p>
            {:else if data.role === 'wali' && !students.length}<h3>Belum ada santri yang terhubung</h3><p>Hubungi pengelola TPQ untuk menghubungkan akun Anda dengan santri.</p>
            {:else}<h3>Belum ada catatan pembelajaran terkirim</h3><p>Belum ada catatan untuk {monthLabel(dashboard.month)} dalam cakupan ini. {data.role === 'wali' ? 'Pilih bulan lain' : 'Pilih bulan atau kelas lain'} untuk melihat ringkasan.</p>{#if data.role !== 'wali'}<a class="primary" href="#pembelajaran" onclick={(event) => navigateView(event)}>Buka pembelajaran</a>{:else}<a class="outline" href="#santri-terakses" onclick={(event) => navigateView(event)}>Lihat riwayat santri</a>{/if}{/if}
            <p class="empty-count">{dashboard.sessions} pertemuan terkirim &middot; {dashboard.records} catatan kehadiran</p>
          </div>
        {/if}
        <div class="dashboard-detail-grid" class:has-trend={dashboard.records > 0 && data.role !== 'wali'}>
    {#if dashboard.records > 0}<div class="trend-panel" aria-labelledby="trend-title">
      <h2 id="trend-title">Perkembangan pembelajaran</h2>
      <p class="muted">Periode {monthLabel(dashboard.month)}. Setiap kelompok mencakup tujuh tanggal dalam bulan; tanda - berarti belum ada data yang dapat dihitung.</p>
      <div class="trend-legend"><span>Kehadiran</span><span>Kelancaran</span></div>
      <div class="trend-list">{#each dashboard.trend as item}
        <div class="trend-row"><span>Tanggal {(item.week - 1) * 7 + 1}-{Math.min(item.week * 7, new Date(Number(dashboard.month.slice(0, 4)), Number(dashboard.month.slice(5, 7)), 0).getDate())}</span><div class="trend-bars"><div class="trend-line"><span>Kehadiran</span><div class="trend-track"><div class="trend-fill" style:width={`${item.attendancePercent ?? 0}%`}></div></div><strong>{item.attendancePercent === null ? '-' : `${item.attendancePercent}%`}</strong></div><div class="trend-line"><span>Kelancaran</span><div class="trend-track"><div class="trend-fill fluency" style:width={`${item.fluencyPercent ?? 0}%`}></div></div><strong>{item.fluencyPercent === null ? '-' : `${item.fluencyPercent}%`}</strong></div></div><small>{item.records} catatan</small></div>
      {/each}</div>
    </div>{/if}
{#if data.role === 'wali' ? dashboard.records > 0 : classes.length > 0}<div class="dashboard-classes">{#if data.role !== 'wali'}<h2>Rekap per kelas</h2><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Rekap pembelajaran per kelas" tabindex="0"><table><thead><tr><th>Kelas</th><th>Catatan</th><th>Hadir</th><th>Kehadiran</th><th>Kelancaran</th><th>Aksi</th></tr></thead><tbody>{#each dashboard.classes as cls}<tr><td>{cls.name}</td><td>{cls.records}</td><td>{cls.hadir}</td><td>{cls.attendancePercent === null ? '-' : `${cls.attendancePercent}%`}</td><td>{cls.fluencyPercent === null ? '-' : `${cls.fluencyPercent}%`}</td><td>{#if !reportBusy && !dashboardBusy}<a href="#laporan-kelas" onclick={(event) => navigateView(event, () => openClassDetails(cls.id))} aria-label={`Lihat laporan ${cls.name}`}>Lihat laporan</a>{/if}</td></tr>{:else}<tr><td colspan="6" class="empty">Tidak ada kelas dalam cakupan ini.</td></tr>{/each}</tbody></table></div><div class="form-actions"><button class="outline" disabled={dashboardBusy || dashboard.offset === 0} onclick={() => dashboard && loadDashboardPage(Math.max(0, dashboard.offset - 50), dashboard.month, dashboard.classId)}>Sebelumnya</button><button class="outline" disabled={dashboardBusy || !dashboard.hasMore} onclick={() => dashboard && loadDashboardPage(dashboard.offset + 50, dashboard.month, dashboard.classId)}>Berikutnya</button></div>{/if}{#if data.role === 'wali'}<p><a href="#santri-terakses" onclick={(event) => navigateView(event)}>Lihat riwayat santri</a></p>{:else if reportBusy || dashboardBusy}<p class="muted">Laporan sedang dimuat.</p>{:else}<p><a href="#laporan-kelas" onclick={(event) => navigateView(event, openDashboardReport)}>{dashboard.classId ? 'Buka rincian kelas dan bulan ini' : 'Pilih kelas untuk melihat rincian bulan ini'}</a></p>{/if}</div>{/if}</div></div>{/if}</section>
    <section class="panel compact-panel" id="kata-sandi" hidden={activeView !== 'kata-sandi'}><h2>Ubah kata sandi saya</h2><p class="muted">Masukkan kata sandi saat ini dan kata sandi baru minimal 12 karakter; sesi lain akan berakhir.</p><form use:protectForm id="password-change" onsubmit={changePassword}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'password-change'}><div class="form-grid"><label>Kata sandi saat ini<input name="currentPassword" type="password" autocomplete="current-password" required/></label><label>Kata sandi baru<input name="newPassword" type="password" minlength="12" maxlength="128" autocomplete="new-password" required/></label><label>Ulangi kata sandi baru<input name="confirmation" type="password" minlength="12" maxlength="128" autocomplete="new-password" required/></label></div><div class="form-actions"><button class="primary" disabled={busy}>Ubah kata sandi</button></div></fieldset>{@render actionFeedback('password-change')}</form></section>
    {#if data.role === 'admin'}
      <section class="panel" hidden={activeView !== 'periode'}><h2>Tambah periode semester</h2><p class="muted">Tetapkan tanggal setiap semester; periode dalam satu tahun ajaran tidak boleh bertumpang tindih.</p><form use:protectForm id="period-create" onsubmit={(event) => write(event, '/api/periods')}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'period-create'}><div class="form-grid"><label>Tahun ajaran<input name="schoolYear" placeholder="2026/2027" required/></label><label>Semester<select name="semester"><option value="1">Semester 1</option><option value="2">Semester 2</option></select></label><label>Awal periode<input name="startsOn" type="date" required/></label><label>Akhir periode<input name="endsOn" type="date" required/></label></div><div class="form-actions"><button class="primary" disabled={busy}>Simpan periode</button></div></fieldset>{@render actionFeedback('period-create')}</form></section>
      <section class="panel" hidden={activeView !== 'periode'}><h2>Ubah periode semester</h2><p class="muted">Periode yang sudah digunakan oleh rapor tidak dapat diubah.</p><form use:protectForm id="period-update" onsubmit={changePeriod}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'period-update'}><div class="form-grid"><label>Periode<select data-record-selector bind:value={editPeriodId} onchange={loadPeriodEdit} required><option value="">Pilih periode</option>{#each periods as period}<option value={period.id}>{period.schoolYear} - Semester {period.semester}</option>{/each}</select></label><label>Tahun ajaran<input name="schoolYear" bind:value={editPeriodYear} required/></label><label>Semester<select name="semester" bind:value={editPeriodSemester}><option value="1">Semester 1</option><option value="2">Semester 2</option></select></label><label>Awal periode<input name="startsOn" type="date" bind:value={editPeriodStart} required/></label><label>Akhir periode<input name="endsOn" type="date" bind:value={editPeriodEnd} required/></label></div><div class="form-actions"><button class="primary" disabled={busy || !editPeriodId}>Simpan perubahan periode</button></div></fieldset>{@render actionFeedback('period-update')}</form></section>
      <section class="panel compact-panel" hidden={activeView !== 'kelas'}><h2>Tambah kelas</h2><form use:protectForm id="class-create" onsubmit={(event) => write(event, '/api/classes')}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'class-create'}><div class="form-grid"><label>Nama kelas<input name="name" maxlength="100" required/></label></div><div class="form-actions"><button class="primary" disabled={busy}>Simpan kelas</button></div></fieldset>{@render actionFeedback('class-create')}</form></section>
      <section class="panel" id="data-santri" hidden={activeView !== 'kelola-santri'}><h2>Tambah santri</h2>{#if !classes.length}<p class="workspace-hint">Tambahkan kelas terlebih dahulu sebelum mendaftarkan santri. <a href="#kelas" onclick={(event) => navigateView(event)}>Buka kelas</a></p>{/if}<p class="muted">Kosongkan NIS jika belum tersedia; sistem membuat ID sementara yang dapat diganti.</p><form use:protectForm id="student-create" onsubmit={(event) => write(event, '/api/students')}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'student-create'}><div class="form-grid"><label>Nama santri<input name="name" maxlength="150" required/></label><label>NIS resmi (opsional)<input name="nis" maxlength="50"/></label><label>Kelas<select name="classId" required><option value="">Pilih kelas</option>{#each classes as cls}<option value={cls.id}>{cls.name}</option>{/each}</select></label><label>Mulai di kelas<input name="startsOn" type="date" required/></label></div><div class="form-actions"><button class="primary" disabled={busy || !classes.length}>Simpan santri</button></div></fieldset>{@render actionFeedback('student-create')}</form></section>
      <section class="panel" hidden={activeView !== 'kelola-santri'}><h2>Ubah santri</h2><p class="muted">ID sementara dapat diganti dengan NIS resmi. Riwayat yang telah tersimpan tetap mempertahankan identitas saat dicatat.</p><form use:protectForm id="student-update" onsubmit={(event) => changeStudent(event, false)}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'student-update'}><div class="form-grid"><label>Santri<select data-record-selector name="studentId" bind:value={editStudentId} onchange={loadStudentEdit} required><option value="">Pilih santri</option>{#each students as student}<option value={student.id}>{student.name} - {student.nis}{student.nisTemporary ? ' (sementara)' : ''}</option>{/each}</select></label>{#if students.find(item => item.id === activeEditStudent)?.nisTemporary}<label>NIS resmi (opsional)<input name="nis" maxlength="50"/></label>{/if}<label>Nama<input name="name" bind:value={editStudentName} maxlength="150" required/></label><label>Status<select name="active" bind:value={editStudentActive}><option value="true">Aktif</option><option value="false">Nonaktif</option></select></label></div><div class="form-actions"><button class="primary" disabled={busy || !students.length}>Simpan perubahan</button></div></fieldset>{@render actionFeedback('student-update')}</form></section>
      <section class="panel" hidden={activeView !== 'kelola-santri'}><h2>Pindahkan santri</h2><p class="muted">Kelas sebelumnya berakhir sehari sebelum tanggal perpindahan; riwayat tetap tersimpan.</p><form use:protectForm id="student-transfer" onsubmit={(event) => changeStudent(event, true)}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'student-transfer'}><div class="form-grid"><label>Santri<select name="studentId" required><option value="">Pilih santri</option>{#each students as student}<option value={student.id}>{student.name} - {student.nis}</option>{/each}</select></label><label>Kelas tujuan<select name="classId" required><option value="">Pilih kelas</option>{#each classes as cls}<option value={cls.id}>{cls.name}</option>{/each}</select></label><label>Tanggal mulai<input name="startsOn" type="date" required/></label></div><div class="form-actions"><button class="primary" disabled={busy || !students.length || !classes.length}>Pindahkan</button></div></fieldset>{@render actionFeedback('student-transfer')}</form></section>
      <section class="panel" id="student-history-import" hidden={activeView !== 'kelola-santri'}><details class="workspace-import"><summary>Impor riwayat presensi santri</summary><p class="muted">Pilih berkas XLSX, kelas dan tab sumber. Tahun sumber 2026. Tanda titik berarti hadir; sel kosong tidak diimpor. Nama santri dan nilai KLS harus cocok persis dengan data kelas; periksa penempatan pada tanggal pertemuan. Data capaian dan kelancaran tetap kosong.</p><div class="form-grid"><label>Berkas XLSX<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onchange={selectHistory} disabled={historyBusy}/></label><label>Kelas<select bind:value={historyClass} onchange={changeHistoryContext} disabled={historyBusy}><option value="">Pilih kelas</option>{#each classes as cls}<option value={cls.id}>{cls.name}</option>{/each}</select></label><label>Nama tab<input bind:value={historySheet} oninput={changeHistoryContext} placeholder="Contoh: Angk. 1" disabled={historyBusy}/></label></div><div class="form-actions"><button class="outline" disabled={historyBusy || !historyFile || !historyClass || !historySheet} onclick={() => runHistory(false)}>Periksa pratinjau</button></div>{#if historyPreview}<h3>Pratinjau {historyPreview.sheet} ? {historyPreview.className}</h3><p>{historyPreview.entries.length} catatan; {historyPreview.issues.length} masalah. Periksa seluruh data sebelum menyimpan.</p>{#if historyPreview.issues.length}<ul>{#each historyPreview.issues as issue}<li>{issue}</li>{/each}</ul>{/if}<p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Pratinjau riwayat presensi" tabindex="0"><table><thead><tr><th>Tanggal</th><th>NIS</th><th>Santri</th><th>Kehadiran</th></tr></thead><tbody>{#each historyPreview.entries as item}<tr><td>{item.date}</td><td>{item.nis}</td><td>{item.name}</td><td>{item.attendance}</td></tr>{/each}</tbody></table></div><div class="form-actions"><button class="primary" disabled={historyBusy || historyPreview.issues.length > 0 || historyPreview.entries.length === 0} onclick={() => runHistory(true)}>Simpan riwayat yang diperiksa</button></div>{/if}</details><div class="import-feedback" role={historyError || historyPreview?.issues.length ? 'alert' : 'status'} aria-atomic="true">{historyBusy ? 'Sedang memproses impor...' : historyMessage || (historyPreview ? 'Pratinjau tersedia. Buka bagian impor untuk memeriksa data sebelum menyimpan.' : '')}</div></section>
      <section class="panel" id="student-csv" hidden={activeView !== 'kelola-santri'}><details class="workspace-import"><summary>Impor santri</summary><p class="muted">CSV UTF-8 dengan header NIS,Nama,Kelas; kosongkan NIS untuk ID sementara. Nama kelas harus sama persis dengan kelas yang ada. Maksimal 500 santri dan 200 KB. Semua santri baru akan berstatus aktif.</p><form onsubmit={submitImport}><div class="form-grid"><label>Berkas CSV<input type="file" accept=".csv,text/csv" onchange={selectImport} disabled={busy}/></label><label>Tanggal mulai kelas<input type="date" bind:value={importDate} disabled={busy} onchange={() => { importConfirmed = false; importMessage = ''; }} required/></label></div>{#if importCsv}<p>{importPreview.valid.length} baris siap diperiksa.</p>{#if importIssues.length}<ul>{#each importIssues as issue}<li>{issue}</li>{/each}</ul>{:else}<p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Pratinjau impor santri" tabindex="0"><table><thead><tr><th>NIS</th><th>Nama</th><th>Kelas</th></tr></thead><tbody>{#each importPreview.valid as row}<tr><td>{row.id || 'ID sementara akan dibuat'}</td><td>{row.name}</td><td>{row.className}</td></tr>{/each}</tbody></table></div><label class="import-confirmation"><input type="checkbox" bind:checked={importConfirmed} disabled={busy}/><span>Saya telah memeriksa identitas, kelas, tanggal mulai, dan status aktif.</span></label>{/if}{/if}<div class="form-actions"><button class="primary" disabled={busy || !importCsv || !importPreview.valid.length || importPreview.valid.length > 500 || importIssues.length > 0 || !importConfirmed}>Impor santri</button></div></form></details>{@render reloadFeedback('master')}<div class="import-feedback" role={importError || (importCsv && importIssues.length) ? 'alert' : 'status'} aria-atomic="true">{busy && feedbackTarget === 'student-csv' ? 'Sedang memproses impor...' : importMessage || (importCsv ? 'Pratinjau tersedia. Buka bagian impor untuk memeriksa data sebelum menyimpan.' : '')}</div></section>
      <section class="panel" id="akun-akses" hidden={activeView !== 'akun'}><h2>Tambah akun guru atau wali</h2><p class="muted">Kata sandi awal minimal 12 karakter. Admin dapat mengatur ulang kata sandi guru dan wali.</p><form use:protectForm id="account-create" onsubmit={(event) => write(event, '/api/accounts')}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'account-create'}><div class="form-grid"><label>Nama<input name="name" maxlength="150" required/></label><label>Email<input name="email" type="email" maxlength="254" required/></label><label>Peran<select name="role"><option value="guru">Guru</option><option value="wali">Wali santri</option></select></label><label>Kata sandi awal<input name="password" type="password" minlength="12" maxlength="128" autocomplete="new-password" required/></label></div><div class="form-actions"><button class="primary" disabled={busy}>Buat akun</button></div></fieldset>{@render actionFeedback('account-create')}</form></section>
      <section class="panel" hidden={activeView !== 'akun'}><h2>Status akun</h2><p class="muted">Menonaktifkan akun mengakhiri sesi aktif; penugasan dan riwayat tetap tersimpan.</p><p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Status akun" tabindex="0"><table><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{#each accounts as account}<tr><td>{account.name}</td><td>{account.email}</td><td>{account.role}</td><td>{account.enabled ? 'Aktif' : 'Nonaktif'}</td><td>{#if account.role !== 'admin'}<button class="outline" disabled={busy} onclick={() => setStatus(account)}>{account.enabled ? 'Nonaktifkan' : 'Aktifkan'}</button>{/if}</td></tr>{/each}</tbody></table></div>{@render actionFeedback('account-status')}</section>
      <section class="panel" hidden={activeView !== 'akun'}><h2>Atur ulang kata sandi guru atau wali</h2><p class="muted">Pastikan identitas pengguna terlebih dahulu. Seluruh sesi akun tersebut akan berakhir; sampaikan kata sandi secara aman.</p><form use:protectForm id="account-password" onsubmit={resetPassword}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'account-password'}><div class="form-grid"><label>Akun<select name="accountId" required><option value="">Pilih akun</option>{#each accounts.filter(account => account.role === 'guru' || account.role === 'wali') as account}<option value={account.id}>{account.name} - {account.email}</option>{/each}</select></label><label>Kata sandi baru<input name="password" type="password" minlength="12" maxlength="128" autocomplete="new-password" required/></label></div><div class="form-actions"><button class="primary" disabled={busy || !accounts.some(account => account.role === 'guru' || account.role === 'wali')}>Atur ulang</button></div></fieldset>{@render actionFeedback('account-password')}</form></section>
      <section class="panel" hidden={activeView !== 'akun'}><h2>Penugasan dan hubungan wali</h2><p class="muted">Hubungkan akun guru dengan kelas atau akun wali dengan santri yang telah diverifikasi.</p><form use:protectForm id="access-links" onsubmit={(event) => write(event, '/api/access-links')}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'access-links'}><div class="form-grid"><label>Jenis<select name="role" bind:value={linkRole}><option value="guru">Guru ke kelas</option><option value="wali">Wali ke santri</option></select></label><label>Akun<select name="userId" required><option value="">Pilih akun</option>{#each availableAccounts as account}<option value={account.id}>{account.name} - {account.email}</option>{/each}</select></label><label>{linkRole === 'guru' ? 'Kelas' : 'Santri'}<select name="targetId" required><option value="">Pilih tujuan</option>{#each targets as target}<option value={target.id}>{target.name}</option>{/each}</select></label></div><div class="form-actions"><button class="primary" disabled={busy || !availableAccounts.length || !targets.length}>Hubungkan</button></div></fieldset></form><p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Daftar hubungan akses" tabindex="0"><table><thead><tr><th>Akun</th><th>Peran</th><th>Kelas atau santri</th><th>Aksi</th></tr></thead><tbody>{#each links as link}<tr><td>{link.userName}</td><td>{link.role}</td><td>{link.targetName}</td><td><button class="outline" disabled={busy} onclick={() => unlink(link)}>Cabut akses</button></td></tr>{:else}<tr><td colspan="4" class="empty">Belum ada hubungan akses.</td></tr>{/each}</tbody></table></div>{@render actionFeedback('access-links')}</section>
      <section class="panel" id="audit" hidden={activeView !== 'audit'}><div class="panel-head"><div><h2>Riwayat audit</h2><p>Perubahan penting dan pelakunya; kata sandi tidak ditampilkan.</p></div><button class="outline" disabled={auditBusy || auditDetailBusy} onclick={() => loadAudit()}>{auditBusy ? 'Memuat...' : 'Muat audit'}</button></div>{#if auditError}<p role="alert">{auditError} {audit ? 'Hasil terakhir masih ditampilkan.' : ''}</p>{/if}{#if auditBusy}<p role="status">Memuat riwayat audit...</p>{:else if !audit && !auditError}<p class="workspace-hint">Pilih Muat audit untuk melihat riwayat perubahan.</p>{/if}{#if audit}<p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Riwayat audit" tabindex="0"><table><thead><tr><th>Waktu</th><th>Pelaku</th><th>Modul</th><th>Tindakan</th><th>Subjek</th><th>Aksi</th></tr></thead><tbody>{#each audit.items as item}<tr><td>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.created_at))}</td><td>{item.actorName}</td><td>{item.category}</td><td>{auditAction(item.action)}{#if item.correctionReason}<small class="under">Alasan: {item.correctionReason}</small>{/if}</td><td>{item.target}</td><td>{#if item.category === 'pembelajaran' && item.action === 'corrected'}<button class="outline" disabled={auditBusy || auditDetailBusy} onclick={() => loadAuditDetail(item.id)} aria-label={`Lihat perubahan ${item.target}`}>Lihat perubahan</button>{/if}</td></tr>{:else}<tr><td colspan="6" class="empty">Belum ada catatan audit.</td></tr>{/each}</tbody></table></div>{#if auditDetailBusy}<p role="status">Memuat detail koreksi...</p>{/if}{#if auditDetailError}<p role="alert">{auditDetailError}</p>{/if}{#if auditDetail}<div class="annual-summary"><h3>Detail koreksi: {auditDetail.className} - {auditDetail.date}, pertemuan {auditDetail.number}</h3><p class="muted">Oleh {auditDetail.actorName} pada {new Intl.DateTimeFormat('id-ID', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(auditDetail.createdAt))}. Alasan: {auditDetail.reason}</p>{#each auditDetail.changes as change}<h4>{change.name} - {change.nis}</h4><p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label={`Perubahan ${change.name}`} tabindex="0"><table><thead><tr><th>Bagian</th><th>Sebelum</th><th>Sesudah</th></tr></thead><tbody>{#each change.fields as field}<tr><td>{field.field}</td><td class="audit-value">{field.before ?? '-'}</td><td class="audit-value">{field.after ?? '-'}</td></tr>{/each}</tbody></table></div>{:else}<p>Tidak ada nilai yang berubah.</p>{/each}<div class="form-actions"><button class="outline" onclick={() => auditDetail = null}>Tutup detail</button></div></div>{/if}<div class="form-actions"><button class="outline" disabled={auditBusy || auditDetailBusy || audit.offset === 0} onclick={() => audit && loadAudit(Math.max(0, audit.offset - audit.limit))}>Sebelumnya</button><button class="outline" disabled={auditBusy || auditDetailBusy || !audit.hasMore} onclick={() => audit && loadAudit(audit.offset + audit.limit)}>Berikutnya</button></div>{/if}</section>
    {/if}
    <section class="panel" hidden={activeView !== 'kelas'}><div class="panel-head"><h2>Kelas yang dapat diakses</h2><span class="result-count">{classes.length} kelas</span></div>{#if classes.length}<ul class="workspace-list">{#each classes as cls}<li><School size={20} aria-hidden="true"/><span>{cls.name}</span></li>{/each}</ul>{:else}<div class="workspace-empty"><School size={28} aria-hidden="true"/><h3>Belum ada kelas dalam cakupan akses Anda</h3><p>{data.role === 'admin' ? 'Gunakan formulir Tambah kelas untuk memulai.' : 'Hubungi pengelola untuk memeriksa penugasan kelas Anda.'}</p></div>{/if}</section>
    <section class="panel" id="santri-terakses" hidden={activeView !== 'santri'}>
      <div class="panel-head"><div><h2>Santri yang dapat diakses</h2><p>Daftar ini mengikuti hubungan akses akun Anda.</p></div>{#if data.role === 'admin'}<a class="outline" href="#data-santri" onclick={(event) => navigateView(event)}>Kelola data santri</a>{/if}</div>
      {#if students.length}
        <div class="workspace-filters" role="search" aria-label="Cari dan saring santri">
          <label>Cari santri<input type="search" bind:value={studentSearch} placeholder="Nama atau NIS"/></label>
          <label>Kelas<select bind:value={studentClass}><option value="">Semua kelas</option>{#each studentClassNames as name}<option value={name}>{name}</option>{/each}</select></label>
          <label>Status<select bind:value={studentStatus}><option value="">Semua status</option><option value="true">Aktif</option><option value="false">Nonaktif</option></select></label>
          <button class="outline" onclick={resetStudentFilters} disabled={!studentSearch && !studentClass && !studentStatus}>Reset filter</button>
        </div>
        <p class="result-count" role="status">{filteredStudents.length} dari {students.length} santri dalam cakupan akses Anda</p>
        {#if filteredStudents.length}
          <p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) -->
          <div class="table-wrap" role="region" aria-label="Daftar santri yang dapat diakses" tabindex="0"><table><thead><tr><th>NIS</th><th>Nama</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{#each filteredStudents as student}<tr><td>{student.nis}{#if student.nisTemporary}<small class="under">ID sementara</small>{/if}</td><td>{student.name}</td><td>{student.className ?? 'Belum ada kelas'}</td><td><span class="workspace-status" class:inactive={!student.active}>{student.active ? 'Aktif' : 'Nonaktif'}</span></td><td><button class="outline" onclick={() => showProgress(student)} disabled={progressLoading} aria-label={`Lihat riwayat ${student.name}`}>Lihat riwayat</button></td></tr>{/each}</tbody></table></div>
        {:else}<div class="workspace-empty"><Users size={28} aria-hidden="true"/><h3>Tidak ada santri yang cocok</h3><p>Periksa nama atau NIS, atau reset filter untuk melihat daftar semula.</p><button class="outline" onclick={resetStudentFilters}>Reset filter</button></div>{/if}
      {:else}<div class="workspace-empty"><Users size={28} aria-hidden="true"/><h3>Belum ada santri dalam cakupan akses Anda</h3>{#if data.role === 'admin'}<p>Tambahkan data santri melalui menu pengelolaan. Pastikan kelas sudah tersedia.</p><a class="primary" href="#data-santri" onclick={(event) => navigateView(event)}>Buka pengelolaan santri</a>{:else}<p>{data.role === 'guru' ? 'Hubungi pengelola untuk memeriksa penugasan kelas dan penempatan santri.' : 'Hubungi pengelola untuk memeriksa hubungan akun Anda dengan santri.'}</p>{/if}</div>{/if}
    </section>
    {#if progressName}<section class="panel" id="student-history" tabindex="-1" aria-label="Riwayat pembelajaran santri" hidden={activeView !== 'santri'}><h2>Riwayat {progressName}</h2><p class="muted">Hanya pertemuan yang sudah dikirim dan berada dalam cakupan akses yang ditampilkan.</p>{#if progressLoading}<p role="status">Memuat riwayat...</p>{:else if progressError}<p role="alert">{progressError}</p>{:else}<div class="form-grid"><label>Periode<select bind:value={progressPeriod}><option>Semua</option><option>Harian</option><option>Pekanan</option><option>Bulanan</option><option>Tahunan</option></select></label>{#if progressPeriod !== 'Semua'}<label>Tanggal acuan<input type="date" bind:value={progressDate}/></label>{/if}</div>{#if progressPeriod !== 'Semua' && !progressDate}<p class="muted">Pilih tanggal acuan. Pekanan menggunakan Senin sampai Minggu.</p>{:else}<div class="report-stats"><div><span>Hadir</span><strong>{progressSummary.present}</strong></div><div><span>Izin</span><strong>{visibleProgress.filter(item => item.attendance === 'Izin').length}</strong></div><div><span>Sakit</span><strong>{visibleProgress.filter(item => item.attendance === 'Sakit').length}</strong></div><div><span>Alpa</span><strong>{visibleProgress.filter(item => item.attendance === 'Alpa').length}</strong></div><div><span>Kehadiran</span><strong>{progressSummary.attendancePercent === null ? '-' : `${progressSummary.attendancePercent}%`}</strong></div></div><p class="muted">Kehadiran = hadir dibagi seluruh catatan Hadir, Izin, Sakit, dan Alpa; dibulatkan ke bilangan bulat.</p><div class="form-actions"><DownloadLink href={`/api/progress/export?${new URLSearchParams({ studentId: progressStudentId, period: progressPeriod, date: progressDate, format: 'csv' })}`} label="Unduh CSV santri"/><DownloadLink href={`/api/progress/export?${new URLSearchParams({ studentId: progressStudentId, period: progressPeriod, date: progressDate, format: 'excel' })}`} label="Unduh Excel santri"/><a class="outline" target="_blank" rel="noopener" href={`/perkembangan/${encodeURIComponent(progressStudentId)}?${new URLSearchParams({ period: progressPeriod, date: progressDate })}`}>Cetak / simpan PDF santri</a></div>{#if progressPeriod === 'Tahunan'}<h3>Ringkasan bulanan tahun {progressDate.slice(0, 4)}</h3><p class="muted">Tahun kalender; tanda - berarti belum ada penyebut untuk persentase. Kelancaran dihitung dari catatan hadir yang dinilai.</p><div class="trend-list student-trend" aria-label="Grafik perkembangan bulanan santri">{#each monthlySummary as row}<div class="trend-row"><span>{row.month}</span><div class="trend-bars"><div class="trend-line"><span>Kehadiran</span><div class="trend-track"><div class="trend-fill" style:width={`${row.attendancePercent ?? 0}%`}></div></div><strong>{row.attendancePercent === null ? '-' : `${row.attendancePercent}%`}</strong></div><div class="trend-line"><span>Kelancaran</span><div class="trend-track"><div class="trend-fill fluency" style:width={`${row.fluencyPercent ?? 0}%`}></div></div><strong>{row.fluencyPercent === null ? '-' : `${row.fluencyPercent}%`}</strong></div></div><small>{row.records} catatan</small></div>{/each}</div><p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Ringkasan bulanan santri" tabindex="0"><table><thead><tr><th>Bulan</th><th>Catatan</th><th>Hadir</th><th>Izin</th><th>Sakit</th><th>Alpa</th><th>Kehadiran</th><th>Kelancaran</th></tr></thead><tbody>{#each monthlySummary as row}<tr><td>{row.month}</td><td>{row.records}</td><td>{row.hadir}</td><td>{row.izin}</td><td>{row.sakit}</td><td>{row.alpa}</td><td>{row.attendancePercent === null ? '-' : `${row.attendancePercent}%`}</td><td>{row.fluencyPercent === null ? '-' : `${row.fluencyPercent}%`}</td></tr>{/each}</tbody></table></div>{/if}<p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Riwayat pembelajaran" tabindex="0"><table><thead><tr><th>Tanggal</th><th>Pertemuan</th><th>Kelas</th><th>Kehadiran</th><th>Capaian</th><th>Kelancaran</th><th>Catatan</th></tr></thead><tbody>{#each visibleProgress as item}<tr><td>{item.date}</td><td>{item.number}</td><td>{item.className}</td><td>{item.attendance ?? '-'}</td><td>{item.attendance === 'Hadir' && item.jilid && item.page ? `Jilid ${item.jilid}, hal. ${item.page}` : '-'}</td><td>{item.attendance === 'Hadir' ? item.fluency ?? '-' : '-'}</td><td>{item.note ?? '-'}</td></tr>{:else}<tr><td colspan="7" class="empty">Belum ada pertemuan terkirim pada periode ini.</td></tr>{/each}</tbody></table></div>{/if}{/if}</section>{/if}
    <section class="panel" id="rapor-semester" hidden={activeView !== 'rapor'}><h2>Rapor semester</h2><p class="muted">Rapor menggunakan 17 komponen berbobot sama. Wali hanya melihat rapor yang telah disahkan.</p>
        {#if data.role !== 'wali'}<ReportClassWorkspace bind:this={matrixWorkspace} revision={matrixRevision} {classes} {periods} {request} {confirmDiscard} onchange={(dirty, pending) => { matrixDirty = dirty; matrixBusy = pending; }} onopen={openMatrixCard}/>{/if}
      {#if cardBusy}<p role="status">Memproses rapor...</p>{/if}{#if cardDirty}<p class="workspace-hint">Ada perubahan rapor yang belum disimpan.</p>{/if}{@render errorSummary('card')}{@render reloadFeedback('card')}{#if cardMessage}<div id="card-feedback" tabindex="-1" class="notice" role={cardError ? 'alert' : 'status'}>{cardMessage}{#if cardError && card}<button class="outline" disabled={cardBusy} onclick={() => reloadRecord('card')}>Muat ulang data terbaru</button>{/if}</div>{/if}
      <label class="field-label">Santri<select bind:value={cardStudent} onchange={switchCardStudent} disabled={cardBusy}><option value="">Pilih santri</option>{#each students as student}<option value={student.id}>{student.name} - {student.nis}</option>{/each}</select></label>
      {#if cardStudent}
        {#if data.role === 'admin' || data.role === 'guru'}<form onsubmit={createCard}><div class="form-grid"><label>Periode semester<select bind:value={cardPeriod} required disabled={cardBusy}><option value="">Pilih periode</option>{#each periods as period}<option value={period.id}>{period.schoolYear} - Semester {period.semester} ({period.startsOn} sampai {period.endsOn})</option>{/each}</select></label></div>{#if !periods.length}<p class="muted">Admin perlu membuat periode semester terlebih dahulu.</p>{/if}<div class="form-actions"><button class="outline" disabled={cardBusy || !periods.length}>Buat draf rapor</button></div></form>{/if}
        <label class="field-label">Buka rapor<select value={card?.id ?? ''} onchange={openCard} disabled={cardBusy}><option value="">Pilih rapor</option>{#each cards as item}<option value={item.id}>{item.schoolYear} - Semester {item.semester} - Versi {item.revision} - {cardStateLabel(item.state)}</option>{/each}</select></label>
      {/if}
      {#if card}<div class="annual-summary"><h3 tabindex="-1">{card.studentName} - {card.schoolYear} - Semester {card.semester} - Versi {card.revision}</h3><p class="muted">Periode {card.periodStart} sampai {card.periodEnd}; kelas {card.className}; status <span class="workspace-status" data-state={card.state}>{cardStateLabel(card.state)}</span>.</p>{#if card.returnReason}<p class="notice">Alasan pengembalian: {card.returnReason}</p>{/if}
        {#if (card.state === 'draft' || card.state === 'returned') && data.role !== 'wali'}<p class="muted">Simpan perubahan sebelum mengajukan. Semua 17 nilai wajib diisi.</p><div class="form-actions report-actions"><button class="outline" disabled={cardBusy} onclick={saveCard}>Simpan draf</button><button class="primary" disabled={cardBusy || cardDirty} onclick={() => actOnCard('submit')}>Ajukan rapor</button></div>{/if}
        {#if card.state === 'submitted' && data.role === 'admin'}<label class="field-label">Alasan pengembalian<input bind:value={cardReason} disabled={cardBusy} maxlength="1000" placeholder="Isi jika dikembalikan"/></label><div class="form-actions report-actions"><button class="outline" disabled={cardBusy || !cardReason.trim()} onclick={() => actOnCard('return')}>Kembalikan</button><button class="primary" disabled={cardBusy} onclick={() => actOnCard('approve')}>Sahkan rapor</button></div>{/if}
        {#if card.state === 'approved'}<div class="form-actions report-actions"><a class="outline" href={`/rapor/${encodeURIComponent(card.id)}`}>Cetak / simpan PDF</a>{#if data.role !== 'wali'}<button class="outline" disabled={cardBusy} onclick={() => actOnCard('revise')}>Buat revisi</button>{/if}</div>{/if}
        <fieldset class="lesson-fields" disabled={cardBusy || (card.state !== 'draft' && card.state !== 'returned') || data.role === 'wali'} oninput={() => { cardDirty = true; if (!cardError && !reloadNeeded.card) cardMessage = ''; }} onchange={() => { cardDirty = true; if (!cardError && !reloadNeeded.card) cardMessage = ''; }}><div class="report-score-groups">{#each [...new Set(card.components.map(component => component.group))] as group, index}<section class="report-score-group" aria-labelledby={`score-group-${index}`}><h4 id={`score-group-${index}`}>{group}<span>{card.components.filter(component => component.group === group).length} komponen</span></h4><div class="score-list">{#each card.components.filter(component => component.group === group) as component}<label><span>{component.label}</span><input type="number" min="0" max="100" step="0.01" bind:value={cardScores[component.id]} id={`card-${component.id}`} aria-invalid={!!fieldErrors[`card-${component.id}`]} aria-describedby={fieldErrors[`card-${component.id}`] ? `card-${component.id}-error` : undefined} oninput={clearFieldError} aria-label={`Nilai ${component.label}`}/>{@render fieldError(`card-${component.id}`)}</label>{/each}</div></section>{/each}</div><label class="field-label">Jilid (opsional)<input bind:value={cardJilid} maxlength="50"/></label><label class="field-label">Capaian hafalan<textarea bind:value={cardMemorization} maxlength="2000"></textarea></label><label class="field-label">Nasihat wali kelas<textarea bind:value={cardAdvice} maxlength="2000"></textarea></label></fieldset>
        {#if card.averageTenths !== null}<dl class="report-result-summary"><div><dt>Rata-rata nilai</dt><dd>{formatScore(card.averageTenths / 10,1)}</dd></div><div><dt>Predikat</dt><dd>{card.grade}</dd></div></dl>{/if}
        {#if card.attendance}<p class="muted">Kehadiran saat pengesahan: {card.attendance.hadir} hadir, {card.attendance.izin} izin, {card.attendance.sakit} sakit, {card.attendance.alpa} alpa; {card.attendance.percent === null ? '-' : `${card.attendance.percent}%`}. Mencakup seluruh kelas selama periode.</p>{/if}
      </div>{/if}
      {#if cardStudent}<ReportHistory {cards} disabled={cardBusy} onopen={(id)=>openMatrixCard(cardStudent,id)}/>{/if}
    </section>
    {#if data.role === 'admin' || data.role === 'guru'}
      <section class="panel" id="presensi-guru" hidden={activeView !== 'presensi'}><h2>Presensi dan jam amal guru</h2><p class="muted">H dihitung terpisah; sesi, EV, dan TB dihitung satu per centang. Tidak dicentang tidak otomatis berarti tidak hadir. Arti kode dan penilaian resmi belum ditetapkan.</p>
        {#if teacherBusy}<p role="status">Memproses presensi...</p>{/if}{#if teacherDirty}<p class="workspace-hint">Ada perubahan presensi yang belum disimpan.</p>{/if}{@render reloadFeedback('teacher')}{#if teacherMessage}<div id="teacher-feedback" tabindex="-1" class="notice" role={teacherError ? 'alert' : 'status'}>{teacherMessage}</div>{/if}
        <form class="workspace-toolbar" onsubmit={loadTeacherAttendance}><div class="form-grid">{#if data.role === 'admin'}<label>Guru<select bind:value={attendanceTeacher} required disabled={teacherBusy}><option value="">Pilih guru</option>{#each accounts.filter(account => account.role === 'guru') as account}<option value={account.id}>{account.name} - {account.email}</option>{/each}</select></label>{/if}<label>Tanggal<input type="date" bind:value={attendanceDate} required disabled={teacherBusy}/></label></div><div class="form-actions"><button class="outline" disabled={teacherBusy}>{teacherBusy ? 'Memuat...' : 'Muat presensi'}</button></div></form>
        {#if teacherReport}<p class="muted">Catatan dimuat untuk {accounts.find(account => account.id === teacherReport?.teacherId)?.name ?? data.name} pada {teacherReport.date}. {teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate ? 'Pilihan berubah; muat kembali untuk melihat data yang dipilih.' : ''} {teacherReport.current ? 'Data tersimpan tersedia.' : 'Belum ada catatan pada tanggal ini.'}</p><fieldset class="teacher-checks" disabled={data.role !== 'admin' || teacherBusy || teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate} oninput={() => { teacherDirty = true; if (!teacherError && !reloadNeeded.teacher) teacherMessage = ''; }} onchange={() => { teacherDirty = true; if (!teacherError && !reloadNeeded.teacher) teacherMessage = ''; }}><legend>{data.role === 'admin' ? 'Centang kegiatan' : 'Kegiatan tercatat'}</legend><div>{#each [{ key: 'h', label: 'H' }, { key: 'session1', label: 'Sesi 1' }, { key: 'session2', label: 'Sesi 2' }, { key: 'session3', label: 'Sesi 3' }, { key: 'ev', label: 'EV' }, { key: 'tb', label: 'TB' }] as item}<label>{item.label}<select bind:value={teacherForm[item.key as 'h' | 'session1' | 'session2' | 'session3' | 'ev' | 'tb']}><option value={null}>Belum dicatat</option><option value={true}>Ya</option><option value={false}>Tidak</option></select></label>{/each}</div><div class="form-grid"><label>Jam datang (opsional)<input type="time" bind:value={teacherForm.arrival}/></label><label>Jam pulang (opsional)<input type="time" bind:value={teacherForm.departure}/></label></div><label class="field-label">Keterangan (opsional)<textarea bind:value={teacherForm.note} maxlength="1000"></textarea></label></fieldset>{#if data.role === 'admin'}<div class="form-actions"><button class="primary" disabled={teacherBusy || teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate} onclick={saveTeacherAttendance}>Simpan presensi</button></div>{/if}
          {#if teacherReport.schedules.length}<h3>Riwayat jadwal yang diimpor</h3><p class="muted">Jadwal berikut adalah salinan sumber, tanpa tanggal berlaku yang ditetapkan; tidak dihitung sebagai jam aktual.</p>{#each teacherReport.schedules as schedule}<p><strong>{schedule.sourceLabel}</strong> - diimpor {new Intl.DateTimeFormat('id-ID', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(schedule.createdAt))}</p><p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Jadwal guru" tabindex="0"><table><thead><tr><th>Hari</th><th>Datang</th><th>Pulang</th></tr></thead><tbody>{#each schedule.entries as entry}<tr><td>{entry.weekday}</td><td>{entry.arrival ?? '-'}</td><td>{entry.departure ?? '-'}</td></tr>{/each}</tbody></table></div>{/each}{/if}<h3>Rekap bulan {teacherReport.date.slice(0, 7)}</h3><p class="muted">{teacherReport.monthCount} tanggal tercatat.</p><div class="report-stats"><div><span>H</span><strong>{teacherReport.summary.h}</strong></div><div><span>Sesi 1</span><strong>{teacherReport.summary.session1}</strong></div><div><span>Sesi 2</span><strong>{teacherReport.summary.session2}</strong></div><div><span>Sesi 3</span><strong>{teacherReport.summary.session3}</strong></div><div><span>EV</span><strong>{teacherReport.summary.ev}</strong></div><div><span>TB</span><strong>{teacherReport.summary.tb}</strong></div><div><span>Total kegiatan</span><strong>{teacherReport.summary.activities}</strong></div></div><p class="muted">Jam tercatat pekan pilihan (Senin sampai Minggu): {minutes(teacherReport.weeklyMinutes)}. Estimasi empat minggu: {minutes(teacherReport.estimatedFourWeeksMinutes)}; bukan total aktual bulanan.</p>
        {/if}
      </section>
      {#if data.role === 'admin'}
      <section class="panel" id="teacher-history-import" hidden={activeView !== 'presensi'}><details class="workspace-import"><summary>Impor riwayat guru</summary><p class="muted">Pilih workbook, akun guru, dan blok sumber. Presensi memakai tab bulanan dan baris yang berisi label Nama; jadwal memakai tab JAM AMAL, baris header Hari dan nomor kolomnya (A = 1, B = 2). Periksa identitas sumber dan akun tujuan pada pratinjau.</p><div class="form-grid"><label>Berkas XLSX<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onchange={selectTeacherHistory} disabled={teacherHistoryBusy}/></label><label>Guru tujuan<select bind:value={teacherHistoryTeacher} onchange={changeTeacherHistoryContext} disabled={teacherHistoryBusy}><option value="">Pilih guru</option>{#each accounts.filter(account => account.role === 'guru') as account}<option value={account.id}>{account.name} - {account.email}</option>{/each}</select></label><label>Jenis<select bind:value={teacherHistoryKind} onchange={changeTeacherHistoryContext} disabled={teacherHistoryBusy}><option value="attendance">Presensi bulanan</option><option value="schedule">Jadwal mingguan</option></select></label>{#if teacherHistoryKind === 'attendance'}<label>Tab bulanan<input bind:value={teacherHistorySheet} oninput={changeTeacherHistoryContext} placeholder="Contoh: NOV.26" disabled={teacherHistoryBusy}/></label>{:else}<label>Nomor kolom Hari<input type="number" min="1" max="23" bind:value={teacherHistoryColumn} oninput={changeTeacherHistoryContext} disabled={teacherHistoryBusy}/></label>{/if}<label>Nomor baris blok<input type="number" min="2" max="2000" bind:value={teacherHistoryRow} oninput={changeTeacherHistoryContext} disabled={teacherHistoryBusy}/></label></div><div class="form-actions"><button class="outline" disabled={teacherHistoryBusy || !teacherHistoryFile || !teacherHistoryTeacher} onclick={() => runTeacherHistory(false)}>Periksa pratinjau guru</button></div>{#if teacherHistoryPreview}<h3>Pratinjau riwayat guru</h3><p>Sumber: <strong>{teacherHistoryPreview.sourceName}</strong><br/>Akun tujuan: <strong>{teacherHistoryPreview.teacherName}</strong></p><p>{teacherHistoryPreview.entries.length} catatan; {teacherHistoryPreview.issues.length} masalah. Jadwal hanya disimpan sebagai jadwal, bukan jam aktual.</p>{#if teacherHistoryPreview.issues.length}<ul>{#each teacherHistoryPreview.issues as issue}<li>{issue}</li>{/each}</ul>{/if}<p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Pratinjau riwayat guru" tabindex="0"><table><thead>{#if teacherHistoryPreview.kind === 'attendance'}<tr><th>Tanggal</th><th>H</th><th>Sesi 1</th><th>Sesi 2</th><th>Sesi 3</th><th>EV</th><th>TB</th><th>Keterangan</th></tr>{:else}<tr><th>Hari</th><th>Datang</th><th>Pulang</th></tr>{/if}</thead><tbody>{#each teacherHistoryPreview.entries as item}{#if teacherHistoryPreview.kind === 'attendance'}<tr><td>{item.date}</td><td>{flagLabel(item.h)}</td><td>{flagLabel(item.session1)}</td><td>{flagLabel(item.session2)}</td><td>{flagLabel(item.session3)}</td><td>{flagLabel(item.ev)}</td><td>{flagLabel(item.tb)}</td><td class="audit-value">{item.note ?? '-'}</td></tr>{:else}<tr><td>{item.weekday}</td><td>{item.arrival ?? '-'}</td><td>{item.departure ?? '-'}</td></tr>{/if}{/each}</tbody></table></div><label class="import-confirmation"><input type="checkbox" bind:checked={teacherHistoryConfirmed} disabled={teacherHistoryBusy}/><span>Saya telah memeriksa identitas guru, jenis, dan seluruh catatan sumber.</span></label><div class="form-actions"><button class="primary" disabled={teacherHistoryBusy || !teacherHistoryConfirmed || teacherHistoryPreview.issues.length > 0 || !teacherHistoryPreview.entries.length} onclick={() => runTeacherHistory(true)}>Simpan riwayat guru</button></div>{/if}</details><div class="import-feedback" role={teacherHistoryError || teacherHistoryPreview?.issues.length ? 'alert' : 'status'} aria-atomic="true">{teacherHistoryBusy ? 'Sedang memproses impor...' : teacherHistoryMessage || (teacherHistoryPreview ? 'Pratinjau tersedia. Buka bagian impor untuk memeriksa data sebelum menyimpan.' : '')}</div></section>
      {/if}
      <section class="panel" id="laporan-kelas" hidden={activeView !== 'laporan'}><h2>Laporan kelas tersimpan</h2><p class="muted">Hanya pertemuan yang telah dikirim. Pekanan menggunakan Senin sampai Minggu.</p><form class="workspace-toolbar" onsubmit={requestReport}><div class="form-grid"><label>Kelas<select bind:value={reportClass} required disabled={reportBusy}><option value="">Pilih kelas</option>{#each classes as cls}<option value={cls.id}>{cls.name}</option>{/each}</select></label><label>Periode<select bind:value={reportPeriod} disabled={reportBusy}><option>Harian</option><option>Pekanan</option><option>Bulanan</option><option>Tahunan</option></select></label><label>Tanggal acuan<input type="date" bind:value={reportDate} required disabled={reportBusy}/></label></div><div class="form-actions"><button class="outline" disabled={reportBusy || !classes.length}>{reportBusy ? 'Memuat...' : 'Tampilkan laporan'}</button></div></form>
        {#if reportError}<p role="alert">{reportError} {classReport ? 'Hasil terakhir masih ditampilkan; pilihan terbaru belum berhasil dimuat.' : ''}</p>{/if}{#if reportBusy}<p role="status">Memuat laporan...</p>{:else if classReport && (reportClass !== classReport.classId || reportDate !== classReport.date || reportPeriod !== classReport.period)}<p class="workspace-hint">Pilihan filter berubah. Tampilkan laporan untuk menerapkannya; hasil di bawah masih memakai pilihan sebelumnya.</p>{/if}{#if classReport}<h3>Laporan {classReport.period.toLowerCase()} - {classes.find(cls => cls.id === classReport?.classId)?.name ?? 'Kelas'} - {classReport.date}</h3><div class="report-stats"><div><span>Pertemuan</span><strong>{classReport.summary.sessions}</strong></div><div><span>Santri tercatat</span><strong>{classReport.summary.students}</strong></div><div><span>Hadir</span><strong>{classReport.summary.hadir}</strong></div><div><span>Izin</span><strong>{classReport.summary.izin}</strong></div><div><span>Sakit</span><strong>{classReport.summary.sakit}</strong></div><div><span>Alpa</span><strong>{classReport.summary.alpa}</strong></div><div><span>Kehadiran</span><strong>{classReport.summary.attendancePercent === null ? '-' : `${classReport.summary.attendancePercent}%`}</strong></div><div><span>Kelancaran</span><strong>{classReport.summary.fluencyPercent === null ? '-' : `${classReport.summary.fluencyPercent}%`}</strong></div></div><p class="muted">Hadir dibagi seluruh catatan Hadir, Izin, Sakit, dan Alpa; dibulatkan ke bilangan bulat. {classReport.summary.records} catatan.</p><p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Rincian laporan kelas" tabindex="0"><table><thead><tr><th>Tanggal</th><th>Pertemuan</th><th>Santri</th><th>Kehadiran</th><th>Capaian</th><th>Kelancaran</th></tr></thead><tbody>{#each classReport.items as item}<tr><td>{item.date}</td><td>{item.number}</td><td>{item.name}<small class="under">{item.nis}</small></td><td>{item.attendance}</td><td>{item.attendance === 'Hadir' && item.jilid && item.page ? `Jilid ${item.jilid}, hal. ${item.page}` : '-'}</td><td>{item.attendance === 'Hadir' ? item.fluency ?? '-' : '-'}</td></tr>{:else}<tr><td colspan="6" class="empty">Tidak ada catatan terkirim pada periode ini.</td></tr>{/each}</tbody></table></div><div class="form-actions"><DownloadLink href={`/api/reports/export?${new URLSearchParams({ classId: classReport.classId, date: classReport.date, period: classReport.period })}`} label="Unduh CSV"/><DownloadLink href={`/api/reports/excel?${new URLSearchParams({ classId: classReport.classId, date: classReport.date, period: classReport.period })}`} label="Unduh Excel"/><a class="outline" target="_blank" rel="noopener" href={`/laporan-kelas?${new URLSearchParams({ classId: classReport.classId, date: classReport.date, period: classReport.period })}`}>Cetak / simpan PDF kelas</a><button class="outline" disabled={reportBusy || classReport.offset === 0} onclick={() => classReport && loadClassReport(classReport.classId, classReport.date, classReport.period, Math.max(0, classReport.offset - classReport.limit))}>Sebelumnya</button><button class="outline" disabled={reportBusy || classReport.offset + classReport.limit >= classReport.summary.records} onclick={() => classReport && loadClassReport(classReport.classId, classReport.date, classReport.period, classReport.offset + classReport.limit)}>Berikutnya</button></div>{/if}
      </section>
      <section class="panel" id="pembelajaran" hidden={activeView !== 'pembelajaran'}><h2>Pembelajaran tersimpan</h2><p class="muted">Draf dapat dilengkapi sebelum dikirim. Pertemuan terkirim dapat dikoreksi dengan alasan dan tercatat dalam audit.</p>
        {#if lessonBusy}<p role="status">Memproses pembelajaran...</p>{/if}{#if lessonDirty}<p class="workspace-hint">Ada perubahan pembelajaran yang belum disimpan.</p>{/if}{@render errorSummary('lesson')}{@render reloadFeedback('lesson')}{#if lessonMessage}<div id="lesson-feedback" tabindex="-1" class="notice" role={lessonFailed ? 'alert' : 'status'}>{lessonMessage}{#if lessonFailed && lesson}<button class="outline" disabled={lessonBusy} onclick={() => reloadRecord('lesson')}>Muat ulang data terbaru</button>{/if}</div>{/if}
        <label class="field-label">Kelas<select bind:value={lessonClass} onchange={switchLessonClass} disabled={lessonBusy}><option value="">Pilih kelas</option>{#each classes as cls}<option value={cls.id}>{cls.name}</option>{/each}</select></label>
        {#if lessonClass}<form onsubmit={createLesson}><div class="form-grid"><label>Tanggal<input type="date" bind:value={lessonDate} required disabled={lessonBusy}/></label><label>Nomor pertemuan<input type="number" min="1" max="99" step="1" bind:value={lessonNumber} required disabled={lessonBusy}/></label></div><div class="form-actions"><button class="outline" disabled={lessonBusy}>Buat draf</button></div></form>
        <label class="field-label">Buka pertemuan<select value={lesson?.id ?? ''} onchange={openLesson} disabled={lessonBusy}><option value="">Pilih pertemuan</option>{#each lessons as item}<option value={item.id}>{item.date} - Pertemuan {item.number} - {item.state === 'draft' ? 'Draf' : 'Terkirim'}</option>{/each}</select></label>{/if}
        {#if lesson}<div class="annual-summary"><h3>{lesson.date} - Pertemuan {lesson.number}</h3><p class="muted">{lesson.state === 'draft' ? 'Draf belum masuk laporan.' : 'Terkirim. Koreksi memperbarui laporan berjalan; rapor yang telah disahkan tidak berubah.'} Daftar santri mengikuti penempatan pada tanggal pertemuan, termasuk santri yang kini nonaktif.</p>{#if lesson.source === 'history'}<p class="muted">Riwayat impor hanya berisi presensi yang tercatat; capaian dan kelancaran dapat kosong.</p>{/if}
          <fieldset class="lesson-fields" disabled={lessonBusy || (lesson.state !== 'draft' && !lessonCorrecting)} oninput={() => { lessonDirty = true; if (!lessonFailed && !reloadNeeded.lesson) lessonMessage = ''; }} onchange={() => { lessonDirty = true; if (!lessonFailed && !reloadNeeded.lesson) lessonMessage = ''; }}>
            <p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Catatan pembelajaran, dapat digeser ke samping" tabindex="0"><table><thead><tr><th>Santri</th><th>Kehadiran</th><th>Jilid</th><th>Halaman</th><th>Kelancaran</th><th>Catatan</th></tr></thead><tbody>{#each lesson.entries as entry}<tr><td>{entry.name}<small class="under">{entry.nis}</small></td><td><select bind:value={entry.attendance} id={`lesson-${entry.studentId}-attendance`} aria-invalid={!!fieldErrors[`lesson-${entry.studentId}-attendance`]} aria-describedby={fieldErrors[`lesson-${entry.studentId}-attendance`] ? `lesson-${entry.studentId}-attendance-error` : undefined} oninput={clearFieldError} aria-label={`Kehadiran ${entry.name}`}><option value={null}>Belum dicatat</option><option>Hadir</option><option>Izin</option><option>Sakit</option><option>Alpa</option></select>{@render fieldError(`lesson-${entry.studentId}-attendance`)}</td><td><input bind:value={entry.jilid} id={`lesson-${entry.studentId}-jilid`} aria-invalid={!!fieldErrors[`lesson-${entry.studentId}-jilid`]} aria-describedby={fieldErrors[`lesson-${entry.studentId}-jilid`] ? `lesson-${entry.studentId}-jilid-error` : undefined} oninput={clearFieldError} maxlength="50" aria-label={`Jilid ${entry.name}`}/>{@render fieldError(`lesson-${entry.studentId}-jilid`)}</td><td><input type="number" min="1" max="100000" step="1" bind:value={entry.page} id={`lesson-${entry.studentId}-page`} aria-invalid={!!fieldErrors[`lesson-${entry.studentId}-page`]} aria-describedby={fieldErrors[`lesson-${entry.studentId}-page`] ? `lesson-${entry.studentId}-page-error` : undefined} oninput={clearFieldError} aria-label={`Halaman ${entry.name}`}/>{@render fieldError(`lesson-${entry.studentId}-page`)}</td><td><select bind:value={entry.fluency} id={`lesson-${entry.studentId}-fluency`} aria-invalid={!!fieldErrors[`lesson-${entry.studentId}-fluency`]} aria-describedby={fieldErrors[`lesson-${entry.studentId}-fluency`] ? `lesson-${entry.studentId}-fluency-error` : undefined} oninput={clearFieldError} aria-label={`Kelancaran ${entry.name}`}><option value={null}>Belum dicatat</option><option>Lancar</option><option>Belum lancar</option></select>{@render fieldError(`lesson-${entry.studentId}-fluency`)}</td><td><input bind:value={entry.note} maxlength="1000" aria-label={`Catatan ${entry.name}`}/></td></tr>{/each}</tbody></table></div>
          </fieldset>{#if lesson.state === 'draft'}<div class="form-actions"><button class="outline" disabled={lessonBusy} onclick={() => saveLesson('draft')}>Simpan draf</button><button class="primary" disabled={lessonBusy} onclick={() => saveLesson('submitted')}>Kirim pertemuan</button></div>{:else if lessonCorrecting}<label class="field-label">Alasan koreksi<textarea bind:value={lessonReason} oninput={() => { lessonDirty = true; if (!lessonFailed && !reloadNeeded.lesson) lessonMessage = ''; }} minlength="3" maxlength="1000" disabled={lessonBusy}></textarea></label><div class="form-actions"><button class="outline" disabled={lessonBusy} onclick={cancelLessonCorrection}>Batalkan koreksi</button><button class="primary" disabled={lessonBusy || lessonReason.trim().length < 3} onclick={() => saveLesson('submitted')}>Simpan koreksi</button></div>{:else}<div class="form-actions"><button class="outline" disabled={lessonBusy} onclick={() => { lessonCorrecting = true; lessonMessage = ''; }}>Koreksi pertemuan</button></div>{/if}
        </div>{/if}
      </section>
    {/if}
  {/if}
</main>
  </div>
</div>
