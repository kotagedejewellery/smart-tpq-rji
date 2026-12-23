<script lang="ts">
  import { nisText } from '#lib/student-status.ts';
  import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
  import { navigating } from '$app/state';
  import { onMount, tick, untrack } from 'svelte';
  import { uiRequest, RequestError } from '#lib/ui-request.ts';
  import { PASSWORD_MAX, PASSWORD_MIN } from '#lib/password-rules.ts';
  import ExportMenu from '#lib/ExportMenu.svelte';
  import ReportClassWorkspace from '#lib/ReportClassWorkspace.svelte';
  import ReportHistory from '#lib/ReportHistory.svelte';
  import RaporDocument from '#lib/RaporDocument.svelte';
  import GuardianToday from '#lib/GuardianToday.svelte';
  import DashboardTasks, { type Monitoring, type Tasks, type TodayClass, type PendingGroup } from '#lib/DashboardTasks.svelte';
  import { formatScore } from '#lib/report-presentation.ts';
  import { calculateReport, isLegacyReport, parseReportScores } from '#lib/report-scoring.ts';
  import ConfirmationDialog from '#lib/ConfirmationDialog.svelte';
  import PasswordField from '#lib/PasswordField.svelte';
  import ClassWorkspace from '#lib/ClassWorkspace.svelte';
  import StudentWorkspace from '#lib/StudentWorkspace.svelte';
  import Pagination from '#lib/Pagination.svelte';
  import StudentDetail from '#lib/StudentDetail.svelte';
  import type { ExitReason } from '#lib/student-status.ts';
  import { pageItems } from '#lib/pagination.ts';
  import { formatDate, reportRangeLabel } from '#lib/date-format.ts';
  import DateHint from '#lib/DateHint.svelte';
  import LessonList from '#lib/LessonList.svelte';
  import GuardianOverview from '#lib/GuardianOverview.svelte';
  import TeacherMonthGrid, { type TeacherMonth } from '#lib/TeacherMonthGrid.svelte';
  import TeacherWorkSchedule, { type WorkSchedule } from '#lib/TeacherWorkSchedule.svelte';
  import TeacherRecap from '#lib/TeacherRecap.svelte';
  import TpqRecap from '#lib/TpqRecap.svelte';
  import RegistrationWorkspace from '#lib/RegistrationWorkspace.svelte';
  import ClassStandings from '#lib/ClassStandings.svelte';
  import { validationText } from '#lib/validation-messages.ts';
  import PeriodWorkspace from '#lib/PeriodWorkspace.svelte';
  import ScheduleWorkspace from '#lib/ScheduleWorkspace.svelte';
  import MudirWorkspace from '#lib/MudirWorkspace.svelte';
  import { institutionName } from '#lib/institution.ts';
  import AccountWorkspace from '#lib/AccountWorkspace.svelte';
  import TeacherWorkspace from '#lib/TeacherWorkspace.svelte';
  import TeacherProfile from '#lib/TeacherProfile.svelte';
  import ImportDialog from '#lib/ImportDialog.svelte';
  import FilePicker from '#lib/FilePicker.svelte';
  import { approvedHistory } from '#lib/report-presentation.ts';
  let confirmation: ConfirmationDialog;
  const confirmAction = (message: string, title = 'Konfirmasi tindakan', confirm = 'Lanjutkan', danger = false) => confirmation.ask({title,message,confirm,danger});
  const confirmDiscard = (message: string) => confirmation.ask({title:'Perubahan belum disimpan',message,confirm:'Tinggalkan perubahan',danger:true,cancel:'Tetap mengedit'});
  let allowedNavigation = '', discardAfterNavigation = '', navigationPrompt = false;
  let matrixWorkspace = $state<ReportClassWorkspace>();
  let classWorkspace = $state<ClassWorkspace>();
  let studentWorkspace = $state<StudentWorkspace>(), periodWorkspace = $state<PeriodWorkspace>(), accountWorkspace = $state<AccountWorkspace>();
  // Rekap TPQ loads its data only after the admin first opens it, then stays mounted.
  let rekapOpened = $state(false), registrationOpened = $state(false), registrationWorkspace = $state<RegistrationWorkspace>();
  $effect(() => { if (activeView === 'pendaftaran') registrationOpened = true; });
  $effect(() => { if (activeView === 'rekap') rekapOpened = true; });
  let teacherWorkspace = $state<TeacherWorkspace>(), myProfile = $state<TeacherProfile>(), scheduleWorkspace = $state<ScheduleWorkspace>(), mudirWorkspace = $state<MudirWorkspace>();
  let studentDetail = $state<StudentDetail<Student>>();
  // The detail panel belongs to the Santri view; leaving the view (menu, Back, hash) closes it.
  $effect(() => { if (activeView !== 'santri') studentDetail?.close(); });
  // The teacher list is read each time the view opens, so account changes made elsewhere show up.
  $effect(() => { if (activeView === 'guru' && data.role === 'admin') void teacherWorkspace?.load(); });
  $effect(() => { if (activeView === 'mudir' && data.role === 'admin' && mudirWorkspace) untrack(() => void mudirWorkspace!.load()); });
  $effect(() => { if (activeView === 'jadwal' && scheduleWorkspace) untrack(() => void scheduleWorkspace!.load()); });
  // Unsaved-input and pending-request flags reported by the record workspaces, keyed by workspace.
  const noRecords = () => ({ class: false, student: false, period: false, account: false, profile: false, teacher: false, myProfile: false, schedule: false, mudir: false, registration: false });
  let recordDirty = $state(noRecords()), recordBusy = $state(noRecords());
  const recordPending = () => Object.values(recordBusy).some(Boolean);
  let logoutPending = false;
  import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
  import Users from '@lucide/svelte/icons/users';
  import School from '@lucide/svelte/icons/school';
  import rjiMark from '#lib/assets/rji-mark.svg';
  import BookOpenCheck from '@lucide/svelte/icons/book-open-check';
  import ClipboardList from '@lucide/svelte/icons/clipboard-list';
  import ChartColumn from '@lucide/svelte/icons/chart-column';
  import UserPlus from '@lucide/svelte/icons/user-plus';
  import FileText from '@lucide/svelte/icons/file-text';
  import UserCheck from '@lucide/svelte/icons/user-check';
  import Settings from '@lucide/svelte/icons/settings';
  import KeyRound from '@lucide/svelte/icons/key-round';
  import History from '@lucide/svelte/icons/history';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import CalendarClock from '@lucide/svelte/icons/calendar-clock';
  import Landmark from '@lucide/svelte/icons/landmark';
  import GraduationCap from '@lucide/svelte/icons/graduation-cap';
  import UserRoundPen from '@lucide/svelte/icons/user-round-pen';
  import Menu from '@lucide/svelte/icons/menu';
  import X from '@lucide/svelte/icons/x';
  import Upload from '@lucide/svelte/icons/upload';
  import { matchesReportPeriod, summarizeAttendance, parseStudentCsv } from '#lib/operations.ts';
  import { monthlyProgress } from '#lib/monthly-progress.ts';
  let { data } = $props();
  // The mudir in office today (server page data), refreshed when admin changes it in menu Mudir.
  let mudirName = $state<string | null>(untrack(() => data.mudirName));
  type Account = { id: string; name: string; email: string; role: string; enabled: boolean };
  type Class = { id: string; name: string; active: boolean; cohortId?: string | null; cohortName?: string | null; jilid?: string | null; studentCount?: number; teachers?: string[] };
  type Student = { id: string; nis: string; nisTemporary: boolean; name: string; classId: string | null; className: string | null; active: boolean; inactiveReason: ExitReason | null; inactiveOn: string | null };
  type Period = { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string; used?: boolean };
  type Link = { userId: string; userName: string; role: 'guru' | 'wali'; targetId: string; targetName: string };
  type LessonReading = { date: string; jilid: string; page: number | null; fluency: string | null };
  type LessonEntry = { studentId: string; name: string; nis: string; attendance: string | null; jilid: string | null; page: number | null; fluency: string | null; adab: string | null; note: string | null; previous?: LessonReading | null };
  type Lesson = { id: string; classId: string; date: string; number: number; state: 'draft' | 'submitted'; version: number; source?: 'app' | 'history'; createdBy?: string; adabRequired?: boolean; entries: LessonEntry[] };
  type LessonSummary = Omit<Lesson, 'entries'>;
  type Progress = { id: string; date: string; number: number; className: string; attendance: string | null; jilid: string | null; page: number | null; fluency: string | null; adab: string | null; note: string | null };
  type ClassReport = { classId: string; date: string; period: string; offset: number; limit: number; summary: { sessions: number; students: number; records: number; hadir: number; izin: number; sakit: number; alpa: number; lancar: number; attendancePercent: number | null; fluencyPercent: number | null; adabPercent: number | null }; items: { date: string; number: number; studentId: string; name: string; nis: string; attendance: string; jilid: string | null; page: number | null; fluency: string | null; adab: string | null; note: string | null }[] };
  type TeacherRecord = { date: string; version: number; h: boolean | null; session1: boolean | null; session2: boolean | null; session3: boolean | null; ev: boolean | null; tb: boolean | null; arrival: string | null; departure: string | null; note: string | null };
  type TeacherReport = { teacherId: string; date: string; current: TeacherRecord | null; monthCount: number; summary: { h: number; session1: number; session2: number; session3: number; ev: number; tb: number; activities: number }; weeklyMinutes: number | null; estimatedFourWeeksMinutes: number | null; editable: boolean; monthOpen: boolean; openMonths?: string[]; missedDays?: string[]; scheduledSessions: number[]; month: TeacherMonth; workSchedule: WorkSchedule; schedules: { id: string; sourceLabel: string; createdAt: string; entries: { weekday: string; arrival: string | null; departure: string | null }[] }[] };
  type ReportItem = { id: string; version: number; schoolYear: string; semester: number; revision: number; state: 'draft' | 'returned' | 'submitted' | 'approved'; grade: string | null; averageTenths: number | null };
  type ReportCard = ReportItem & { createdBy?: string; studentId: string; studentName: string; studentNis: string; className: string; periodStart: string; periodEnd: string; components: { id: string; group: string; label: string }[]; scores: Record<string, number>; jilid: string; memorization: string; advice: string; returnReason: string | null; attendance: { hadir: number; izin: number; sakit: number; alpa: number; total: number; percent: number | null; days?: { izin: number; sakit: number; alpa: number } } | null; approvedByName: string | null; approvedAt: string | null; adabTally?: { baik: number; dinilai: number }; mudirName: string | null; homeroomName?: string | null; classAverages?: Record<string, number>; signaturePlace?: string };
  type AuditPage = { offset: number; limit: number; hasMore: boolean; items: { id: string; actorName: string; created_at: string; category: string; action: string; target: string; correctionReason: string | null }[] };
  type AuditDetail = { actorName: string; className: string; date: string; number: number; reason: string; createdAt: string; changes: { name: string; nis: string; fields: { field: string; before: string | number | null; after: string | number | null }[] }[] };
  type Dashboard = { sessions: number; records: number; hadir: number; izin: number; sakit: number; alpa: number; lancar: number; attendancePercent: number | null; fluencyPercent: number | null; month: string; classId: string; offset: number; hasMore: boolean; trend: { week: number; records: number; attendancePercent: number | null; fluencyPercent: number | null }[]; classes: { id: string; name: string; records: number; hadir: number; lancar: number; attendancePercent: number | null; fluencyPercent: number | null }[] };
  let accounts = $state<Account[]>([]), classes = $state<Class[]>([]), students = $state<Student[]>([]), links = $state<Link[]>([]), periods = $state<Period[]>([]);
  let csvDialog = $state<ImportDialog>(), profileDialog = $state<ImportDialog>(), historyDialog = $state<ImportDialog>(), teacherHistoryDialog = $state<ImportDialog>();
  let initialError = $state('');
  let feedbackTarget = $state('');
  async function focusActionFeedback() {
    await tick();
    const target = document.getElementById(`feedback-${feedbackTarget}`);
    if (target?.getClientRects().length) { target.focus(); target.scrollIntoView({ block: 'nearest' }); }
  }
  let loading = $state(true), busy = $state(false), message = $state(''), failed = $state(false), failedStatus = $state(0);
  let dashboard = $state<Dashboard | null>(null), dashboardMonth = $state(''), dashboardClass = $state(''), dashboardBusy = $state(false), dashboardError = $state('');
  let importError = $state(false), historyError = $state(false), teacherHistoryError = $state(false);
  let importDirty = $state(false), historyDirty = $state(false), teacherHistoryDirty = $state(false);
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

  type ProfileImportPreview = { issues: string[]; students: number; fields: number; conflicts: number; rows: { nis: string; name: string; fill: string[]; conflicts: string[] }[] };
  let profileImportCsv = $state(''), profileImportPreview = $state<ProfileImportPreview | null>(null), profileImportBusy = $state(false), profileImportMessage = $state(''), profileImportError = $state(false), profileImportConfirmed = $state(false), profileImportDirty = $state(false), profileImportPage = $state(0);
  async function selectProfileImport(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    profileImportDirty = false; profileImportCsv = ''; profileImportPreview = null; profileImportConfirmed = false; profileImportMessage = ''; profileImportError = false;
    if (!file) return;
    if (file.size > 300_000) { profileImportError = true; profileImportMessage = 'Berkas terlalu besar; batas 300 KB.'; return; }
    try { profileImportCsv = await file.text(); profileImportDirty = true; } catch (err) { profileImportError = true; profileImportMessage = errorText(err, 'Berkas tidak dapat dibaca.'); }
  }
  async function runProfileImport(confirmed: boolean) {
    if (!profileImportCsv || profileImportBusy || (confirmed && (!profileImportPreview || profileImportPreview.issues.length || !profileImportConfirmed))) return;
    profileImportBusy = true; profileImportMessage = ''; profileImportError = false;
    try {
      const response = await request('/api/students/profile-import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ csv: profileImportCsv, confirmed }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Impor biodata tidak dapat diproses.');
      if (confirmed) {
        profileImportDirty = false; profileImportCsv = ''; profileImportPreview = null; profileImportConfirmed = false;
        clearFileInput('student-profile-import');
        profileImportMessage = `${result.fields} isian biodata pada ${result.updated} santri berhasil disimpan.`;
      } else { profileImportPreview = result; profileImportConfirmed = false; profileImportPage = 0; }
    } catch (err) { profileImportError = true; profileImportMessage = err instanceof Error ? err.message : 'Impor biodata tidak dapat diproses.'; }
    finally { profileImportBusy = false; }
  }

  let importPreview = $derived(parseStudentCsv(importCsv));
  let importIssues = $derived([...importPreview.errors, ...importPreview.valid.flatMap(row => [
    ...(students.some(student => student.nis.toLowerCase() === row.id.toLowerCase()) ? [`NIS ${row.id} sudah ada.`] : []),
    ...(classes.filter(cls => cls.name === row.className).length !== 1 ? [`Kelas ${row.className} tidak cocok dengan data kelas.`] : []),
    ...(row.id.length > 50 || row.name.length > 150 ? [`NIS atau nama ${row.id} terlalu panjang.`] : [])
  ])]);
  let lessonClass = $state(''), activeLessonClass = '', lessonDate = $state(''), lessonNumber = $state(1);
  let lessons = $state<LessonSummary[]>([]), lesson = $state<Lesson | null>(null);
  let lessonBusy = $state(false), lessonDirty = $state(false), lessonMessage = $state(''), lessonFailed = $state(false);
  let lessonCorrecting = $state(false), lessonReason = $state('');
  let progress = $state<Progress[]>([]), progressName = $state(''), progressStudentId = $state(''), progressLoading = $state(false), progressError = $state('');
  let progressPeriod = $state('Semua'), progressDate = $state('');
  let reportClass = $state(''), reportPeriod = $state('Bulanan'), reportDate = $state(todayIso());
  // Selection last requested; Laporan kelas reloads only when the selection changes (or on Muat ulang).
  let reportKey = '', auditRequested = false;
  let classReport = $state<ClassReport | null>(null), reportBusy = $state(false), reportError = $state('');
  let attendanceTeacher = $state(''), attendanceDate = $state(todayIso()), teacherKey = '';
  let teacherRevision = $state(0);
  // Months admin opened for guru self-entry: the recap reports them for admin, the presensi report for guru.
  let teacherOpenMonths = $state<string[]>([]), teacherRecap = $state<TeacherRecap>();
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
  // Guru reads a saved record as text; a date without a record shows no values at all, so form defaults are never read as data.
  const teacherFlags = [{ key: 'h', label: 'H' }, { key: 'session1', label: 'Sesi 1' }, { key: 'session2', label: 'Sesi 2' }, { key: 'session3', label: 'Sesi 3' }, { key: 'ev', label: 'EV' }, { key: 'tb', label: 'TB' }] as const;
  const recordedLabel = (value: boolean | null) => value === true ? 'Ya' : value === false ? 'Tidak' : 'Belum dicatat';
  // Guru checks their own day like the sheet's boxes; the code stays visible beside its meaning.
  const selfCheckLabel = { h: 'H · Hadir', session1: 'Sesi 1', session2: 'Sesi 2', session3: 'Sesi 3', ev: 'EV · Evaluasi', tb: 'TB · Tahsin' } as const;

  let teacherForm = $state<{ h: boolean | null; session1: boolean | null; session2: boolean | null; session3: boolean | null; ev: boolean | null; tb: boolean | null; arrival: string; departure: string; note: string }>({ h: false, session1: false, session2: false, session3: false, ev: false, tb: false, arrival: '', departure: '', note: '' });
  let cardStudent = $state(''), activeCardStudent = '';
  let matrixRevision = $state(0);
  let matrixDirty = $state(false), matrixBusy = $state(false);
  let cards = $state<ReportItem[]>([]), card = $state<ReportCard | null>(null), cardScores = $state<Record<string, string | number | undefined>>({});
  // Scores are editable only on a draft or returned card for admin/guru; everything else reads as a finished report.
  const cardEditable = $derived(!!card && (card.state === 'draft' || card.state === 'returned') && data.role !== 'wali');
  // The editor shows the average from the values on screen, so the grade is visible before Ajukan rapor.
  const cardFilled = $derived(Object.values(cardScores).filter(value => value !== null && value !== undefined && String(value).trim() !== '').length);
  const cardResultNow = $derived.by(() => {
    if (!card) return null;
    if (!cardEditable) return card.averageTenths === null ? null : { averageTenths: card.averageTenths, grade: card.grade ?? '' };
    const parsed = parseReportScores(cardScores, card.components);
    return parsed ? calculateReport(parsed, card.components) : null;
  });
  const cardResultText = $derived(cardResultNow ? `Rata-rata ${formatScore(cardResultNow.averageTenths / 10, 1)} · predikat ${cardResultNow.grade}` : '');
  let cardNext = $state<{ studentId: string; id: string } | null>(null), cardNextClass = $state<PendingGroup | null>(null);
  // Honorifics say who someone is to the school, not their name: "Ustadzah Siti" shows S.
  const honorific = /^(ustadzah|ustadz|ustaz|ust\.?|bapak|bpk\.?|pak|ibu|bu|bunda|ayah|umi|abi|kak|hj?\.?)$/i;
  function nameInitial(name: string | null | undefined) {
    const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
    return (words.find(word => !honorific.test(word)) ?? words[0] ?? 'A').slice(0, 1).toUpperCase();
  }
  // Class names often already start with "Kelas"; avoid "kelas Kelas Iqro 3".
  // Beside a lesson or rapor field the row already names the student and field: show only the problem.
  const inlineError = (id: string, text: string) => {
    if (!/^(lesson|card)-/.test(id)) return text;
    const message = text.slice(text.lastIndexOf(': ') + 2);
    return message.charAt(0).toUpperCase() + message.slice(1);
  };
  const classPhrase = (name: string) => /^kelas\b/i.test(name.trim()) ? name : `kelas ${name}`;
  let cardReturning = $state(false);
  let cardJilid = $state(''), cardMemorization = $state(''), cardAdvice = $state(''), cardReason = $state('');
  let cardBusy = $state(false), cardDirty = $state(false), cardMessage = $state(''), cardError = $state(false);
  let audit = $state<AuditPage | null>(null), auditBusy = $state(false), auditError = $state(''), auditCategory = $state(''), auditActor = $state('');
  let auditDetail = $state<AuditDetail | null>(null), auditDetailBusy = $state(false), auditDetailError = $state('');
  let visibleProgress = $derived(progressPeriod === 'Semua' ? progress : progress.filter(item => matchesReportPeriod(item.date, progressDate, progressPeriod)));
  let progressPage = $state(0);
  $effect(() => { void progressStudentId; void progressPeriod; void progressDate; progressPage = 0; });
  let progressSummary = $derived(summarizeAttendance(visibleProgress.map(item => ({ id: '', name: '', className: '', jilid: '', page: '', attendance: item.attendance ?? '', fluency: item.fluency ?? '' }))));
  let monthlySummary = $derived(monthlyProgress(visibleProgress, progressDate.slice(0, 4)));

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
  // Imports live in modal dialogs; each dialog's step follows its own import state.
  type ImportKind = 'csv' | 'profile' | 'history' | 'teacher';
  const clearFileInput = (id: string) => { const input = document.querySelector<HTMLInputElement>(`#${id} input[type=file]`); if (input) input.value = ''; };
  function resetStudentCsv() { importCsv = ''; importDate = ''; importConfirmed = false; importDirty = false; importMessage = ''; importError = false; clearFileInput('student-csv'); }
  function resetProfileImport() { profileImportCsv = ''; profileImportPreview = null; profileImportConfirmed = false; profileImportDirty = false; profileImportMessage = ''; profileImportError = false; profileImportPage = 0; clearFileInput('student-profile-import'); }
  function resetHistoryImport() { historyFile = ''; historyPreview = null; historyDirty = false; historyMessage = ''; historyError = false; clearFileInput('student-history-import'); }
  function resetTeacherHistoryImport() { teacherHistoryFile = ''; resetTeacherHistoryPreview(); teacherHistoryDirty = false; teacherHistoryMessage = ''; teacherHistoryError = false; clearFileInput('teacher-history-import'); }
  let teacherHistoryStep = $derived<1 | 2 | 3>(teacherHistoryMessage && !teacherHistoryError && !teacherHistoryDirty ? 3 : teacherHistoryPreview ? 2 : 1);
  let csvStep = $derived<1 | 2 | 3>(importMessage && !importError && !importDirty ? 3 : importCsv ? 2 : 1);
  let profileStep = $derived<1 | 2 | 3>(profileImportMessage && !profileImportError && !profileImportDirty ? 3 : profileImportPreview ? 2 : 1);
  let historyStep = $derived<1 | 2 | 3>(historyMessage && !historyError && !historyDirty ? 3 : historyPreview ? 2 : 1);
  const imports: Record<ImportKind, { dialog: () => ImportDialog | undefined; dirty: () => boolean; busy: () => boolean; reset: () => void }> = {
    csv: { dialog: () => csvDialog, dirty: () => importDirty, busy: () => busy && feedbackTarget === 'student-csv', reset: resetStudentCsv },
    profile: { dialog: () => profileDialog, dirty: () => profileImportDirty, busy: () => profileImportBusy, reset: resetProfileImport },
    history: { dialog: () => historyDialog, dirty: () => historyDirty, busy: () => historyBusy, reset: resetHistoryImport },
    teacher: { dialog: () => teacherHistoryDialog, dirty: () => teacherHistoryDirty, busy: () => teacherHistoryBusy, reset: resetTeacherHistoryImport }
  };
  function openImport(kind: ImportKind, trigger: HTMLElement | null) {
    // A finished or failed import starts fresh; an unsaved file stays for the admin to continue.
    const item = imports[kind];
    if (!item.dirty()) item.reset();
    void item.dialog()?.open(trigger);
  }
  async function closeImport(kind: ImportKind) {
    const item = imports[kind];
    if (item.busy()) return;
    if (item.dirty() && !await confirmDiscard('Berkas impor dan pratinjaunya belum disimpan. Tutup dan abaikan?')) return;
    item.reset(); item.dialog()?.close();
  }
  // A dialog belongs to its view: leaving the view (after any discard prompt) closes it.
  $effect(() => { if (activeView !== 'santri') untrack(() => { csvDialog?.close(); profileDialog?.close(); historyDialog?.close(); }); });
  $effect(() => { if (activeView !== 'presensi') untrack(() => teacherHistoryDialog?.close()); });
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
  let failedDashboardRequest: { offset: number; month: string; classId: string } | null = null, dashboardKey = '';
  function retryDashboard() {
    if (failedDashboardRequest) {
      const { offset, month, classId } = failedDashboardRequest;
      void loadDashboardPage(offset, month, classId);
    }
  }
  async function loadDashboardPage(offset: number, month: string, classId: string) {
    if (!month || dashboardBusy) return;
    dashboardKey = `${month}|${classId}`;
    dashboardBusy = true; dashboardError = '';
    try {
      const query = new URLSearchParams({ date: `${month}-01`, classId, offset: String(offset) });
      dashboard = { ...(await readJson(`/api/dashboard?${query}`)), month, classId };
      failedDashboardRequest = null;
    } catch { failedDashboardRequest = { offset, month, classId }; dashboardError = 'Ringkasan tidak dapat dimuat. Coba kembali.'; }
    finally { dashboardBusy = false; }
  }
  // Today's tasks load separately so a failure here never hides the monthly report.
  let tasks = $state<Tasks | null>(null), tasksBusy = $state(false), tasksError = $state('');
  // Admin follows any past date (Pemantauan harian); guru always sees today. Only the latest request is applied.
  let monitorDate = $state(todayIso()), monitoring = $state<Monitoring | null>(null), monitoringError = $state(''), tasksRequest = 0;
  async function loadTasks() {
    if (data.role === 'wali') return;
    const admin = data.role === 'admin', date = admin ? monitorDate : todayIso(), request = ++tasksRequest;
    tasksBusy = true; tasksError = '';
    try {
      const [loaded, watched] = await Promise.all([
        readJson(`/api/dashboard/tasks?${new URLSearchParams({ date })}`),
        admin ? readJson(`/api/dashboard/monitoring?${new URLSearchParams({ date })}`).then(value => ({ value, error: '' }), () => ({ value: null, error: 'Pemantauan tanggal ini tidak dapat dimuat.' })) : null
      ]);
      if (request !== tasksRequest) return;
      tasks = loaded; monitoring = watched?.value ?? null; monitoringError = watched?.error ?? '';
    }
    catch { if (request === tasksRequest) tasksError = admin ? 'Pemantauan tanggal ini tidak dapat dimuat.' : 'Tugas hari ini tidak dapat dimuat.'; }
    finally { if (request === tasksRequest) tasksBusy = false; }
  }
  function changeMonitorDate(date: string) { monitorDate = date; void loadTasks(); }
  async function openMonitorTeacher(event: MouseEvent, teacherId: string, date: string) {
    await navigateView(event, () => { attendanceTeacher = teacherId; attendanceDate = date; });
  }
  async function openMonitorClass(event: MouseEvent, classId: string) {
    await navigateView(event, async () => { if (lessonClass !== classId || activeLessonClass !== classId) { lessonClass = classId; await switchLessonClass(); } });
  }
  // Refreshed on every visit to the dashboard, since lessons and rapor change elsewhere.
  $effect(() => {
    if (activeView !== 'ringkasan' || loading || initialError || data.role === 'wali') return;
    untrack(() => void loadTasks());
  });
  // One tap from the dashboard: open the class in Pembelajaran and continue or start today's lesson.
  let todayTarget = '';
  async function goToday(event: MouseEvent, item: TodayClass) {
    // A past date in the admin's Pemantauan harian only opens the class.
    if (tasks && tasks.date !== todayIso()) return openMonitorClass(event, item.id);
    todayTarget = item.id;
    try { await navigateView(event, () => void openTodayLesson(item)); }
    finally { if (activeView !== 'pembelajaran') todayTarget = ''; }
  }
  async function openTodayLesson(item: TodayClass) {
    try {
      if (lessonClass !== item.id || activeLessonClass !== item.id) { lessonClass = item.id; await switchLessonClass(); }
      if (activeLessonClass === item.id && !lessonFailed && (item.draftId || !item.submitted)) await recordToday();
    } finally { todayTarget = ''; }
  }
  // From an approved rapor straight to the next class that still has rapor awaiting approval.
  async function openPendingClass(group: PendingGroup) {
    if (cardBusy || !await mayDiscardCard()) return;
    card = null; cardScores = {}; cardReason = ''; cardDirty = false; fieldErrors = {}; cardMessage = ''; cardError = false; cardNextClass = null;
    matrixWorkspace?.selectClass(group.classId);
    if (group.periodId) matrixWorkspace?.selectPeriod(group.periodId);
    await tick(); document.getElementById('report-class-title')?.focus();
  }
  async function goPending(event: MouseEvent, group: PendingGroup | null) {
    await navigateView(event, () => {
      if (!group) return;
      if (card && !cardDirty) { card = null; cardScores = {}; cardReason = ''; fieldErrors = {}; cardMessage = ''; cardError = false; }
      matrixWorkspace?.selectClass(group.classId);
      if (group.periodId) matrixWorkspace?.selectPeriod(group.periodId);
    });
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
  const monthNames = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(new Date(2026, index, 1)));
  const dashboardYears = $derived.by(() => {
    const current = new Date().getFullYear(), selected = Number(dashboardMonth.slice(0, 4)) || current;
    const years: number[] = [];
    for (let year = Math.max(current + 1, selected); year >= Math.min(2020, selected); year--) years.push(year);
    return years;
  });
  const monthLabel = (month: string) => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(`${month}-01T12:00:00`));
  // The summary follows the month and class filters as soon as they hold a complete value; a failed request is not retried automatically.
  $effect(() => {
    if (activeView !== 'ringkasan' || !dashboard || dashboardBusy || !/^\d{4}-\d{2}$/.test(dashboardMonth)) return;
    if (`${dashboardMonth}|${dashboardClass}` !== dashboardKey) untrack(() => void loadDashboardPage(0, dashboardMonth, dashboardClass));
  });
  const filtersChanged = $derived(!!dashboard && (dashboardMonth !== dashboard.month || dashboardClass !== dashboard.classId));
  let activeView = $state('ringkasan');
  // Kelas drill-down below the view: "angkatan/<id>" or "kelas/<id>" (hash "#kelas/...").
  let classRoute = $state('');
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
  const aliases: Record<string, string> = { 'data-santri': 'santri', 'kelola-santri': 'santri', 'akun-akses': 'akun', 'rapor-semester': 'rapor', 'santri-terakses': 'santri', 'laporan-kelas': 'laporan', 'presensi-guru': 'presensi' };
  const navigation = [
    { id: 'ringkasan', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'guru', 'wali'] },
    { id: 'santri', label: 'Santri', icon: Users, roles: ['admin', 'guru', 'wali'], hash: 'santri-terakses' },
    { id: 'kelas', label: 'Kelas', icon: School, roles: ['admin', 'guru'] },
    { id: 'jadwal', label: 'Jadwal KBM', icon: CalendarClock, roles: ['admin', 'guru', 'wali'] },
    { id: 'pembelajaran', label: 'Pembelajaran', icon: BookOpenCheck, roles: ['admin', 'guru'] },
    { id: 'laporan', label: 'Laporan Kelas', icon: ClipboardList, roles: ['admin', 'guru'], hash: 'laporan-kelas' },
    { id: 'rekap', label: 'Rekap TPQ', icon: ChartColumn, roles: ['admin'] },
    { id: 'rapor', label: 'Rapor Santri', icon: FileText, roles: ['admin', 'guru', 'wali'], hash: 'rapor-semester' },
    { id: 'presensi', label: 'Presensi Guru', icon: UserCheck, roles: ['admin', 'guru'], hash: 'presensi-guru' },
    { id: 'pendaftaran', label: 'Pendaftaran', icon: UserPlus, roles: ['admin'] },
    { id: 'mudir', label: 'Mudir', icon: Landmark, roles: ['admin'] },
    { id: 'guru', label: 'Guru', icon: GraduationCap, roles: ['admin'] },
    { id: 'periode', label: 'Semester', icon: CalendarDays, roles: ['admin'] },
    { id: 'akun', label: 'Akun dan Akses', icon: Settings, roles: ['admin'], hash: 'akun-akses' },
    { id: 'audit', label: 'Riwayat Audit', icon: History, roles: ['admin'] },
    { id: 'profil', label: 'Profil Saya', icon: UserRoundPen, roles: ['guru'] },
    { id: 'kata-sandi', label: 'Kata Sandi', icon: KeyRound, roles: ['admin', 'guru', 'wali'] }
  ];
  const availableNavigation = $derived(navigation.filter(item => data.role && item.roles.includes(data.role)));
  const navigationGroups = [
    { label: 'Ringkasan', ids: ['ringkasan'] },
    { label: 'Akademik', ids: ['santri', 'kelas', 'jadwal', 'pembelajaran', 'laporan', 'rekap', 'rapor', 'presensi'] },
    { label: 'Pengelolaan', ids: ['pendaftaran', 'guru', 'periode', 'mudir', 'akun'] },
    { label: 'Sistem', ids: ['audit', 'profil', 'kata-sandi'] }
  ];
  const currentTitle = $derived(availableNavigation.find(item => item.id === activeView)?.label ?? 'Dashboard');
  const cardStateLabel = (state: string) => ({ draft: 'Draf', returned: 'Dikembalikan', submitted: 'Diajukan', approved: 'Disahkan' }[state] ?? state);
  const viewDescriptions: Record<string, string> = $derived({
    santri: data.role === 'admin' ? 'Cari santri, buka biodata dan riwayatnya, tambah atau impor data, dan kelola penempatan kelas.' : 'Lihat santri dalam cakupan akses Anda dan buka biodata serta riwayat pembelajarannya.',
    kelas: data.role === 'admin' ? 'Kelola kelas yang dipakai untuk pembelajaran, laporan, dan rapor.' : 'Tinjau kelas yang ditugaskan kepada Anda untuk kegiatan pembelajaran.',
    pembelajaran: 'Pilih kelas dan pertemuan, catat pembelajaran, lalu kirim hasil yang sudah diperiksa.',
    laporan: 'Tinjau pertemuan terkirim berdasarkan kelas dan periode, lalu unduh atau cetak laporan.',
    pendaftaran: 'Catat calon santri baru, lalu terima ke kelas, tolak, atau batalkan pendaftarannya.',
    rekap: 'Rekap pekanan, bulanan, atau semester seluruh kelas dalam persentase, untuk dilaporkan kepada Mudir.',
    rapor: data.role === 'wali' ? 'Lihat rapor semester anak Anda yang telah disahkan.' : data.role === 'admin' ? 'Buat, isi, tinjau, dan sahkan rapor semester tiap santri.' : 'Buat, isi, dan ajukan rapor semester santri di kelas Anda.',
    presensi: data.role === 'admin' ? 'Pilih guru dan tanggal untuk mencatat presensi serta meninjau jam amal.' : (teacherReport?.openMonths?.length ? `Pilih tanggal untuk melihat presensi dan jam amal Anda. Selama pengisian ${teacherReport.openMonths.map(monthLabel).join(' dan ')} dibuka, Anda dapat melengkapi hari yang terlewat; selain itu presensi diisi pada hari itu.` : 'Pilih tanggal untuk melihat presensi dan jam amal Anda. Presensi hari ini Anda isi sendiri; tanggal lain dilengkapi admin.'),
    jadwal: data.role === 'admin' ? 'Susun jadwal KBM per semester: kelas, pengajar, tempat, kegiatan, dan seragam harian.' : data.role === 'wali' ? 'Lihat hari, jam, tempat, dan pengajar kelas anak Anda.' : 'Lihat jadwal KBM semester ini; jadwal yang Anda ampu ditandai.',
    periode: 'Tetapkan tanggal mulai dan akhir tiap semester. Jadwal KBM dan rapor disusun per semester.',
    mudir: 'Catat mudir yang menjabat beserta riwayat pimpinan TPQ.',
    guru: 'Kelola guru, kelas yang diampu, dan data dirinya.',
    profil: 'Lengkapi data diri Anda dan lihat kelas yang Anda ampu.',
    akun: 'Kelola akun wali santri dan hubungannya dengan santri, serta nama, email, kata sandi, dan status semua akun.',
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
    const [head, ...rest] = window.location.hash.slice(1).split('/');
    const view = aliases[head] ?? head;
    activeView = availableNavigation.some(item => item.id === view) ? view : 'ringkasan';
    classRoute = activeView === 'kelas' ? rest.join('/') : '';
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
  const hasUnsavedChanges = () => Object.values(recordDirty).some(Boolean) || matrixDirty || lessonDirty || cardDirty || teacherDirty || !!cardReason.trim() || importDirty || historyDirty || teacherHistoryDirty || profileImportDirty || Object.values(dirtyForms).some(Boolean);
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
    const workspaces = { class: classWorkspace, student: studentWorkspace, period: periodWorkspace, account: accountWorkspace, profile: studentDetail, teacher: teacherWorkspace, myProfile, schedule: scheduleWorkspace, mudir: mudirWorkspace, registration: registrationWorkspace };
    for (const key of Object.keys(workspaces) as (keyof typeof workspaces)[]) if (recordDirty[key]) workspaces[key]?.discardChanges();
    recordDirty = noRecords();
    if (lessonDirty) { lesson = null; lessonDirty = false; lessonCorrecting = false; lessonReason = ''; lessonMessage = ''; lessonFailed = false; }
    if (cardDirty || cardReason.trim()) { if (card) displayCard(card); cardDirty = false; cardReason = ''; cardMessage = ''; cardError = false; }
    if (teacherDirty) { teacherReport = null; teacherDirty = false; teacherMessage = ''; teacherError = false; }
    if (importDirty) resetStudentCsv();
    if (profileImportDirty) resetProfileImport();
    if (historyDirty) resetHistoryImport();
    if (teacherHistoryDirty) resetTeacherHistoryImport();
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
  let fieldErrors = $state<Record<string, string>>({});
  function validateAcademic(kind: 'lesson' | 'card', complete: boolean) {
    const errors: Record<string, string> = {};
    const check = (id: string, label: string, required: boolean) => {
      const field = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
      if (!field) return;
      // A radio group has no value of its own; it is filled when one choice is checked.
      if (field.getAttribute('role') === 'radiogroup') { if (required && !field.querySelector('input:checked')) errors[id] = `${label}: wajib diisi.`; return; }
      if (required && (!field.value.trim() || (field instanceof HTMLSelectElement && field.selectedIndex === 0))) errors[id] = `${label}: wajib diisi.`;
      else if (!field.validity.valid) errors[id] = `${label}: ${validationText(field) ?? field.validationMessage}`;
    };
    if (kind === 'lesson' && lesson) for (const entry of lesson.entries) {
      for (const key of ['attendance','jilid','page','fluency','adab'] as const) {
        const required = complete && (key === 'attendance' || (lesson.source !== 'history' && entry.attendance === 'Hadir' && (key !== 'adab' || lesson.adabRequired !== false)));
        check(`lesson-${entry.studentId}-${key}`, `${entry.name}: ${{attendance:'Kehadiran',jilid:'Jilid',page:'Halaman',fluency:'Kelancaran',adab:'Adab'}[key]}`, required);
      }
    }
    if (kind === 'card' && card) for (const component of card.components) check(`card-${component.id}`, `${component.group}: ${component.label}`, complete);
    fieldErrors = errors;
    if (kind === 'lesson' && lesson) for (const entry of lesson.entries) if (Object.keys(errors).some(id => id.startsWith(`lesson-${entry.studentId}-`))) entryOpen[entry.studentId] = true;
    if (Object.keys(errors).length) {
      void tick().then(() => document.getElementById(Object.keys(errors)[0])?.focus());
      return false;
    }
    return true;
  }
  function clearFieldError(event: Event) {
    // The handler sits on the field itself, or on the group that owns the radios.
    const field = event.currentTarget as HTMLElement;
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
  // Local calendar date of this device (the TPQ records lessons by its own day, not UTC).
  function todayIso() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  // Lesson numbers are unique per class and date, so the default is the next free number on that date.
  const nextLessonNumber = (date: string) => Math.min(99, Math.max(0, ...lessons.filter(item => item.date === date).map(item => item.number)) + 1);
  let lessonOtherDate = $state(false);
  const lessonClassActive = $derived(classes.find(cls => cls.id === lessonClass)?.active ?? false);
  const todayLessons = $derived(lessons.filter(item => item.date === todayIso()));
  const todayDraft = $derived(todayLessons.find(item => item.state === 'draft'));
  const attendanceOptions = ['Hadir', 'Izin', 'Sakit', 'Alpa'] as const;
  const lessonTally = $derived(lesson ? attendanceOptions.map(state => [state, lesson!.entries.filter(entry => entry.attendance === state).length] as const) : []);
  // Phones show each student as a compact row; progress fields open when they are needed (Hadir) or asked for.
  let entryOpen = $state<Record<string, boolean>>({}), entryOpenLesson = '';
  const prefilledJilid = new Set<string>(), prefilledPage = new Map<string, number>();
  let lessonListOpen = $state(false);
  $effect(() => { const id = lesson?.id ?? ''; if (id !== entryOpenLesson) { entryOpenLesson = id; entryOpen = {}; prefilledJilid.clear(); prefilledPage.clear(); lessonListOpen = false; } });
  const lessonEditable = $derived(!!lesson && (lesson.state === 'draft' || lessonCorrecting));
  const progressComplete = (entry: LessonEntry) => !!(entry.jilid && entry.page && entry.fluency && (entry.adab || lesson?.adabRequired === false));
  const entryIsOpen = (entry: LessonEntry) => !lessonEditable || (entryOpen[entry.studentId] ?? (entry.attendance === 'Hadir' && lesson?.source !== 'history' && !progressComplete(entry)));
  function entrySummary(entry: LessonEntry) {
    const present = entry.attendance === 'Hadir' || !entry.attendance;
    const place = present ? [entry.jilid ? `Jilid ${entry.jilid}` : '', entry.page ? `hal. ${entry.page}` : ''].filter(Boolean).join(' ') : '';
    return [place, present ? entry.fluency ?? '' : '', present && entry.adab ? `Adab ${entry.adab.toLocaleLowerCase('id')}` : '', entry.note ? 'ada catatan' : ''].filter(Boolean).join(' · ');
  }
  // Hadir opens the progress fields and starts an empty Jilid and Halaman from the last reading: the next page
  // after a Lancar reading, the same page after Belum lancar. Izin, Sakit and Alpa close them; values already
  // typed are kept, only hidden.
  const openWhenPresent = (entry: LessonEntry) => {
    if (entry.attendance === 'Hadir' && lesson?.source !== 'history') {
      entryOpen[entry.studentId] = true;
      if (!entry.jilid && entry.previous?.jilid) { entry.jilid = entry.previous.jilid; prefilledJilid.add(entry.studentId); }
      if (entry.page == null && entry.previous?.page != null) { entry.page = entry.previous.page + (entry.previous.fluency === 'Lancar' ? 1 : 0); prefilledPage.set(entry.studentId, entry.page); }
    } else if (entry.attendance) {
      entryOpen[entry.studentId] = false;
      // A Jilid the app filled in is not kept for a student who turns out to be absent.
      if (prefilledJilid.delete(entry.studentId) && entry.jilid === entry.previous?.jilid) entry.jilid = null;
      if (prefilledPage.has(entry.studentId) && entry.page === prefilledPage.get(entry.studentId)) entry.page = null;
      prefilledPage.delete(entry.studentId);
    }
  };
  const previousReading = (reading: LessonReading) => ['Terakhir:', `Jilid ${reading.jilid}`, reading.page != null ? `hal. ${reading.page}` : '', reading.fluency ? `· ${reading.fluency}` : ''].filter(Boolean).join(' ');
  // A complete Hadir row folds to its summary once focus leaves it, so the next student is in reach.
  function foldWhenComplete(entry: LessonEntry, event: FocusEvent) {
    if (!lessonEditable || entry.attendance !== 'Hadir' || !progressComplete(entry)) return;
    if ((event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) return;
    entryOpen[entry.studentId] = false;
  }
  const lessonUnrecorded = $derived(lesson ? lesson.entries.filter(entry => !entry.attendance).length : 0);
  // Ready to send: attendance chosen and, for a present student, jilid, halaman and kelancaran filled (as Kirim requires).
  const entryReady = (entry: LessonEntry) => !!entry.attendance && (entry.attendance !== 'Hadir' || lesson?.source === 'history' || progressComplete(entry));
  const lessonReady = $derived(lesson ? lesson.entries.filter(entryReady).length : 0);
  const nextIncomplete = $derived(lesson?.entries.find(entry => !entryReady(entry)) ?? null);
  // Jumps to the first student still missing something, opens the row and centres it above the sticky bar.
  async function goToNextIncomplete() {
    const entry = nextIncomplete;
    if (!entry) return;
    entryOpen[entry.studentId] = true; await tick();
    const key = !entry.attendance ? 'attendance' : !entry.jilid ? 'jilid' : entry.page == null ? 'page' : !entry.fluency ? 'fluency' : 'adab';
    const field = document.getElementById(`lesson-${entry.studentId}-${key}`);
    field?.closest('tr')?.scrollIntoView({ block: 'center' });
    ((field?.querySelector('input') ?? field) as HTMLElement | null)?.focus({ preventScroll: true });
  }
  // Drafts from earlier days are not in any report until sent; the oldest is offered first.
  const staleDrafts = $derived(lessons.filter(item => item.state === 'draft' && item.date < todayIso()).sort((a, b) => a.date.localeCompare(b.date) || a.number - b.number));
  const staleDraft = $derived(staleDrafts[0] && staleDrafts[0].id !== lesson?.id ? staleDrafts[0] : null);
  // Students added without a NIS get a placeholder code; it is not shown as if it were a number.
  async function switchLessonClass() {
    if (!await canDiscardLesson()) { lessonClass = activeLessonClass; return; }
    activeLessonClass = lessonClass; lesson = null; fieldErrors = {}; lessonDirty = false; lessonCorrecting = false; lessonReason = ''; lessonBusy = true; lessonMessage = ''; lessonFailed = false; lessonOtherDate = false;
    try { await updateLessonList(); lessonDate = todayIso(); lessonNumber = nextLessonNumber(lessonDate); }
    catch (err) { lessons = []; lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Daftar pertemuan tidak dapat dimuat.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); }
  }
  // A teacher with a single class lands straight on it.
  $effect(() => {
    if (activeView !== 'pembelajaran' || lessonClass || lessonBusy || todayTarget) return;
    const active = classes.filter(cls => cls.active);
    if (active.length === 1) { lessonClass = active[0].id; void switchLessonClass(); }
  });
  // The opened lesson starts at the top of the screen (below the sticky header), not under the picker.
  async function focusLessonEditor() { await tick(); const title = document.getElementById('lesson-editor-title'); title?.focus({ preventScroll: true }); title?.scrollIntoView({ block: 'start' }); }
  async function openLessonById(id: string) {
    if (lessonBusy || id === lesson?.id || !await canDiscardLesson()) return;
    lessonBusy = true; lessonMessage = ''; lessonFailed = false;
    try { lesson = await lessonRequest(`/api/lessons/${encodeURIComponent(id)}`); lessonDirty = false; lessonCorrecting = false; lessonReason = ''; fieldErrors = {}; }
    catch (err) { lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Pertemuan tidak dapat dimuat.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); else await focusLessonEditor(); }
  }
  async function createLessonFor(date: string, number: number) {
    lessonBusy = true; lessonMessage = ''; lessonFailed = false;
    try {
      lesson = await lessonRequest('/api/lessons', 'POST', { classId: lessonClass, date, number });
      lessonDirty = false; lessonCorrecting = false; lessonReason = ''; lessonOtherDate = false;
      try { await updateLessonList(); lessonMessage = `Draf ${formatDate(date)}, pertemuan ${number} dibuat. Isi kehadiran lalu kirim.`; } catch { reloadNeeded.lesson = true; lessonMessage = 'Draf dibuat, tetapi daftar tidak dapat dimuat ulang.'; }
      lessonDate = todayIso(); lessonNumber = nextLessonNumber(lessonDate);
    } catch (err) { lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Pertemuan tidak dapat dibuat.'; }
    // A new draft opens at its editor; the status notice still announces it. Failures keep focus on the message.
    finally { lessonBusy = false; await tick(); if (lessonFailed || !lesson) document.getElementById('lesson-feedback')?.focus(); else await focusLessonEditor(); }
  }
  async function createLesson(event: SubmitEvent) {
    event.preventDefault();
    if (lessonBusy || !await canDiscardLesson()) return;
    await createLessonFor(lessonDate, Number(lessonNumber));
  }
  async function recordToday() {
    if (lessonBusy) return;
    if (todayDraft) return openLessonById(todayDraft.id);
    if (!await canDiscardLesson()) return;
    const date = todayIso(), number = nextLessonNumber(date);
    if (todayLessons.length && !await confirmAction(`Hari ini sudah ada ${todayLessons.map(item => `pertemuan ${item.number}`).join(', ')} yang terkirim. Buat pertemuan ${number} untuk sesi tambahan hari ini?`, 'Buat pertemuan tambahan?', `Buat pertemuan ${number}`)) return;
    await createLessonFor(date, number);
  }
  // Fills only students not yet recorded; Izin, Sakit and Alpa already chosen stay as they are.
  function markAllPresent() {
    if (!lesson || lessonBusy) return;
    const changed = lesson.entries.filter(entry => !entry.attendance);
    if (!changed.length) return;
    for (const entry of changed) { entry.attendance = 'Hadir'; openWhenPresent(entry); }
    const errors = { ...fieldErrors };
    for (const entry of changed) delete errors[`lesson-${entry.studentId}-attendance`];
    fieldErrors = errors; lessonDirty = true; lessonFailed = false;
    lessonMessage = `${changed.length} santri ditandai hadir. Lengkapi jilid, halaman, kelancaran, dan adab sebelum mengirim.`;
  }
  async function saveLesson(state: 'draft' | 'submitted') {
    if (!lesson || lessonBusy) return;
    if (!validateAcademic('lesson', state === 'submitted')) return;
    const correcting = lesson.state === 'submitted';
    if (correcting && (!lessonCorrecting || lessonReason.trim().length < 3)) { lessonFailed = true; lessonMessage = 'Isi alasan koreksi minimal 3 karakter.'; return; }
    if (correcting && !await confirmAction('Laporan berjalan akan diperbarui; rapor yang telah disahkan tetap memakai data saat pengesahan.', 'Simpan koreksi pertemuan?', 'Simpan koreksi')) return;
    if (!correcting && state === 'submitted' && !await confirmAction(`Kirim pertemuan ${lesson.number}, ${formatDate(lesson.date)}, ${classPhrase(classes.find(item => item.id === lesson?.classId)?.name ?? '')}? ${lessonTally.map(([state, count]) => `${state} ${count}`).join(' · ')}. Catatan akan masuk laporan. Perubahan berikutnya membutuhkan alasan koreksi.`, 'Kirim pertemuan?', 'Kirim pertemuan')) return;
    lessonBusy = true; lessonMessage = ''; lessonFailed = false; reloadNeeded.lesson = false;
    try {
      const updated = await lessonRequest(`/api/lessons/${encodeURIComponent(lesson.id)}`, 'PUT', {
        version: lesson.version, state, reason: correcting ? lessonReason : undefined,
        entries: lesson.entries.map(entry => ({ studentId: entry.studentId, attendance: entry.attendance || null, jilid: entry.jilid || null, page: entry.page ?? null, fluency: entry.fluency || null, adab: entry.adab || null, note: entry.note || null }))
      });
      lesson = { ...lesson, ...updated }; lessonDirty = false; lessonCorrecting = false; lessonReason = '';
      const text = `${correcting ? 'Koreksi pertemuan tersimpan.' : state === 'submitted' ? 'Pertemuan dikirim.' : 'Draf tersimpan.'} Pertemuan ${lesson?.number}, ${formatDate(lesson?.date)}.`;
      try { await updateLessonList(); lessonMessage = text; } catch { reloadNeeded.lesson = true; lessonMessage = `${text} Daftar pertemuan tidak dapat dimuat ulang.`; }
    } catch (err) { lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Pertemuan tidak dapat disimpan.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); }
  }
  async function deleteLessonDraft() {
    if (!lesson || lessonBusy || lesson.state !== 'draft') return;
    const target = lesson, className = classes.find(item => item.id === target.classId)?.name ?? '';
    if (!await confirmAction(`Draf pertemuan ${target.number}, ${formatDate(target.date)}, ${classPhrase(className)} akan dihapus permanen${lessonDirty ? ', termasuk perubahan yang belum disimpan' : ''}. Penghapusan tercatat di riwayat audit.`, 'Hapus draf pertemuan?', 'Hapus draf', true)) return;
    lessonBusy = true; lessonMessage = ''; lessonFailed = false; reloadNeeded.lesson = false;
    try {
      await lessonRequest(`/api/lessons/${encodeURIComponent(target.id)}`, 'DELETE', { version: target.version });
      lesson = null; lessonDirty = false; lessonCorrecting = false; lessonReason = ''; fieldErrors = {};
      const text = `Draf pertemuan ${target.number}, ${formatDate(target.date)} dihapus.`;
      try { await updateLessonList(); lessonMessage = text; } catch { reloadNeeded.lesson = true; lessonMessage = `${text} Daftar pertemuan tidak dapat dimuat ulang.`; }
    } catch (err) { lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Draf tidak dapat dihapus.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); }
  }
  async function cancelLessonCorrection() {
    if (!lesson || lessonBusy || !await canDiscardLesson()) return;
    lessonBusy = true; lessonMessage = ''; lessonFailed = false;
    try { lesson = await lessonRequest(`/api/lessons/${encodeURIComponent(lesson.id)}`); lessonDirty = false; lessonCorrecting = false; lessonReason = ''; fieldErrors = {}; }
    catch (err) { lessonFailed = true; lessonMessage = err instanceof Error ? err.message : 'Pertemuan tidak dapat dimuat ulang.'; }
    finally { lessonBusy = false; await tick(); if (lessonMessage) document.getElementById('lesson-feedback')?.focus(); }
  }
  async function signOut() {
    if (recordPending() || matrixBusy || busy || lessonBusy || cardBusy || teacherBusy || historyBusy || teacherHistoryBusy) return;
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
    recordDirty = noRecords(); matrixDirty = false; lessonDirty = false; cardDirty = false; teacherDirty = false; cardReason = ''; importDirty = false; historyDirty = false; teacherHistoryDirty = false; profileImportDirty = false; dirtyForms = {};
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
  async function showProgress(student: Pick<Student, 'id' | 'name'>) {
    progressName = student.name; progressStudentId = student.id; progress = []; progressError = ''; progressLoading = true;
    try { progress = await readJson(`/api/progress?studentId=${encodeURIComponent(student.id)}`); }
    catch (err) { progressError = errorText(err, 'Riwayat tidak dapat dimuat. Periksa sesi dan coba lagi.'); }
    finally { progressLoading = false; }
  }
  async function loadClassReport(classId: string, date: string, period: string, offset = 0) {
    reportKey = `${classId}|${date}|${period}`;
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
    try { audit = await readJson(`/api/audit?${new URLSearchParams({ offset: String(offset), ...(auditCategory ? { category: auditCategory } : {}), ...(auditActor ? { actor: auditActor } : {}) })}`); }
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
  const auditModules = ['akses', 'akun', 'santri', 'kelas', 'periode', 'pembelajaran', 'presensi guru', 'rapor', 'jadwal', 'mudir'];
  const auditModule = (category: string) => category.charAt(0).toUpperCase() + category.slice(1);
  // Audit subjects carry ISO dates from the database; show them like every other date.
  const auditTarget = (target: string) => target.replace(/\b\d{4}-\d{2}-\d{2}\b/g, iso => formatDate(iso));
  function auditAction(action: string) {
    return ({ account_created: 'Akun dibuat', profile_updated: 'Biodata santri diubah', photo_updated: 'Foto santri diperbarui', photo_deleted: 'Foto santri dihapus', account_enabled: 'Akun diaktifkan', account_disabled: 'Akun dinonaktifkan', teacher_assigned: 'Guru ditugaskan', guardian_linked: 'Wali dihubungkan', teacher_unassigned: 'Penugasan dicabut', guardian_unlinked: 'Hubungan dicabut', password_reset: 'Kata sandi diatur ulang', password_changed: 'Kata sandi diubah', student_created: 'Santri ditambahkan', student_imported: 'Santri diimpor', work_schedule_updated: 'Jam amal diubah', month_opened: 'Pengisian presensi bulan dibuka', month_closed: 'Pengisian presensi bulan ditutup', student_updated: 'Data santri diubah', class_transferred: 'Santri dipindahkan', class_updated: 'Kelas diubah', class_deactivated: 'Kelas dinonaktifkan', class_activated: 'Kelas diaktifkan', class_deleted: 'Kelas dihapus', lesson_draft_deleted: 'Draf pertemuan dihapus', report_draft_deleted: 'Draf rapor dihapus', teacher_attendance_deleted: 'Presensi guru dihapus', period_deleted: 'Periode dihapus', holiday_created: 'Hari libur ditambahkan', holiday_updated: 'Hari libur diubah', holiday_deleted: 'Hari libur dihapus', registration_created: 'Pendaftar dicatat', registration_updated: 'Data pendaftar diubah', registration_accepted: 'Pendaftar diterima', registration_rejected: 'Pendaftar ditolak', registration_cancelled: 'Pendaftaran dibatalkan', student_deleted: 'Santri dihapus', account_updated: 'Akun diubah', teacher_profile_updated: 'Data diri guru diubah', cohort_created: 'Angkatan dibuat', cohort_updated: 'Angkatan diubah', cohort_deleted: 'Angkatan dihapus', slot_created: 'Jadwal ditambahkan', slot_updated: 'Jadwal diubah', slot_deleted: 'Jadwal dihapus', uniform_updated: 'Seragam diubah', schedule_copied: 'Jadwal disalin', mudir_created: 'Mudir dicatat', mudir_updated: 'Data mudir diubah', mudir_deleted: 'Data mudir dihapus', signature_place_updated: 'Tempat penandatanganan diubah', created: 'Dibuat', updated: 'Diubah', saved: 'Disimpan', draft_saved: 'Draf disimpan', submitted: 'Diajukan atau dikirim', corrected: 'Pertemuan dikoreksi', returned: 'Dikembalikan', approved: 'Disahkan', revised: 'Revisi dibuat' } as Record<string, string>)[action] ?? action;
  }
  // Laporan kelas loads as soon as class, period and a full date are chosen; one class is chosen for the user.
  $effect(() => { if (activeView === 'laporan' && !reportClass && classes.length === 1) reportClass = classes[0].id; });
  $effect(() => {
    if (activeView !== 'laporan' || reportBusy || !reportClass || !/^\d{4}-\d{2}-\d{2}$/.test(reportDate)) return;
    if (`${reportClass}|${reportDate}|${reportPeriod}` !== reportKey) void loadClassReport(reportClass, reportDate, reportPeriod);
  });
  // Riwayat audit loads its first page when the view is first opened.
  // Presensi follows the chosen teacher and date (today by default) without a button press.
  $effect(() => {
    if (activeView !== 'presensi' || data.role === 'wali' || teacherBusy || !attendanceTeacher || !/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)) return;
    if (`${attendanceTeacher}|${attendanceDate}` !== teacherKey) untrack(() => void loadTeacherAttendance());
  });
  // Wali: each child's sent lessons are read once and shared by the daily card and the month summary.
  const guardianProgressCache = new Map<string, Promise<any[]>>();
  function guardianProgress(studentId: string) {
    let pending = guardianProgressCache.get(studentId);
    if (!pending) {
      pending = readJson(`/api/progress?studentId=${encodeURIComponent(studentId)}`);
      pending.catch(() => guardianProgressCache.delete(studentId));
      guardianProgressCache.set(studentId, pending);
    }
    return pending;
  }
  // A wali with one child goes straight to that child's rapor list.
  $effect(() => { if (activeView === 'rapor' && data.role === 'wali' && !cardStudent && students.length === 1 && !cardBusy) untrack(() => { cardStudent = students[0].id; void switchCardStudent(); }); });
  $effect(() => { if (activeView === 'audit' && data.role === 'admin' && !auditRequested && !auditBusy) { auditRequested = true; void loadAudit(); } });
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
  // Class rows (guru) jump to the chosen module with that class already selected.
  function openClassView(classId: string, view: 'pembelajaran' | 'laporan' | 'rapor', event: MouseEvent) {
    void navigateView(event, () => {
      if (view === 'pembelajaran' && lessonClass !== classId) { lessonClass = classId; void switchLessonClass(); }
      if (view === 'laporan') reportClass = classId;
      if (view === 'rapor') matrixWorkspace?.selectClass(classId);
    });
  }
  function openDashboardReport() { if (dashboard) openClassDetails(dashboard.classId); }
  function minutes(value: number | null) { return value === null ? '-' : `${Math.floor(value / 60)} jam ${value % 60} menit`; }
  async function loadTeacherAttendance(event?: SubmitEvent) {
    event?.preventDefault();
    if (teacherBusy) return;
    if (teacherDirty && !await confirmDiscard('Perubahan presensi belum disimpan. Abaikan perubahan?')) {
      if (teacherKey) [attendanceTeacher, attendanceDate] = teacherKey.split('|');
      return;
    }
    teacherKey = `${attendanceTeacher}|${attendanceDate}`;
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
  // Dashboard guru ranking: a name opens that santri's riwayat.
  function openStandingStudent(studentId: string, event: MouseEvent) {
    const student = students.find(item => item.id === studentId);
    if (student) void navigateView(event, () => studentDetail?.open(student, 'riwayat', null));
  }
  function reloadTeacherAttendance() { teacherKey = ''; return loadTeacherAttendance(); }
  // Admin recap row: open that guru's month in the presensi view above.
  async function openTeacherMonth(teacherId: string, month: string) {
    attendanceTeacher = teacherId; attendanceDate = month === todayIso().slice(0, 7) ? todayIso() : `${month}-01`;
    await tick(); document.getElementById('presensi-guru')?.scrollIntoView({ block: 'start' });
  }
  async function deleteTeacherAttendance() {
    const current = teacherReport?.current;
    if (!teacherReport || !current || teacherBusy || teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate) return;
    const name = accounts.find(account => account.id === attendanceTeacher)?.name ?? '';
    if (!await confirmAction(`Presensi ${name} pada ${formatDate(attendanceDate)} akan dihapus${teacherDirty ? ', termasuk perubahan yang belum disimpan' : ''}. Penghapusan tercatat di riwayat audit.`, 'Hapus presensi guru?', 'Hapus presensi', true)) return;
    teacherBusy = true; teacherMessage = ''; teacherError = false; reloadNeeded.teacher = false;
    try {
      const response = await request('/api/teacher-attendance', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ teacherId: attendanceTeacher, date: attendanceDate, version: current.version }) });
      if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.message || 'Presensi tidak dapat dihapus.'); }
      teacherReport.current = null; teacherDirty = false; teacherRevision++;
      teacherForm = { h: false, session1: false, session2: false, session3: false, ev: false, tb: false, arrival: '', departure: '', note: '' };
      const text = `Presensi ${name}, ${attendanceDate} dihapus.`;
      try { teacherReport = await readJson(`/api/teacher-attendance?${new URLSearchParams({ teacherId: attendanceTeacher, date: attendanceDate })}`); teacherMessage = text; }
      catch { reloadNeeded.teacher = true; teacherMessage = `${text} Rekap tidak dapat dimuat ulang.`; }
    } catch (err) { teacherError = true; teacherMessage = err instanceof Error ? err.message : 'Presensi tidak dapat dihapus.'; }
    finally { teacherBusy = false; await tick(); if (teacherMessage) document.getElementById('teacher-feedback')?.focus(); }
  }
  async function saveTeacherAttendance() {
    if (!teacherReport || teacherBusy || teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate) return;
    teacherBusy = true; teacherMessage = ''; teacherError = false; reloadNeeded.teacher = false;
    try {
      const response = await request('/api/teacher-attendance', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ teacherId: attendanceTeacher, date: attendanceDate, version: teacherReport.current?.version ?? null, ...teacherForm }) });
      if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.message || 'Presensi tidak dapat disimpan.'); }
      teacherReport.current = await response.json(); teacherDirty = false; teacherRevision++;
      const text = `Presensi tersimpan. ${accounts.find(account => account.id === attendanceTeacher)?.name ?? data.name}, ${attendanceDate}.`;
      try { teacherReport = await readJson(`/api/teacher-attendance?${new URLSearchParams({ teacherId: attendanceTeacher, date: attendanceDate })}`); teacherMessage = text; }
      catch { reloadNeeded.teacher = true; teacherMessage = 'Presensi tersimpan, tetapi rekap tidak dapat dimuat ulang.'; }
    } catch (err) { teacherError = true; teacherMessage = err instanceof Error ? err.message : 'Presensi tidak dapat disimpan.'; }
    finally { teacherBusy = false; await tick(); if (teacherMessage) document.getElementById('teacher-feedback')?.focus(); }
  }
  async function mayDiscardCard() { return !(cardDirty || cardReason.trim()) || await confirmDiscard('Nilai atau alasan pengembalian rapor belum disimpan. Abaikan perubahan?'); }
  function displayCard(value: ReportCard) {
    card = value; fieldErrors = {};
    cards = cards.map(item => item.id === value.id && item.version <= value.version ? {...item, state:value.state, version:value.version, averageTenths:value.averageTenths, grade:value.grade} : item);
    cardScores = Object.fromEntries(Object.entries(value.scores).map(([id, cents]) => [id, String(cents / 100)]));
    cardJilid = value.jilid; cardMemorization = value.memorization; cardAdvice = value.advice; cardReason = ''; cardReturning = false; cardDirty = false; cardNext = null; cardNextClass = null;
  }
  async function updateCardList() { cards = cardStudent ? await readJson(`/api/report-cards?studentId=${encodeURIComponent(cardStudent)}`) : []; reloadNeeded.card = false; }
  async function switchCardStudent() {
    if (!await mayDiscardCard()) { cardStudent = activeCardStudent; return; }
    activeCardStudent = cardStudent; cardReason = ''; card = null; cardDirty = false; cardBusy = true; cardMessage = ''; cardError = false;
    try {
      await updateCardList();
      // Wali only reads approved rapor: open the latest one instead of asking for a second choice.
      const latest = data.role === 'wali' ? approvedHistory(cards).at(-1) : undefined;
      if (latest) {
        try { displayCard(await lessonRequest(`/api/report-cards/${encodeURIComponent(latest.id)}`)); }
        catch (err) { cardError = true; cardMessage = errorText(err, 'Rapor tidak dapat dimuat.'); }
      }
    } catch (err) { cards = []; cardError = true; cardMessage = errorText(err, 'Daftar rapor tidak dapat dimuat.'); }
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
  // Rapor list and open card are one at a time: closing the card brings the class list back where it was.
  async function closeMatrixCard(event: MouseEvent) {
    event.preventDefault();
    if (cardBusy || !await mayDiscardCard()) return;
    card = null; cardScores = {}; cardReason = ''; cardDirty = false; fieldErrors = {}; cardMessage = ''; cardError = false;
    await tick(); document.getElementById('report-class-title')?.focus();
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
  async function saveCard() {
    if (!card || cardBusy) return;
    if (!validateAcademic('card', false)) return;
    cardBusy = true; cardMessage = ''; cardError = false; reloadNeeded.card = false;
    try {
      displayCard(await lessonRequest(`/api/report-cards/${encodeURIComponent(card.id)}`, 'PUT', { version: card.version, scores: cardScores, jilid: cardJilid, memorization: cardMemorization, advice: cardAdvice }));
      matrixRevision++;
      const text = `Draf rapor tersimpan. ${card?.studentName}, ${card?.schoolYear}, semester ${card?.semester}.`;
      try { await updateCardList(); cardMessage = text; } catch { reloadNeeded.card = true; cardMessage = 'Draf tersimpan, tetapi daftar rapor tidak dapat dimuat ulang.'; }
    } catch (err) { cardError = true; cardMessage = err instanceof Error ? err.message : 'Rapor tidak dapat disimpan.'; }
    finally { cardBusy = false; await tick(); if (cardMessage) document.getElementById('card-feedback')?.focus(); }
  }
  async function deleteCardDraft() {
    if (!card || cardBusy || card.state !== 'draft') return;
    const target = card;
    if (!await confirmAction(`Draf rapor ${target.studentName}, ${target.schoolYear}, semester ${target.semester}, revisi ${target.revision} akan dihapus permanen${cardDirty ? ', termasuk perubahan yang belum disimpan' : ''}. Penghapusan tercatat di riwayat audit.`, 'Hapus draf rapor?', 'Hapus draf', true)) return;
    cardBusy = true; cardMessage = ''; cardError = false; reloadNeeded.card = false;
    try {
      await lessonRequest(`/api/report-cards/${encodeURIComponent(target.id)}`, 'DELETE', { version: target.version });
      card = null; cardScores = {}; cardReason = ''; cardDirty = false; fieldErrors = {}; matrixRevision++;
      const text = `Draf rapor ${target.studentName} dihapus.`;
      try { await updateCardList(); cardMessage = text; } catch { reloadNeeded.card = true; cardMessage = `${text} Daftar rapor tidak dapat dimuat ulang.`; }
    } catch (err) { cardError = true; cardMessage = err instanceof Error ? err.message : 'Draf rapor tidak dapat dihapus.'; }
    finally { cardBusy = false; await tick(); if (cardMessage) document.getElementById('card-feedback')?.focus(); }
  }
  async function actOnCard(action: 'submit' | 'return' | 'approve' | 'revise') {
    // Submitting saves pending edits first, like "Kirim pertemuan"; other actions need a saved card.
    if (!card || cardBusy || (cardDirty && action !== 'submit')) return;
    if (action === 'submit' && !validateAcademic('card', true)) return;
    const saveFirst = action === 'submit' && cardDirty;
    const actions = {submit:['Ajukan rapor', 'Nilai akan dikirim untuk diperiksa dan tidak dapat diedit sampai dikembalikan.'], return:['Kembalikan rapor', 'Guru dapat memperbaiki rapor berdasarkan alasan pengembalian.'], approve:['Sahkan rapor', 'Rapor disahkan beserta rekap kehadiran saat ini. Wali dapat melihatnya.'], revise:['Buat revisi', 'Draf revisi baru dibuat. Rapor yang telah disahkan tetap tersimpan.']};
    const gradeLine = (action === 'submit' || action === 'approve') && cardResultText ? `${cardResultText}. ` : '';
    if (!await confirmAction(`${card.studentName}, ${card.schoolYear}, semester ${card.semester}, revisi ${card.revision}. ${gradeLine}${saveFirst ? 'Perubahan yang belum disimpan ikut disimpan. ' : ''}${actions[action][1]}`, `${actions[action][0]}?`, actions[action][0])) return;
    cardBusy = true; cardMessage = ''; cardError = false;
    let saved = false;
    try {
      if (saveFirst) {
        displayCard(await lessonRequest(`/api/report-cards/${encodeURIComponent(card.id)}`, 'PUT', { version: card.version, scores: cardScores, jilid: cardJilid, memorization: cardMemorization, advice: cardAdvice }));
        saved = true; matrixRevision++;
      }
      if (!card) return;
      displayCard(await lessonRequest(`/api/report-cards/${encodeURIComponent(card.id)}/action`, 'POST', { action, version: card.version, reason: cardReason }));
      matrixRevision++;
      let text = action === 'submit' ? 'Rapor diajukan.' : action === 'return' ? 'Rapor dikembalikan.' : action === 'approve' ? 'Rapor disahkan.' : 'Draf revisi dibuat.';
      if (action === 'approve' && card) {
        // Keep the admin moving through the class: name what still waits and offer the next one.
        try {
          const queue = await matrixWorkspace?.submittedQueue(card);
          if (queue) { cardNext = queue.next; text += queue.count ? ` ${queue.count} rapor lagi menunggu pengesahan di kelas ini.` : ' Tidak ada lagi rapor yang menunggu pengesahan di kelas ini.'; }
          if (queue && !queue.count) {
            // The class is done: offer the next class still waiting, from the dashboard queue.
            const done = card;
            await loadTasks();
            cardNextClass = tasks?.pending.find(group => !(group.className === done.className && group.schoolYear === done.schoolYear && group.semester === done.semester)) ?? null;
          }
        } catch { /* the approval itself succeeded; the queue hint is optional */ }
      }
      try { await updateCardList(); cardMessage = text; } catch { reloadNeeded.card = true; cardMessage = `${text} Daftar rapor tidak dapat dimuat ulang.`; }
    } catch (err) {
      cardError = true;
      const reason = err instanceof Error ? err.message : 'Tindakan rapor gagal.';
      cardMessage = saved ? `Draf tersimpan, tetapi rapor belum diajukan. ${reason}` : reason;
      if (saved) try { await updateCardList(); } catch { reloadNeeded.card = true; }
    }
    finally { cardBusy = false; await tick(); if (cardMessage) document.getElementById('card-feedback')?.focus(); }
  }
</script>

{#snippet cardNotes()}{#if card}<dl class="report-notes">{#if data.role === 'wali'}<div><dt>Nasihat wali kelas</dt><dd>{card.advice || '-'}</dd></div>{/if}{#if card.jilid}<div><dt>Jilid</dt><dd>{card.jilid}</dd></div>{/if}<div><dt>Capaian hafalan</dt><dd>{card.memorization || '-'}</dd></div>{#if data.role !== 'wali'}<div><dt>Nasihat wali kelas</dt><dd>{card.advice || '-'}</dd></div>{/if}</dl>{/if}{/snippet}
{#snippet dashboardFilters()}
<form class="dashboard-filters" onsubmit={loadDashboard}>
        <label class="month-field">Bulan<select value={dashboardMonth.slice(5, 7)} required disabled={dashboardBusy} onchange={event => { dashboardMonth = `${dashboardMonth.slice(0, 4)}-${event.currentTarget.value}`; }}>{#each monthNames as name, index}<option value={String(index + 1).padStart(2, '0')}>{name}</option>{/each}</select></label>
        <label class="year-field">Tahun<select value={dashboardMonth.slice(0, 4)} required disabled={dashboardBusy} onchange={event => { dashboardMonth = `${event.currentTarget.value}-${dashboardMonth.slice(5, 7)}`; }}>{#each dashboardYears as year}<option value={String(year)}>{year}</option>{/each}</select></label>
        {#if data.role !== 'wali'}<label>Kelas<select bind:value={dashboardClass} disabled={dashboardBusy}><option value="">Semua kelas yang dapat diakses</option>{#each classes as cls}<option value={cls.id}>{cls.name}{cls.active ? '' : ' (nonaktif)'}</option>{/each}</select></label>{/if}
        <button class="outline" disabled={dashboardBusy}>{dashboardBusy ? 'Memuat...' : 'Muat ulang'}</button>
      </form>
{/snippet}
{#snippet cardResult()}{#if cardResultNow}<dl class="report-result-summary"><div><dt>Rata-rata nilai</dt><dd>{formatScore(cardResultNow.averageTenths / 10,1)}</dd></div><div><dt>Predikat</dt><dd>{cardResultNow.grade}</dd></div></dl>{/if}{/snippet}
{#snippet fieldError(id: string)}
  {#if fieldErrors[id]}<small class="field-error" id={`${id}-error`}>{inlineError(id, fieldErrors[id])}</small>{/if}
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
  {#if dirtyForms[target]}<p class="workspace-hint dirty-hint">Ada isian yang belum disimpan.</p>{/if}
  <div id={'feedback-' + target} tabindex="-1" class:notice={feedbackTarget === target && !!(busy || message)} role={feedbackTarget === target && failed ? 'alert' : 'status'} aria-atomic="true">{#if feedbackTarget === target}{busy ? 'Sedang memproses tindakan Anda...' : message}{#if failed && !busy && failedStatus !== 403 && target !== 'password-change'}<button class="outline" disabled={retryBusy} onclick={() => retryList('master')}>Periksa daftar terbaru</button>{/if}{/if}</div>
{/snippet}

<svelte:head><title>{currentTitle} | RJI Smart TPQ</title></svelte:head>
<ConfirmationDialog bind:this={confirmation}/>
<div class="app-shell access-shell">
  <!-- Views live in the hash, so the skip link moves focus instead of navigating. -->
  <a class="skip-link" href="#main-content" inert={menuOpen} onclick={event => { event.preventDefault(); document.querySelector<HTMLElement>('#main-content h1')?.focus(); }}>Lewati ke konten</a>
  {#if menuOpen}<button class="backdrop" aria-label="Tutup navigasi" onclick={() => closeMenu()}></button>{/if}
  <aside id="access-navigation" class:open={menuOpen} class="sidebar" aria-label="Navigasi utama">
    <div class="brand"><img class="rji-brand-mark" src={rjiMark} width="42" height="42" alt=""/><div><strong>RJI Smart TPQ</strong><span>Riyadhul Jannah Indonesia</span>{#if mudirName}<span class="side-mudir">Mudir: {mudirName}</span>{/if}</div><button class="close-nav icon-button" aria-label="Tutup navigasi" onclick={() => closeMenu()}><X size={20}/></button></div>
    <nav aria-label="Menu utama">{#each navigationGroups as group}
      {@const items = availableNavigation.filter(item => group.ids.includes(item.id))}
      {#if items.length}<div class="navigation-group"><p class="side-caption">{group.label}</p>
        {#each items as item}<a href={'#' + (item.hash ?? item.id)} class:active={activeView === item.id} aria-current={activeView === item.id ? 'page' : undefined} onclick={(event) => navigateView(event)}><item.icon size={18} strokeWidth={1.8} aria-hidden="true"/><span>{item.label}</span></a>{/each}
      </div>{/if}
    {/each}</nav>
    <div class="side-footer">RJI Smart TPQ | Riyadhul Jannah Indonesia</div>
  </aside>
  <div class="main-area" inert={menuOpen}>
    <header class="topbar"><div class="top-left"><button class="mobile-menu icon-button" aria-label="Buka navigasi" aria-controls="access-navigation" aria-expanded={menuOpen} onclick={openMenu}><Menu size={22}/></button><span class="org-identity"><span class="org-name">{institutionName}</span>{#if mudirName}<span class="org-mudir">Mudir: {mudirName}</span>{/if}</span><strong>{currentTitle}</strong></div><div class="top-right"><div class="profile"><div class="avatar">{nameInitial(data.name)}</div><div class="profile-text"><strong>{data.name}</strong><span>{data.role === 'admin' ? 'Admin' : data.role === 'guru' ? 'Guru / Wali Kelas' : 'Wali Santri'}</span></div></div><button class="outline" onclick={signOut} disabled={matrixBusy || busy || lessonBusy || cardBusy || teacherBusy || historyBusy || teacherHistoryBusy}>Keluar</button></div></header>
    <main id="main-content" class="access-page" class:dashboard-page={activeView === 'ringkasan'} class:workspace-page={activeView !== 'ringkasan'}>
      <div class="page-heading access-heading"><div><h1 tabindex="-1">{activeView === 'ringkasan' ? `Assalamu'alaikum, ${data.name}` : currentTitle}</h1><p>{activeView === 'ringkasan' ? 'Pantau pembelajaran dan perkembangan santri dalam satu tempat.' : viewDescriptions[activeView]}</p>{#if activeView === 'ringkasan'}<p class="dashboard-identity">{institutionName}{#if mudirName}{' · '}<span class="identity-mudir">Mudir: {mudirName}</span>{/if}</p>{/if}</div></div>
      {#if busy && !feedbackTarget}<p class="workspace-hint" role="status">Sedang memproses tindakan Anda...</p>{/if}
      {#if message && !feedbackTarget}<div class="notice" role={failed ? 'alert' : 'status'}>{message}</div>{/if}
      {#if sessionExpired}<div class="notice warning" role="alert">Sesi berakhir. Isian Anda tetap tersedia. <a href="/login" target="_blank" rel="noopener">Masuk kembali di tab baru</a></div>{/if}
  {#if loading}<section class="panel dashboard-loading" aria-busy="true"><p role="status">Memuat data TPQ...</p><div class="loading-placeholder" aria-hidden="true"></div></section>
      {:else if initialError}<section class="panel dashboard-error"><h2>Data gagal dimuat</h2><p role="alert">{initialError}</p><button class="primary" onclick={loadInitialData}>Coba lagi</button></section>
      {:else}
      {#if (activeView === 'pembelajaran' || activeView === 'laporan') && !classes.length}
        <div class="notice">Belum ada kelas dalam cakupan akses Anda. {#if data.role === 'admin'}<a href="#kelas" onclick={(event) => navigateView(event)}>Tambahkan kelas</a> untuk memulai.{:else}Hubungi pengelola untuk memeriksa penugasan kelas.{/if}</div>
      {:else if activeView === 'rapor' && !students.length}
        <div class="notice">Belum ada santri dalam cakupan akses Anda. {#if data.role === 'admin'}<a href="#santri-terakses" onclick={(event) => navigateView(event)}>Buka pengelolaan santri</a>.{:else}Hubungi pengelola untuk memeriksa hubungan akses Anda.{/if}</div>
      {/if}
    <!-- Wali sees the child cards instead; a lone 'Santri aktif' count adds nothing there. -->
    {#if activeView === 'ringkasan' && data.role === 'wali'}<GuardianToday {request} {students} progress={guardianProgress}/>{/if}
    {#if activeView === 'ringkasan' && data.role !== 'wali'}
      <DashboardTasks role={data.role} {tasks} busy={tasksBusy} error={tasksError} onretry={loadTasks} onrecord={goToday} onpending={goPending}
        today={todayIso()} {monitoring} {monitoringError} ondate={changeMonitorDate} onstudent={(event, id) => openStandingStudent(id, event)} onteacher={openMonitorTeacher} onclassday={openMonitorClass}/>
      <h2 class="overview-title">Data yang dapat diakses</h2>
      <div class="access-overview" aria-label="Ringkasan data yang dapat diakses">
        <div><Users size={20}/><span>Santri aktif<strong>{students.filter(student => student.active).length}</strong></span></div>
        <div><School size={20}/><span>Kelas yang dapat diakses<strong>{classes.length}</strong></span></div>
        {#if data.role === 'admin'}<div><UserCheck size={20}/><span>Guru aktif<strong>{accounts.filter(account => account.role === 'guru' && account.enabled).length}</strong></span></div>{/if}
      </div>
      {#if data.role === 'guru'}<ClassStandings {request} onopen={openStandingStudent}/>{/if}
    {/if}
    <section class="panel dashboard-panel" id="ringkasan" hidden={activeView !== 'ringkasan'}>
      <h2>Ringkasan pembelajaran</h2>
      <p class="muted">{data.role === 'wali' ? 'Hanya santri yang terhubung dengan akun Anda.' : data.role === 'guru' ? 'Hanya kelas yang ditugaskan kepada Anda.' : 'Semua kelas yang dapat diakses admin.'} Hanya pertemuan terkirim yang dihitung.</p>
      {#if data.role !== 'wali'}{@render dashboardFilters()}{/if}
      {#if filtersChanged && !dashboardBusy}<p class="filter-pending" role="status">Ringkasan masih menampilkan filter sebelumnya. Pilih Muat ulang untuk mencoba lagi.</p>{/if}
      <p class="dashboard-status" class:visually-hidden={!dashboardBusy} role="status">{dashboardBusy ? 'Memperbarui ringkasan pembelajaran...' : dashboard && !dashboardError ? `Ringkasan ${monthLabel(dashboard.month)} ditampilkan.` : ''}</p>
      {#if dashboardError}<div class="dashboard-error"><p role="alert">{dashboardError}{dashboard ? ' Hasil terakhir masih ditampilkan; pembaruan belum berhasil.' : ''}</p><button class="outline" disabled={dashboardBusy} onclick={retryDashboard}>Coba lagi</button></div>{/if}
      {#if data.role === 'wali' && !(dashboard && students.length)}{@render dashboardFilters()}{/if}
      {#if dashboard}
        <div class="dashboard-result" aria-busy={dashboardBusy}>
        <h3>Hasil: {monthLabel(dashboard.month)} &middot; {data.role === 'wali' ? 'Santri terhubung' : dashboard.classId ? classes.find(cls => cls.id === dashboard?.classId)?.name ?? 'Kelas terpilih' : 'Semua kelas yang dapat diakses'}</h3>
        {#if data.role === 'wali' && students.length}
          <GuardianOverview {students} progress={guardianProgress} month={dashboard.month} monthLabel={monthLabel(dashboard.month)} {request} onhistory={(student, event) => navigateView(event, () => studentDetail?.open(student, 'riwayat', null))} onrapor={(studentId, cardId, event) => navigateView(event, () => openMatrixCard(studentId, cardId))}/>
          <h4 class="wali-month-title">Lihat bulan lain</h4>{@render dashboardFilters()}
        {:else}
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
        <div class="trend-row"><span>Tanggal {(item.week - 1) * 7 + 1}-{Math.min(item.week * 7, new Date(Number(dashboard.month.slice(0, 4)), Number(dashboard.month.slice(5, 7)), 0).getDate())}</span>{#if item.records}<div class="trend-bars"><div class="trend-line"><span>Kehadiran</span><div class="trend-track"><div class="trend-fill" style:width={`${item.attendancePercent ?? 0}%`}></div></div><strong>{item.attendancePercent === null ? '-' : `${item.attendancePercent}%`}</strong></div><div class="trend-line"><span>Kelancaran</span><div class="trend-track"><div class="trend-fill fluency" style:width={`${item.fluencyPercent ?? 0}%`}></div></div><strong>{item.fluencyPercent === null ? '-' : `${item.fluencyPercent}%`}</strong></div></div><small>{item.records} catatan</small>{:else}<p class="trend-empty">Belum ada catatan.</p>{/if}</div>
      {/each}</div>
    </div>{/if}
{#if data.role === 'wali' ? dashboard.records > 0 : classes.length > 0}<div class="dashboard-classes">{#if data.role !== 'wali'}<h2>Rekap per kelas</h2><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap card-wrap" role="region" aria-label="Rekap pembelajaran per kelas" tabindex="0"><table class="card-table"><thead><tr><th>Kelas</th><th>Catatan</th><th>Hadir</th><th>Kehadiran</th><th>Kelancaran</th><th>Aksi</th></tr></thead><tbody>{#each dashboard.classes as cls}<tr><td class="card-title">{cls.name}</td><td data-label="Catatan">{cls.records}</td><td data-label="Hadir">{cls.hadir}</td><td data-label="Kehadiran">{cls.attendancePercent === null ? '-' : `${cls.attendancePercent}%`}</td><td data-label="Kelancaran">{cls.fluencyPercent === null ? '-' : `${cls.fluencyPercent}%`}</td><td class="card-wide">{#if !reportBusy && !dashboardBusy}<a href="#laporan-kelas" onclick={(event) => navigateView(event, () => openClassDetails(cls.id))} aria-label={`Lihat laporan ${cls.name}`}>Lihat laporan</a>{/if}</td></tr>{:else}<tr><td colspan="6" class="empty">Tidak ada kelas dalam cakupan ini.</td></tr>{/each}</tbody></table></div>{#if dashboard.offset > 0 || dashboard.hasMore}<div class="form-actions"><button class="outline" disabled={dashboardBusy || dashboard.offset === 0} onclick={() => dashboard && loadDashboardPage(Math.max(0, dashboard.offset - 50), dashboard.month, dashboard.classId)}>Sebelumnya</button><button class="outline" disabled={dashboardBusy || !dashboard.hasMore} onclick={() => dashboard && loadDashboardPage(dashboard.offset + 50, dashboard.month, dashboard.classId)}>Berikutnya</button></div>{/if}{/if}{#if data.role === 'wali'}<p><a href="#santri-terakses" onclick={(event) => navigateView(event)}>Lihat riwayat santri</a></p>{:else if reportBusy || dashboardBusy}<p class="muted">Laporan sedang dimuat.</p>{:else}<p><a href="#laporan-kelas" onclick={(event) => navigateView(event, openDashboardReport)}>{dashboard.classId ? 'Buka rincian kelas dan bulan ini' : 'Pilih kelas untuk melihat rincian bulan ini'}</a></p>{/if}</div>{/if}</div>{/if}</div>{/if}</section>
    <section class="panel compact-panel account-panel" id="kata-sandi" hidden={activeView !== 'kata-sandi'}><div class="account-intro"><h2>Ubah kata sandi saya</h2><p class="muted">Masukkan kata sandi saat ini dan kata sandi baru minimal {PASSWORD_MIN} karakter; sesi lain akan berakhir.</p></div><form use:protectForm id="password-change" onsubmit={changePassword}><fieldset class="mutation-fields" disabled={busy && feedbackTarget === 'password-change'}><div class="form-grid"><label>Kata sandi saat ini<PasswordField name="currentPassword" autocomplete="current-password" required /></label><label>Kata sandi baru<PasswordField name="newPassword" minlength={PASSWORD_MIN} maxlength={PASSWORD_MAX} autocomplete="new-password" required /></label><label>Ulangi kata sandi baru<PasswordField name="confirmation" minlength={PASSWORD_MIN} maxlength={PASSWORD_MAX} autocomplete="new-password" required /></label></div><div class="form-actions"><button class="primary" disabled={busy}>Ubah kata sandi</button></div></fieldset>{@render actionFeedback('password-change')}</form></section>
    {#if data.role}
      <div id="jadwal" hidden={activeView !== 'jadwal'}><ScheduleWorkspace bind:this={scheduleWorkspace} {periods} {classes} admin={data.role === 'admin'} guardian={data.role === 'wali'} {request} confirm={options => confirmation.ask(options)} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.schedule = dirty; recordBusy.schedule = pending; }}/></div>
    {/if}
    {#if data.role === 'guru' && data.id}
      <section class="panel compact-panel" id="profil-saya" hidden={activeView !== 'profil'} aria-label="Profil saya"><TeacherProfile bind:this={myProfile} teacherId={data.id} self {request} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.myProfile = dirty; recordBusy.myProfile = pending; }}/></section>
    {/if}
    {#if data.role === 'admin'}
      <div hidden={activeView !== 'periode'}><PeriodWorkspace bind:this={periodWorkspace} {periods} {request} confirm={options => confirmation.ask(options)} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.period = dirty; recordBusy.period = pending; }} onsaved={refresh}/></div>
      <div id="mudir" hidden={activeView !== 'mudir'}><MudirWorkspace bind:this={mudirWorkspace} {periods} {request} confirm={options => confirmation.ask(options)} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.mudir = dirty; recordBusy.mudir = pending; }} oncurrent={name => mudirName = name}/></div>
      <div id="guru" hidden={activeView !== 'guru'}><TeacherWorkspace bind:this={teacherWorkspace} {classes} {request} confirm={options => confirmation.ask(options)} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.teacher = dirty; recordBusy.teacher = pending; }} onsaved={refresh}/></div>
      <div id="akun-akses" hidden={activeView !== 'akun'}><AccountWorkspace bind:this={accountWorkspace} {accounts} {links} {students} {request} confirm={options => confirmation.ask(options)} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.account = dirty; recordBusy.account = pending; }} onsaved={refresh}/></div>
      <div id="rekap" hidden={activeView !== 'rekap'}>{#if activeView === 'rekap' || rekapOpened}<TpqRecap {request} {periods} />{/if}</div>
      {#if data.role === 'admin'}<div id="pendaftaran" hidden={activeView !== 'pendaftaran'}>{#if activeView === 'pendaftaran' || registrationOpened}<RegistrationWorkspace bind:this={registrationWorkspace} {request} {classes} {accounts} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.registration = dirty; recordBusy.registration = pending; }} onsaved={refresh}/>{/if}</div>{/if}
      <section class="panel" id="audit" hidden={activeView !== 'audit'}><h2 class="visually-hidden">Riwayat audit</h2><p class="muted">Perubahan penting dan pelakunya; kata sandi tidak ditampilkan.</p><div class="workspace-toolbar audit-filters"><div class="form-grid"><label>Modul<select bind:value={auditCategory} onchange={() => loadAudit()} disabled={auditBusy || auditDetailBusy}><option value="">Semua modul</option>{#each auditModules as module}<option value={module}>{auditModule(module)}</option>{/each}</select></label><label>Pelaku<select bind:value={auditActor} onchange={() => loadAudit()} disabled={auditBusy || auditDetailBusy}><option value="">Semua pelaku</option>{#each accounts as account}<option value={account.id}>{account.name}</option>{/each}</select></label></div><div class="form-actions"><button class="outline" disabled={auditBusy || auditDetailBusy} onclick={() => loadAudit()}>{auditBusy ? 'Memuat...' : 'Muat ulang'}</button></div></div>{#if auditError}<p role="alert">{auditError} {audit ? 'Hasil terakhir masih ditampilkan.' : ''}</p>{/if}{#if auditBusy}<p role="status">Memuat riwayat audit...</p>{/if}{#if audit}<p class="table-scroll-hint card-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap card-wrap" role="region" aria-label="Riwayat audit" tabindex="0"><table class="card-table"><thead><tr><th>Waktu</th><th>Pelaku</th><th>Modul</th><th>Tindakan</th><th>Subjek</th></tr></thead><tbody>{#each audit.items as item}<tr><td data-label="Waktu">{new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(item.created_at))}</td><td data-label="Pelaku">{item.actorName}</td><td data-label="Modul">{auditModule(item.category)}</td><td data-label="Tindakan">{auditAction(item.action)}{#if item.correctionReason}<small class="under">Alasan: {item.correctionReason}</small>{/if}{#if item.category === 'pembelajaran' && item.action === 'corrected'}<button class="outline audit-detail" disabled={auditBusy || auditDetailBusy} onclick={() => loadAuditDetail(item.id)} aria-label={`Lihat perubahan ${item.target}`}>Lihat perubahan</button>{/if}</td><td class="card-title">{auditTarget(item.target)}</td></tr>{:else}<tr><td colspan="5" class="empty">{auditCategory || auditActor ? 'Tidak ada catatan audit untuk filter ini.' : 'Belum ada catatan audit.'}</td></tr>{/each}</tbody></table></div>{#if auditDetailBusy}<p role="status">Memuat detail koreksi...</p>{/if}{#if auditDetailError}<p role="alert">{auditDetailError}</p>{/if}{#if auditDetail}<div class="annual-summary"><h3>Detail koreksi: {auditDetail.className} · {formatDate(auditDetail.date)}, pertemuan {auditDetail.number}</h3><p class="muted">Oleh {auditDetail.actorName} pada {new Intl.DateTimeFormat('id-ID', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(auditDetail.createdAt))}. Alasan: {auditDetail.reason}</p>{#each auditDetail.changes as change}<h4>{change.name} · {nisText(change.nis)}</h4><p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label={`Perubahan ${change.name}`} tabindex="0"><table><thead><tr><th>Bagian</th><th>Sebelum</th><th>Sesudah</th></tr></thead><tbody>{#each change.fields as field}<tr><td>{field.field}</td><td class="audit-value">{field.before ?? '-'}</td><td class="audit-value">{field.after ?? '-'}</td></tr>{/each}</tbody></table></div>{:else}<p>Tidak ada nilai yang berubah.</p>{/each}<div class="form-actions"><button class="outline" onclick={() => auditDetail = null}>Tutup detail</button></div></div>{/if}{#if audit.offset > 0 || audit.hasMore}<div class="form-actions audit-pager"><span class="muted">{audit.items.length ? `Menampilkan ${audit.offset + 1}–${audit.offset + audit.items.length}` : ''}</span><button class="outline" disabled={auditBusy || auditDetailBusy || audit.offset === 0} onclick={() => audit && loadAudit(Math.max(0, audit.offset - audit.limit))}>Sebelumnya</button><button class="outline" disabled={auditBusy || auditDetailBusy || !audit.hasMore} onclick={() => audit && loadAudit(audit.offset + audit.limit)}>Berikutnya</button></div>{/if}{/if}</section>
    {/if}
    <div hidden={activeView !== 'kelas'}><ClassWorkspace bind:this={classWorkspace} {classes} {students} {periods} admin={data.role === 'admin'} route={classRoute} ondetail={(student, tab, trigger) => studentDetail?.open(student, tab, trigger)} {request} confirm={options => confirmation.ask(options)} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.class = dirty; recordBusy.class = pending; }} onsaved={refresh} onopen={openClassView}/></div>
    <div id="santri-terakses" hidden={activeView !== 'santri'}><div id="data-santri">
      <StudentWorkspace bind:this={studentWorkspace} {students} {classes} role={data.role ?? ''} {request} confirm={options => confirmation.ask(options)} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.student = dirty; recordBusy.student = pending; }} onsaved={refresh} ondetail={(student, tab, trigger) => studentDetail?.open(student, tab, trigger)} onimport={openImport}/>
      {#if data.role === 'admin'}
      <ImportDialog bind:this={csvDialog} id="student-csv" title="Impor santri baru" step={csvStep} busy={busy && feedbackTarget === 'student-csv'} onrequestclose={() => closeImport('csv')}>
        {#if csvStep < 3}<p class="muted">CSV UTF-8 dengan header NIS,Nama,Kelas; kosongkan NIS untuk ID sementara. Nama kelas harus sama persis dengan kelas yang ada. Maksimal 500 santri dan 200 KB. Semua santri baru akan berstatus aktif.</p><form id="student-csv-form" onsubmit={submitImport}><div class="form-grid"><FilePicker id="student-csv-file" label="Berkas CSV" accept=".csv,text/csv" onchange={selectImport} disabled={busy} selected={!!importCsv}/><label>Tanggal mulai kelas<input type="date" bind:value={importDate} disabled={busy} onchange={() => { importConfirmed = false; importMessage = ''; }} required/><DateHint value={importDate}/></label></div>{#if importCsv}<p class="import-preview-title" tabindex="-1" data-step-focus>{importPreview.valid.length} baris siap diperiksa.</p>{#if importIssues.length}<ul>{#each importIssues as issue}<li>{issue}</li>{/each}</ul>{:else}<p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Pratinjau impor santri" tabindex="0"><table><thead><tr><th>NIS</th><th>Nama</th><th>Kelas</th></tr></thead><tbody>{#each importPreview.valid as row}<tr><td>{row.id || 'ID sementara akan dibuat'}</td><td>{row.name}</td><td>{row.className}</td></tr>{/each}</tbody></table></div><label class="import-confirmation"><input type="checkbox" bind:checked={importConfirmed} disabled={busy}/><span>Saya telah memeriksa identitas, kelas, tanggal mulai, dan status aktif.</span></label>{/if}{/if}</form>{/if}
        {@render reloadFeedback('master')}<div class="import-feedback" role={importError || (importCsv && importIssues.length) ? 'alert' : 'status'} aria-atomic="true">{busy && feedbackTarget === 'student-csv' ? 'Sedang memproses impor...' : importMessage}</div>
        {#snippet actions()}{#if csvStep === 3}<button class="primary" type="button" onclick={() => closeImport('csv')}>Selesai</button>{:else}<button class="outline" type="button" disabled={busy} onclick={() => closeImport('csv')}>Batal</button><button class="primary" form="student-csv-form" disabled={busy || !importCsv || !importPreview.valid.length || importPreview.valid.length > 500 || importIssues.length > 0 || !importConfirmed}>Impor santri</button>{/if}{/snippet}
      </ImportDialog>
      <ImportDialog bind:this={profileDialog} id="student-profile-import" title="Impor biodata santri" step={profileStep} busy={profileImportBusy} onrequestclose={() => closeImport('profile')}>
        {#if profileStep < 3}<p class="muted">CSV UTF-8 dengan kolom NIS dan satu atau lebih judul kolom biodata, misalnya Nama panggilan, Jenis kelamin, Tanggal lahir, Nama ayah. Tanggal ditulis TTTT-BB-HH; jenis kelamin L/P atau Laki-laki/Perempuan; sel kosong atau tanda - dilewati. Hanya isian yang masih kosong yang diisi; data yang sudah tersimpan tidak ditimpa. Kolom lain seperti NIK ditolak. Maksimal 500 santri dan 300 KB.</p><div class="form-grid"><FilePicker id="student-profile-file" label="Berkas CSV" accept=".csv,text/csv" onchange={selectProfileImport} disabled={profileImportBusy} selected={!!profileImportCsv}/></div>{#if profileImportPreview}<h3 tabindex="-1" data-step-focus>Pratinjau biodata</h3><p>{profileImportPreview.students} santri cocok; {profileImportPreview.fields} isian akan diisi. {profileImportPreview.conflicts} isian berbeda dengan data tersimpan dan tidak diubah. {profileImportPreview.issues.length} masalah.</p>{#if profileImportPreview.issues.length}<ul>{#each profileImportPreview.issues as issue}<li>{issue}</li>{/each}</ul>{/if}<p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Pratinjau impor biodata" tabindex="0"><table><thead><tr><th>NIS</th><th>Nama</th><th>Akan diisi</th><th>Berbeda, tidak diubah</th></tr></thead><tbody>{#each pageItems(profileImportPreview.rows, profileImportPage) as row}<tr><td>{row.nis}</td><td>{row.name}</td><td>{row.fill.join(', ') || '-'}</td><td>{row.conflicts.join(', ') || '-'}</td></tr>{:else}<tr><td colspan="4" class="empty">Tidak ada santri yang cocok.</td></tr>{/each}</tbody></table></div><Pagination total={profileImportPreview.rows.length} bind:page={profileImportPage} noun="santri" label="Halaman pratinjau biodata"/>{#if !profileImportPreview.issues.length && profileImportPreview.fields}<label class="import-confirmation"><input type="checkbox" bind:checked={profileImportConfirmed} disabled={profileImportBusy}/><span>Saya telah memeriksa kecocokan NIS dan isian biodata yang akan disimpan.</span></label>{/if}{/if}{/if}
        <div class="import-feedback" role={profileImportError || profileImportPreview?.issues.length ? 'alert' : 'status'} aria-atomic="true">{profileImportBusy ? 'Sedang memproses impor...' : profileImportMessage}</div>
        {#snippet actions()}{#if profileStep === 3}<button class="primary" type="button" onclick={() => closeImport('profile')}>Selesai</button>{:else}<button class="outline" type="button" disabled={profileImportBusy} onclick={() => closeImport('profile')}>Batal</button>{#if profileImportPreview}<button class="primary" type="button" disabled={profileImportBusy || !profileImportConfirmed || profileImportPreview.issues.length > 0 || !profileImportPreview.fields} onclick={() => runProfileImport(true)}>Simpan biodata</button>{:else}<button class="primary" type="button" disabled={profileImportBusy || !profileImportCsv} onclick={() => runProfileImport(false)}>Periksa pratinjau</button>{/if}{/if}{/snippet}
      </ImportDialog>
      <ImportDialog bind:this={historyDialog} id="student-history-import" title="Impor riwayat presensi santri" step={historyStep} busy={historyBusy} onrequestclose={() => closeImport('history')}>
        {#if historyStep < 3}<p class="muted">Pilih berkas XLSX, kelas dan tab sumber. Tahun sumber 2026. Tanda titik berarti hadir; sel kosong tidak diimpor. Nama santri dan nilai KLS harus cocok persis dengan data kelas; periksa penempatan pada tanggal pertemuan. Data capaian dan kelancaran tetap kosong.</p><div class="form-grid"><FilePicker id="student-history-file" label="Berkas XLSX" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onchange={selectHistory} disabled={historyBusy} selected={!!historyFile}/><label>Kelas<select bind:value={historyClass} onchange={changeHistoryContext} disabled={historyBusy}><option value="">Pilih kelas</option>{#each classes as cls}<option value={cls.id}>{cls.name}{cls.active ? '' : ' (nonaktif)'}</option>{/each}</select></label><label>Nama tab<input bind:value={historySheet} oninput={changeHistoryContext} placeholder="Contoh: Angk. 1" disabled={historyBusy}/></label></div>{#if historyPreview}<h3 tabindex="-1" data-step-focus>Pratinjau {historyPreview.sheet} · {historyPreview.className}</h3><p>{historyPreview.entries.length} catatan; {historyPreview.issues.length} masalah. Periksa seluruh data sebelum menyimpan.</p>{#if historyPreview.issues.length}<ul>{#each historyPreview.issues as issue}<li>{issue}</li>{/each}</ul>{/if}<p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Pratinjau riwayat presensi" tabindex="0"><table><thead><tr><th>Tanggal</th><th>NIS</th><th>Santri</th><th>Kehadiran</th></tr></thead><tbody>{#each historyPreview.entries as item}<tr><td>{formatDate(item.date)}</td><td>{item.nis}</td><td>{item.name}</td><td>{item.attendance}</td></tr>{/each}</tbody></table></div>{/if}{/if}
        <div class="import-feedback" role={historyError || historyPreview?.issues.length ? 'alert' : 'status'} aria-atomic="true">{historyBusy ? 'Sedang memproses impor...' : historyMessage}</div>
        {#snippet actions()}{#if historyStep === 3}<button class="primary" type="button" onclick={() => closeImport('history')}>Selesai</button>{:else}<button class="outline" type="button" disabled={historyBusy} onclick={() => closeImport('history')}>Batal</button>{#if historyPreview}<button class="primary" type="button" disabled={historyBusy || historyPreview.issues.length > 0 || historyPreview.entries.length === 0} onclick={() => runHistory(true)}>Simpan riwayat yang diperiksa</button>{:else}<button class="primary" type="button" disabled={historyBusy || !historyFile || !historyClass || !historySheet} onclick={() => runHistory(false)}>Periksa pratinjau</button>{/if}{/if}{/snippet}
      </ImportDialog>
      {/if}
    </div></div>
    {#snippet studentHistory()}<p class="muted">Hanya pertemuan yang sudah dikirim dan berada dalam cakupan akses yang ditampilkan.</p>{#if progressLoading}<p role="status">Memuat riwayat...</p>{:else if progressError}<div class="notice warning"><p role="alert">{progressError}</p><button class="outline" onclick={() => showProgress({ id: progressStudentId, name: progressName })}>Coba lagi</button></div>{:else}<div class="form-grid"><label>Periode<select bind:value={progressPeriod}><option>Semua</option><option>Harian</option><option>Pekanan</option><option>Bulanan</option><option>Tahunan</option></select></label>{#if progressPeriod !== 'Semua'}<label>Tanggal acuan<input type="date" bind:value={progressDate}/><DateHint value={progressDate}/></label>{/if}</div>{#if progressPeriod !== 'Semua' && !progressDate}<p class="muted">Pilih tanggal acuan. Pekanan menggunakan Senin sampai Minggu.</p>{:else if !visibleProgress.length}<p class="workspace-empty">Belum ada pertemuan terkirim pada periode ini.</p>{:else}<div class="report-stats"><div><span>Hadir</span><strong>{progressSummary.present}</strong></div><div><span>Izin</span><strong>{visibleProgress.filter(item => item.attendance === 'Izin').length}</strong></div><div><span>Sakit</span><strong>{visibleProgress.filter(item => item.attendance === 'Sakit').length}</strong></div><div><span>Alpa</span><strong>{visibleProgress.filter(item => item.attendance === 'Alpa').length}</strong></div><div><span>Kehadiran</span><strong>{progressSummary.attendancePercent === null ? '-' : `${progressSummary.attendancePercent}%`}</strong></div></div><p class="muted">Kehadiran = hadir dibagi seluruh catatan Hadir, Izin, Sakit, dan Alpa; dibulatkan ke bilangan bulat.</p><div class="form-actions"><ExportMenu id="student-history-export" label="Unduh riwayat santri" align="start" csv={`/api/progress/export?${new URLSearchParams({ studentId: progressStudentId, period: progressPeriod, date: progressDate, format: 'csv' })}`} excel={`/api/progress/export?${new URLSearchParams({ studentId: progressStudentId, period: progressPeriod, date: progressDate, format: 'excel' })}`} print={`/perkembangan/${encodeURIComponent(progressStudentId)}?${new URLSearchParams({ period: progressPeriod, date: progressDate })}`}/></div>{#if progressPeriod === 'Tahunan'}<h3>Ringkasan bulanan tahun {progressDate.slice(0, 4)}</h3><p class="muted">Tahun kalender; tanda - berarti belum ada penyebut untuk persentase. Kelancaran dihitung dari catatan hadir yang dinilai.</p><div class="trend-list student-trend" aria-label="Grafik perkembangan bulanan santri">{#each monthlySummary as row}<div class="trend-row"><span>{row.month}</span><div class="trend-bars"><div class="trend-line"><span>Kehadiran</span><div class="trend-track"><div class="trend-fill" style:width={`${row.attendancePercent ?? 0}%`}></div></div><strong>{row.attendancePercent === null ? '-' : `${row.attendancePercent}%`}</strong></div><div class="trend-line"><span>Kelancaran</span><div class="trend-track"><div class="trend-fill fluency" style:width={`${row.fluencyPercent ?? 0}%`}></div></div><strong>{row.fluencyPercent === null ? '-' : `${row.fluencyPercent}%`}</strong></div></div><small>{row.records} catatan</small></div>{/each}</div><p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Ringkasan bulanan santri" tabindex="0"><table><thead><tr><th>Bulan</th><th>Catatan</th><th>Hadir</th><th>Izin</th><th>Sakit</th><th>Alpa</th><th>Kehadiran</th><th>Kelancaran</th></tr></thead><tbody>{#each monthlySummary as row}<tr><td>{row.month}</td><td>{row.records}</td><td>{row.hadir}</td><td>{row.izin}</td><td>{row.sakit}</td><td>{row.alpa}</td><td>{row.attendancePercent === null ? '-' : `${row.attendancePercent}%`}</td><td>{row.fluencyPercent === null ? '-' : `${row.fluencyPercent}%`}</td></tr>{/each}</tbody></table></div>{/if}<p class="table-scroll-hint" class:wali-history-hint={data.role === 'wali'}>Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Riwayat pembelajaran" tabindex="0"><table class:card-table={data.role === 'wali'}><thead><tr><th>Tanggal</th><th>Pertemuan</th><th>Kelas</th><th>Kehadiran</th><th>Capaian</th><th>Kelancaran</th><th>Adab</th><th>Catatan</th></tr></thead><tbody>{#each pageItems(visibleProgress, progressPage) as item}<tr><td class:card-title={data.role === 'wali'}>{data.role === 'wali' ? formatDate(item.date, 'weekday') : formatDate(item.date)}</td><td data-label="Pertemuan">{item.number}</td><td data-label="Kelas">{item.className}</td><td data-label="Kehadiran">{item.attendance ?? '-'}</td><td data-label="Capaian">{item.attendance === 'Hadir' && item.jilid && item.page ? `Jilid ${item.jilid}, hal. ${item.page}` : '-'}</td><td data-label="Kelancaran">{item.attendance === 'Hadir' ? item.fluency ?? '-' : '-'}</td><td data-label="Adab">{item.attendance === 'Hadir' ? item.adab ?? '-' : '-'}</td><td data-label="Catatan" class:card-wide={data.role === 'wali'}>{item.note ?? '-'}</td></tr>{:else}<tr><td colspan="8" class="empty">Belum ada pertemuan terkirim pada periode ini.</td></tr>{/each}</tbody></table></div><Pagination total={visibleProgress.length} bind:page={progressPage} noun="pertemuan" label="Halaman riwayat pembelajaran"/>{/if}{/if}{/snippet}
    <StudentDetail bind:this={studentDetail} {request} confirm={options => confirmation.ask(options)} {confirmDiscard} onchange={(dirty, pending) => { recordDirty.profile = dirty; recordBusy.profile = pending; }} onhistory={showProgress} history={studentHistory}/>
    <section class="panel" id="rapor-semester" hidden={activeView !== 'rapor'}><h2 class="visually-hidden">Rapor semester</h2>{#if !(data.role === 'wali' && students.length === 1) && !(card && data.role !== 'wali')}<p class="muted">{data.role === 'wali' ? 'Pilih santri untuk melihat rapor yang telah disahkan.' : 'Pilih kelas dan semester, lalu buka atau buat rapor tiap santri. Rata-rata rapor dihitung dari Materi Pokok dan Penunjang; Akhlak dinilai terpisah.'}</p>{/if}
        {#if data.role !== 'wali'}<div class="report-class-list" hidden={!!card}><ReportClassWorkspace bind:this={matrixWorkspace} revision={matrixRevision} prioritize={data.role === 'admin' ? 'submitted' : ''} {classes} {periods} {request} {confirmDiscard} onchange={(dirty, pending) => { matrixDirty = dirty; matrixBusy = pending; }} onopen={openMatrixCard}/></div>{/if}
      {#if cardBusy}<p role="status">Memproses rapor...</p>{/if}{#if cardDirty}<p class="workspace-hint dirty-hint">Ada perubahan rapor yang belum disimpan.</p>{/if}{@render errorSummary('card')}{@render reloadFeedback('card')}{#if cardMessage}<div id="card-feedback" tabindex="-1" class="notice" role={cardError ? 'alert' : 'status'}>{cardMessage}{#if cardError && card}<button class="outline" disabled={cardBusy} onclick={() => reloadRecord('card')}>Muat ulang data terbaru</button>{:else if cardNext}<button class="primary" disabled={cardBusy} onclick={() => cardNext && openMatrixCard(cardNext.studentId, cardNext.id)}>Buka rapor berikutnya</button>{:else if cardNextClass}<button class="primary" disabled={cardBusy} onclick={() => cardNextClass && openPendingClass(cardNextClass)}>Periksa {cardNextClass.className} ({cardNextClass.count} rapor)</button>{/if}</div>{/if}
      {#if data.role === 'wali'}
      {#if students.length === 1}<p class="report-student"><span>Santri</span><strong>{students[0].name} · {nisText(students[0].nis)}</strong></p>
      {:else}<label class="field-label">Santri<select bind:value={cardStudent} onchange={switchCardStudent} disabled={cardBusy}><option value="">Pilih santri</option>{#each students as student}<option value={student.id}>{student.name} · {nisText(student.nis)}</option>{/each}</select></label>{/if}
      {#if cardStudent && !cards.length && !cardBusy && !cardError}<p class="workspace-empty">Belum ada rapor yang disahkan untuk {students.find(student => student.id === cardStudent)?.name ?? 'santri ini'}.</p>
      {:else if cardStudent && (cards.length > 1 || (cards.length > 0 && !card))}
        <label class="field-label">Buka rapor<select value={card?.id ?? ''} onchange={openCard} disabled={cardBusy}><option value="">Pilih rapor</option>{#each cards as item}<option value={item.id}>{item.schoolYear} · Semester {item.semester} · Revisi {item.revision} · {cardStateLabel(item.state)}</option>{/each}</select></label>
      {/if}
      {/if}
      {#if card}<div class="annual-summary">{#if data.role !== 'wali'}<p class="report-back"><a href="#report-class-title" onclick={closeMatrixCard}>Kembali ke daftar rapor kelas</a></p>{/if}<h3 tabindex="-1">{card.studentName} · {card.schoolYear} · Semester {card.semester}{data.role === 'wali' ? '' : ` · Revisi ${card.revision}`}</h3><dl class="report-meta"><div><dt>Periode</dt><dd>{formatDate(card.periodStart)} – {formatDate(card.periodEnd)}</dd></div><div><dt>Kelas</dt><dd>{card.className}</dd></div><div><dt>Status</dt><dd><span class="workspace-status" data-state={card.state}>{cardStateLabel(card.state)}</span></dd></div></dl>{#if card.returnReason}<p class="notice">Alasan pengembalian: {card.returnReason}</p>{/if}
        {#if (card.state === 'draft' || card.state === 'returned') && data.role !== 'wali'}<p class="muted">{isLegacyReport(card.components) ? 'Semua 17 nilai wajib diisi.' : 'Nilai Materi Pokok dan Akhlak wajib diisi. Materi Penunjang yang tidak diajarkan boleh dikosongkan dan tercetak "-".'} Ajukan rapor ikut menyimpan perubahan.</p><div class="form-actions report-actions"><p class="report-actions-id"><strong>{card.studentName}</strong><span>{cardResultText || `${cardFilled} dari ${card.components.length} nilai terisi`}</span></p><button class="outline" disabled={cardBusy} onclick={saveCard}><span>Simpan<span class="wide-label">{' draf'}</span></span></button><button class="primary" disabled={cardBusy} onclick={() => actOnCard('submit')}><span>Ajukan<span class="wide-label">{' rapor'}</span></span></button></div>{#if card.state === 'draft' && (data.role === 'admin' || card.createdBy === data.id)}<div class="form-actions lesson-danger"><button class="outline danger-text" disabled={cardBusy} onclick={deleteCardDraft}>Hapus draf</button></div>{/if}{/if}
        {#if card.state === 'submitted' && data.role === 'admin'}{#if cardReturning}<label class="field-label">Alasan pengembalian<textarea id="card-return-reason" rows="3" bind:value={cardReason} disabled={cardBusy} maxlength="1000" aria-describedby="card-return-hint" placeholder="Bagian yang perlu diperbaiki guru"></textarea></label><p id="card-return-hint" class="muted return-hint">{cardReason.trim() ? 'Alasan ini ditampilkan kepada guru bersama rapor yang dikembalikan.' : 'Isi alasan untuk mengaktifkan tombol Kembalikan.'}</p><div class="form-actions report-actions"><p class="report-actions-id"><strong>{card.studentName}</strong></p><button class="outline" disabled={cardBusy} onclick={() => { cardReason = ''; cardReturning = false; void tick().then(() => document.getElementById('card-return-open')?.focus()); }}>Batal</button><button class="primary" disabled={cardBusy || !cardReason.trim()} onclick={() => actOnCard('return')}><span>Kembalikan<span class="wide-label">{' rapor'}</span></span></button></div>{:else}<div class="form-actions report-actions"><p class="report-actions-id"><strong>{card.studentName}</strong></p><button class="outline" id="card-return-open" disabled={cardBusy} onclick={() => { cardReturning = true; void tick().then(() => document.getElementById('card-return-reason')?.focus()); }}>Kembalikan</button><button class="primary" disabled={cardBusy} onclick={() => actOnCard('approve')}><span>Sahkan<span class="wide-label">{' rapor'}</span></span></button></div>{/if}{/if}
        {#if card.state === 'approved'}<div class="form-actions report-actions"><p class="report-actions-id"><strong>{card.studentName}</strong></p><a class="outline" href={`/rapor/${encodeURIComponent(card.id)}`}>Cetak / simpan PDF</a>{#if data.role !== 'wali'}<button class="outline" disabled={cardBusy} onclick={() => actOnCard('revise')}>Buat revisi</button>{/if}</div>{/if}
        {#if cardEditable}<fieldset class="lesson-fields" disabled={cardBusy} oninput={() => { cardDirty = true; if (!cardError && !reloadNeeded.card) cardMessage = ''; }} onchange={() => { cardDirty = true; if (!cardError && !reloadNeeded.card) cardMessage = ''; }}><div class="report-score-groups">{#each [...new Set(card.components.map(component => component.group))] as group, index}<section class="report-score-group" aria-labelledby={`score-group-${index}`}><h4 id={`score-group-${index}`}>{group}<span>{card.components.filter(component => component.group === group).length} komponen{group === 'Materi penunjang' && !isLegacyReport(card.components) ? ' · boleh dikosongkan' : ''}</span></h4>{#if group === 'Akhlak' && card.adabTally}<p class="report-adab-reference">{card.adabTally.dinilai ? `Acuan: adab baik ${card.adabTally.baik} dari ${card.adabTally.dinilai} pertemuan hadir semester ini.` : 'Belum ada catatan adab harian pada semester ini.'}</p>{/if}<div class="score-list">{#each card.components.filter(component => component.group === group) as component}<label><span>{component.label}</span><input type="number" min="0" max="100" step="0.01" bind:value={cardScores[component.id]} id={`card-${component.id}`} aria-invalid={!!fieldErrors[`card-${component.id}`]} aria-describedby={fieldErrors[`card-${component.id}`] ? `card-${component.id}-error` : undefined} oninput={clearFieldError} aria-label={`Nilai ${component.label}`}/>{@render fieldError(`card-${component.id}`)}</label>{/each}</div></section>{/each}</div><label class="field-label">Jilid (opsional)<input bind:value={cardJilid} maxlength="50"/></label><label class="field-label">Capaian hafalan surat pendek<textarea bind:value={cardMemorization} maxlength="2000"></textarea></label><label class="field-label">Nasihat wali kelas<textarea bind:value={cardAdvice} maxlength="2000"></textarea></label></fieldset>
         {:else if data.role === 'wali' && card.state === 'approved'}<div class="rapor-screen"><RaporDocument report={card}/></div>
         {:else}{#if data.role === 'wali'}{@render cardNotes()}{/if}{@render cardResult()}<div class="report-score-groups">{#each [...new Set(card.components.map(component => component.group))] as group, index}<section class="report-score-group" aria-labelledby={`score-group-${index}`}><h4 id={`score-group-${index}`}>{group}<span>{card.components.filter(component => component.group === group).length} komponen</span></h4><dl class="score-list score-read">{#each card.components.filter(component => component.group === group) as component}<div><dt>{component.label}</dt><dd>{card.scores[component.id] === undefined ? '-' : formatScore(card.scores[component.id] / 100)}</dd></div>{/each}</dl></section>{/each}</div>{#if data.role !== 'wali'}{@render cardNotes()}{/if}{/if}
        {#if card.attendance && !(data.role === 'wali' && card.state === 'approved')}<p class="muted">{card.state === 'approved' ? 'Kehadiran saat pengesahan' : 'Kehadiran periode ini'}: {card.attendance.hadir} hadir, {card.attendance.izin} izin, {card.attendance.sakit} sakit, {card.attendance.alpa} alpa; {card.attendance.percent === null ? '-' : `${card.attendance.percent}%`}. Mencakup seluruh kelas selama periode.</p>{/if}
      </div>{/if}
      {#if cardStudent && (data.role !== 'wali' || cards.length)}<ReportHistory {cards} currentId={card?.id} disabled={cardBusy} onopen={(id)=>openMatrixCard(cardStudent,id)}/>{/if}
    </section>
    {#if data.role === 'admin' || data.role === 'guru'}
      <section class="panel" id="presensi-guru" hidden={activeView !== 'presensi'}><div class="records-head"><div><h2 class="visually-hidden">Presensi dan jam amal guru</h2><p class="muted">{data.role === 'guru' ? 'Centang presensi Anda hari ini setiap selesai mengajar, atau sekaligus di akhir hari.' : 'Presensi per jam mengikuti spreadsheet TPQ. Guru mengisi presensinya sendiri pada hari itu; tanggal lain dilengkapi admin.'}</p><details class="task-details presensi-help"><summary>Cara membaca kolom</summary><p class="muted">H = hadir pada hari itu; 1, 2, 3 = sesi mengajar; EV = Evaluasi; TB = Tahsin. Jam mengajar menjumlahkan centang Sesi 1–3, EV, dan TB; H tidak dihitung sebagai jam. Kehadiran = hari dengan H dibagi hari mengajar menurut Jadwal KBM.</p></details></div>{#if data.role === 'admin'}<div class="records-head-actions"><button class="outline" id="teacher-history-open" type="button" onclick={event => openImport('teacher', event.currentTarget)}><Upload size={18} aria-hidden="true" />Impor riwayat guru</button></div>{/if}</div>
        {#if teacherBusy}<p role="status">Memproses presensi...</p>{/if}{#if teacherDirty}<p class="workspace-hint dirty-hint">Ada perubahan presensi yang belum disimpan.</p>{/if}{@render reloadFeedback('teacher')}{#if teacherMessage}<div id="teacher-feedback" tabindex="-1" class="notice" role={teacherError ? 'alert' : 'status'}>{teacherMessage}</div>{/if}
        {#if data.role === 'admin'}<div class="teacher-access-status"><span class="record-state" class:off={!teacherOpenMonths.length}>{teacherOpenMonths.length ? 'Dibuka' : 'Hari ini saja'}</span><p>{teacherOpenMonths.length ? `Pengisian presensi oleh guru dibuka untuk ${teacherOpenMonths.map(monthLabel).join(' dan ')}.` : 'Guru mengisi presensinya sendiri hanya pada hari itu.'}</p><button type="button" class="pick-all" onclick={() => teacherRecap?.focusAccess(teacherOpenMonths[0])}>{teacherOpenMonths.length ? 'Kelola pengisian' : 'Buka pengisian bulan'}</button></div>
        {:else if teacherReport?.openMonths?.length}<div class="notice teacher-missed" role="status"><CalendarClock size={18} aria-hidden="true" /><div><p><strong>Admin membuka pengisian presensi {teacherReport.openMonths.map(monthLabel).join(' dan ')}.</strong> {teacherReport.missedDays?.length ? 'Hari terjadwal yang belum Anda isi:' : 'Semua hari terjadwal sudah terisi.'}</p>{#if teacherReport.missedDays?.length}<ul class="missed-days">{#each teacherReport.missedDays as day (day)}<li><button type="button" class="outline" disabled={teacherBusy} aria-pressed={attendanceDate === day} onclick={() => { attendanceDate = day; }}>{formatDate(day, 'weekday')}</button></li>{/each}</ul>{/if}</div></div>{/if}
        <form class="workspace-toolbar" onsubmit={loadTeacherAttendance}><div class="form-grid">{#if data.role === 'admin'}<label>Guru<select bind:value={attendanceTeacher} required disabled={teacherBusy}><option value="">Pilih guru</option>{#each accounts.filter(account => account.role === 'guru') as account}<option value={account.id}>{account.name} · {account.email}</option>{/each}</select></label>{/if}<label>Tanggal<input type="date" bind:value={attendanceDate} required disabled={teacherBusy}/><DateHint value={attendanceDate}/></label></div>{#if data.role === 'admin' || teacherError}<div class="form-actions"><button class="outline" disabled={teacherBusy}>{teacherBusy ? 'Memuat...' : 'Muat ulang'}</button></div>{/if}</form>
        {#if teacherReport}<p class="muted">Catatan dimuat untuk {accounts.find(account => account.id === teacherReport?.teacherId)?.name ?? data.name} pada {formatDate(teacherReport.date)}. {teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate ? (teacherBusy ? '' : 'Pilihan berubah; pilih Muat ulang untuk melihat data yang dipilih.') : ''} {teacherReport.current ? 'Data tersimpan tersedia.' : 'Belum ada catatan pada tanggal ini.'}{#if teacherReport.month.weeks.flatMap(week => week.days).find(day => day.date === teacherReport?.date)?.holiday}{' '}<strong>Hari libur: {teacherReport.month.weeks.flatMap(week => week.days).find(day => day.date === teacherReport?.date)?.holiday}.</strong> Presensi tidak wajib dan tanggal ini tidak masuk perhitungan persentase.{/if}</p>{#if data.role === 'admin'}<fieldset class="teacher-checks" disabled={data.role !== 'admin' || teacherBusy || teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate} oninput={() => { teacherDirty = true; if (!teacherError && !reloadNeeded.teacher) teacherMessage = ''; }} onchange={() => { teacherDirty = true; if (!teacherError && !reloadNeeded.teacher) teacherMessage = ''; }}><legend>Kegiatan</legend><div>{#each [{ key: 'h', label: 'H' }, { key: 'session1', label: 'Sesi 1' }, { key: 'session2', label: 'Sesi 2' }, { key: 'session3', label: 'Sesi 3' }, { key: 'ev', label: 'EV' }, { key: 'tb', label: 'TB' }] as item}{@const key = item.key as 'h' | 'session1' | 'session2' | 'session3' | 'ev' | 'tb'}<div class="check-field"><span class="check-label" id={`teacher-check-${key}`}>{item.label}</span><div class="attendance-choice check-choice" role="radiogroup" aria-labelledby={`teacher-check-${key}`}>{#each [{ value: true, label: 'Ya' }, { value: false, label: 'Tidak' }, { value: null, label: 'Belum dicatat' }] as option}<label><input type="radio" name={`teacher-check-${key}-choice`} checked={teacherForm[key] === option.value} onchange={() => { teacherForm[key] = option.value; }}/><span>{option.label}</span></label>{/each}</div></div>{/each}</div><div class="form-grid"><label>Jam datang (opsional)<input type="time" bind:value={teacherForm.arrival}/></label><label>Jam pulang (opsional)<input type="time" bind:value={teacherForm.departure}/></label></div><label class="field-label">Keterangan (opsional)<textarea bind:value={teacherForm.note} maxlength="1000"></textarea></label></fieldset>{:else if teacherReport.editable}<fieldset class="teacher-checks teacher-self" disabled={teacherBusy || teacherReport.date !== attendanceDate} oninput={() => { teacherDirty = true; if (!teacherError && !reloadNeeded.teacher) teacherMessage = ''; }} onchange={() => { teacherDirty = true; if (!teacherError && !reloadNeeded.teacher) teacherMessage = ''; }}><legend>{teacherReport.date === todayIso() ? 'Presensi hari ini' : `Presensi ${formatDate(teacherReport.date)}`}</legend><div class="self-checks">{#each teacherFlags as item}{@const scheduled = teacherReport.scheduledSessions.some(session => item.key === `session${session}`)}<label class="self-check" class:scheduled><input type="checkbox" checked={teacherForm[item.key] === true} onchange={event => { teacherForm[item.key] = event.currentTarget.checked; }}/><span>{selfCheckLabel[item.key]}{#if scheduled}<small>Terjadwal</small>{/if}</span></label>{/each}</div><label class="field-label">Keterangan (opsional)<textarea bind:value={teacherForm.note} maxlength="1000" placeholder="Misalnya: Sesi 1 izin, atau Tahsin Bundaku 1"></textarea></label></fieldset>{:else if teacherReport.current}{@const record = teacherReport.current}<section class="teacher-record" aria-labelledby="teacher-record-title"><h3 id="teacher-record-title">Kegiatan tercatat</h3><dl>{#each teacherFlags as item}<div><dt>{item.label}</dt><dd>{recordedLabel(record[item.key])}</dd></div>{/each}<div><dt>Jam datang</dt><dd>{record.arrival ?? '-'}</dd></div><div><dt>Jam pulang</dt><dd>{record.departure ?? '-'}</dd></div>{#if record.note}<div class="wide"><dt>Keterangan</dt><dd>{record.note}</dd></div>{/if}</dl></section>{/if}{#if data.role !== 'admin' && !teacherReport.editable}<p class="muted teacher-locked">{teacherReport.date > todayIso() ? 'Presensi tanggal yang akan datang belum dapat diisi.' : 'Presensi hanya dapat diisi pada hari itu. Bila ada yang terlewat, minta admin membuka pengisian bulan ini atau melengkapinya.'}</p>{/if}{#if data.role === 'admin' || teacherReport.editable}<div class="form-actions"><button class="primary" disabled={teacherBusy || teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate} onclick={saveTeacherAttendance}>Simpan presensi</button>{#if teacherReport.current && data.role === 'admin'}<button class="outline danger-text" disabled={teacherBusy || teacherReport.teacherId !== attendanceTeacher || teacherReport.date !== attendanceDate} onclick={deleteTeacherAttendance}>Hapus presensi</button>{/if}</div>{/if}
          {#if teacherReport.schedules.length}<h3>Riwayat jadwal yang diimpor</h3><p class="muted">Jadwal berikut adalah salinan sumber, tanpa tanggal berlaku yang ditetapkan; tidak dihitung sebagai jam aktual.</p>{#each teacherReport.schedules as schedule}<p><strong>{schedule.sourceLabel}</strong> - diimpor {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(schedule.createdAt))}</p><p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Jadwal guru" tabindex="0"><table><thead><tr><th>Hari</th><th>Datang</th><th>Pulang</th></tr></thead><tbody>{#each schedule.entries as entry}<tr><td>{entry.weekday}</td><td>{entry.arrival ?? '-'}</td><td>{entry.departure ?? '-'}</td></tr>{/each}</tbody></table></div>{/each}{/if}<TeacherMonthGrid month={teacherReport.month} label={monthLabel(teacherReport.month.month)} selected={teacherReport.date}/><TeacherWorkSchedule schedule={teacherReport.workSchedule} teacherId={teacherReport.teacherId} teacherName={accounts.find(account => account.id === teacherReport?.teacherId)?.name ?? data.name} editable={data.role === 'admin'} {request} onsaved={() => { teacherRevision++; return reloadTeacherAttendance(); }}/>
        {/if}
        {#if data.role === 'admin'}<TeacherRecap bind:this={teacherRecap} {request} confirm={options => confirmation.ask(options)} initialMonth={attendanceDate.slice(0, 7)} revision={teacherRevision} onopen={openTeacherMonth} onaccess={months => { teacherOpenMonths = months; }}/>{/if}
      </section>
      {#if data.role === 'admin'}
      <ImportDialog bind:this={teacherHistoryDialog} id="teacher-history-import" title="Impor riwayat guru" step={teacherHistoryStep} busy={teacherHistoryBusy} onrequestclose={() => closeImport('teacher')}>
        {#if teacherHistoryStep < 3}<p class="muted">Pilih workbook, akun guru, dan blok sumber. Periksa identitas sumber dan akun tujuan pada pratinjau.</p><div class="form-grid"><FilePicker id="teacher-history-file" label="Berkas XLSX" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onchange={selectTeacherHistory} disabled={teacherHistoryBusy} selected={!!teacherHistoryFile}/><label>Guru tujuan<select bind:value={teacherHistoryTeacher} onchange={changeTeacherHistoryContext} disabled={teacherHistoryBusy}><option value="">Pilih guru</option>{#each accounts.filter(account => account.role === 'guru') as account}<option value={account.id}>{account.name} · {account.email}</option>{/each}</select></label><label>Jenis<select bind:value={teacherHistoryKind} onchange={changeTeacherHistoryContext} disabled={teacherHistoryBusy}><option value="attendance">Presensi bulanan</option><option value="schedule">Jadwal mingguan</option></select></label>{#if teacherHistoryKind === 'attendance'}<label>Tab bulanan<input bind:value={teacherHistorySheet} oninput={changeTeacherHistoryContext} placeholder="Contoh: NOV.26" disabled={teacherHistoryBusy}/></label>{:else}<label>Nomor kolom Hari<input type="number" min="1" max="23" bind:value={teacherHistoryColumn} oninput={changeTeacherHistoryContext} disabled={teacherHistoryBusy}/></label>{/if}<label>Nomor baris blok<input type="number" min="2" max="2000" bind:value={teacherHistoryRow} oninput={changeTeacherHistoryContext} disabled={teacherHistoryBusy}/></label></div><p class="import-hint">{#if teacherHistoryKind === 'attendance'}Presensi memakai tab bulanan; nomor baris blok adalah baris yang berisi label <strong>Nama</strong> guru. Contoh: label Nama guru ada di baris 5 pada tab NOV.26, maka isi Tab bulanan <strong>NOV.26</strong> dan Nomor baris blok <strong>5</strong>.{:else}Jadwal memakai tab JAM AMAL; isi baris dan kolom tempat header <strong>Hari</strong> berada, dengan kolom dihitung A = 1, B = 2, dan seterusnya. Contoh: header Hari ada di sel B5, maka isi Nomor kolom Hari <strong>2</strong> dan Nomor baris blok <strong>5</strong>.{/if}</p>{#if teacherHistoryPreview}<h3 tabindex="-1" data-step-focus>Pratinjau riwayat guru</h3><p>Sumber: <strong>{teacherHistoryPreview.sourceName}</strong><br/>Akun tujuan: <strong>{teacherHistoryPreview.teacherName}</strong></p><p>{teacherHistoryPreview.entries.length} catatan; {teacherHistoryPreview.issues.length} masalah. Jadwal hanya disimpan sebagai jadwal, bukan jam aktual.</p>{#if teacherHistoryPreview.issues.length}<ul>{#each teacherHistoryPreview.issues as issue}<li>{issue}</li>{/each}</ul>{/if}<p class="table-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Pratinjau riwayat guru" tabindex="0"><table><thead>{#if teacherHistoryPreview.kind === 'attendance'}<tr><th>Tanggal</th><th>H</th><th>Sesi 1</th><th>Sesi 2</th><th>Sesi 3</th><th>EV</th><th>TB</th><th>Keterangan</th></tr>{:else}<tr><th>Hari</th><th>Datang</th><th>Pulang</th></tr>{/if}</thead><tbody>{#each teacherHistoryPreview.entries as item}{#if teacherHistoryPreview.kind === 'attendance'}<tr><td>{formatDate(item.date)}</td><td>{flagLabel(item.h)}</td><td>{flagLabel(item.session1)}</td><td>{flagLabel(item.session2)}</td><td>{flagLabel(item.session3)}</td><td>{flagLabel(item.ev)}</td><td>{flagLabel(item.tb)}</td><td class="audit-value">{item.note ?? '-'}</td></tr>{:else}<tr><td>{item.weekday}</td><td>{item.arrival ?? '-'}</td><td>{item.departure ?? '-'}</td></tr>{/if}{/each}</tbody></table></div><label class="import-confirmation"><input type="checkbox" bind:checked={teacherHistoryConfirmed} disabled={teacherHistoryBusy}/><span>Saya telah memeriksa identitas guru, jenis, dan seluruh catatan sumber.</span></label>{/if}{/if}
        <div class="import-feedback" role={teacherHistoryError || teacherHistoryPreview?.issues.length ? 'alert' : 'status'} aria-atomic="true">{teacherHistoryBusy ? 'Sedang memproses impor...' : teacherHistoryMessage}</div>
        {#snippet actions()}{#if teacherHistoryStep === 3}<button class="primary" type="button" onclick={() => closeImport('teacher')}>Selesai</button>{:else}<button class="outline" type="button" disabled={teacherHistoryBusy} onclick={() => closeImport('teacher')}>Batal</button>{#if teacherHistoryPreview}<button class="primary" type="button" disabled={teacherHistoryBusy || !teacherHistoryConfirmed || teacherHistoryPreview.issues.length > 0 || !teacherHistoryPreview.entries.length} onclick={() => runTeacherHistory(true)}>Simpan riwayat guru</button>{:else}<button class="primary" type="button" disabled={teacherHistoryBusy || !teacherHistoryFile || !teacherHistoryTeacher} onclick={() => runTeacherHistory(false)}>Periksa pratinjau</button>{/if}{/if}{/snippet}
      </ImportDialog>
      {/if}
      <section class="panel" id="laporan-kelas" hidden={activeView !== 'laporan'}><h2 class="visually-hidden">Laporan kelas tersimpan</h2><p class="muted">Hanya pertemuan yang telah dikirim. Pekanan menggunakan Senin sampai Minggu.</p><form class="workspace-toolbar" onsubmit={requestReport}><div class="form-grid"><label>Kelas<select bind:value={reportClass} required disabled={reportBusy}><option value="">Pilih kelas</option>{#each classes as cls}<option value={cls.id}>{cls.name}{cls.active ? '' : ' (nonaktif)'}</option>{/each}</select></label><label>Periode<select bind:value={reportPeriod} disabled={reportBusy}><option>Harian</option><option>Pekanan</option><option>Bulanan</option><option>Tahunan</option></select></label><label>Tanggal acuan<input type="date" bind:value={reportDate} required disabled={reportBusy}/><DateHint value={reportDate}/></label></div><div class="form-actions"><button class="outline" disabled={reportBusy || !classes.length}>{reportBusy ? 'Memuat...' : classReport ? 'Muat ulang' : 'Tampilkan'}</button></div></form>{#if !reportClass && !classReport && classes.length}<p class="workspace-empty">Pilih kelas untuk menampilkan laporan.</p>{/if}
        {#if reportError}<p role="alert">{reportError} {classReport ? 'Hasil terakhir masih ditampilkan; pilihan terbaru belum berhasil dimuat.' : ''}</p>{/if}{#if reportBusy}<p role="status">Memuat laporan...</p>{/if}{#if classReport}<div class="report-head"><h3>Laporan {classReport.period.toLowerCase()} · {classes.find(cls => cls.id === classReport?.classId)?.name ?? 'Kelas'} · {reportRangeLabel(classReport.period, classReport.date)}</h3><div class="report-exports"><ExportMenu id="class-report-export" label="Unduh laporan kelas" csv={`/api/reports/export?${new URLSearchParams({ classId: classReport.classId, date: classReport.date, period: classReport.period })}`} excel={`/api/reports/excel?${new URLSearchParams({ classId: classReport.classId, date: classReport.date, period: classReport.period })}`} print={`/laporan-kelas?${new URLSearchParams({ classId: classReport.classId, date: classReport.date, period: classReport.period })}`}/></div></div><dl class="dashboard-metrics report-metrics"><div><dt>Pertemuan terkirim</dt><dd>{classReport.summary.sessions}</dd></div><div><dt>Kehadiran</dt><dd>{classReport.summary.attendancePercent === null ? '\u2014' : `${classReport.summary.attendancePercent}%`}</dd></div><div><dt>Kelancaran</dt><dd>{classReport.summary.fluencyPercent === null ? '\u2014' : `${classReport.summary.fluencyPercent}%`}</dd></div><div><dt>Adab baik</dt><dd>{classReport.summary.adabPercent === null ? '\u2014' : `${classReport.summary.adabPercent}%`}</dd></div></dl><div class="attendance-breakdown" aria-label="Rincian catatan kehadiran"><strong>{classReport.summary.records} catatan · {classReport.summary.students} santri</strong><span>Hadir <b>{classReport.summary.hadir}</b></span><span>Izin <b>{classReport.summary.izin}</b></span><span>Sakit <b>{classReport.summary.sakit}</b></span><span>Alpa <b>{classReport.summary.alpa}</b></span></div><p class="muted">Kehadiran: Hadir dibagi seluruh catatan Hadir, Izin, Sakit, dan Alpa. Kelancaran dan adab baik: dari catatan hadir yang dinilai. Dibulatkan ke bilangan bulat; tanda — berarti belum ada data yang dapat dihitung.</p><p class="table-scroll-hint report-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap report-wrap" role="region" aria-label="Rincian laporan kelas" tabindex="0"><table class="report-table"><thead><tr><th>Tanggal</th><th>Pertemuan</th><th>Santri</th><th>Kehadiran</th><th>Capaian</th><th>Kelancaran</th><th>Adab</th></tr></thead><tbody>{#each classReport.items as item}<tr><td data-label="Tanggal">{formatDate(item.date)}</td><td data-label="Pertemuan">{item.number}</td><td class="report-student">{item.name}<small class="under">{nisText(item.nis)}</small></td><td data-label="Kehadiran">{item.attendance}</td><td data-label="Capaian">{item.attendance === 'Hadir' && item.jilid && item.page ? `Jilid ${item.jilid}, hal. ${item.page}` : '-'}</td><td data-label="Kelancaran">{item.attendance === 'Hadir' ? item.fluency ?? '-' : '-'}</td><td data-label="Adab">{item.attendance === 'Hadir' ? item.adab ?? '-' : '-'}</td></tr>{:else}<tr><td colspan="7" class="empty">Tidak ada catatan terkirim pada periode ini.</td></tr>{/each}</tbody></table></div>{#if classReport.offset > 0 || classReport.offset + classReport.limit < classReport.summary.records}<div class="form-actions"><button class="outline" disabled={reportBusy || classReport.offset === 0} onclick={() => classReport && loadClassReport(classReport.classId, classReport.date, classReport.period, Math.max(0, classReport.offset - classReport.limit))}>Sebelumnya</button><button class="outline" disabled={reportBusy || classReport.offset + classReport.limit >= classReport.summary.records} onclick={() => classReport && loadClassReport(classReport.classId, classReport.date, classReport.period, classReport.offset + classReport.limit)}>Berikutnya</button></div>{/if}{/if}
      </section>
      <section class="panel" id="pembelajaran" hidden={activeView !== 'pembelajaran'}><h2 class="visually-hidden">Catatan pertemuan</h2>
        {#if lessonBusy}<p role="status">Memproses pembelajaran...</p>{/if}{@render errorSummary('lesson')}{@render reloadFeedback('lesson')}{#if lessonMessage}<div id="lesson-feedback" tabindex="-1" class="notice" role={lessonFailed ? 'alert' : 'status'}>{lessonMessage}{#if lessonFailed && lesson}<button class="outline" disabled={lessonBusy} onclick={() => reloadRecord('lesson')}>Muat ulang data terbaru</button>{/if}</div>{/if}
        <label class="field-label">Kelas<select bind:value={lessonClass} onchange={switchLessonClass} disabled={lessonBusy}><option value="">Pilih kelas</option>{#each classes as cls}<option value={cls.id}>{cls.name}{cls.active ? '' : ' (nonaktif)'}</option>{/each}</select></label>
        {#if !lessonClass && classes.length}<p class="workspace-empty">Pilih kelas untuk melihat daftar pertemuan dan mencatat pertemuan baru.</p>{/if}
        {#if lessonClass}{#if staleDraft}<div class="notice warning lesson-stale" class:fold-when-editing={!!lesson && !lessonListOpen}><p>{staleDrafts.length > 1 ? `${staleDrafts.length} draf dari hari sebelumnya belum dikirim, jadi belum masuk laporan. Yang terlama: ${formatDate(staleDraft.date, 'weekday')}, pertemuan ${staleDraft.number}.` : `Draf ${formatDate(staleDraft.date, 'weekday')}, pertemuan ${staleDraft.number} belum dikirim, jadi belum masuk laporan.`}</p><button type="button" class={lesson ? 'outline' : 'primary'} disabled={lessonBusy} onclick={() => staleDraft && openLessonById(staleDraft.id)}>Lanjutkan draf</button></div>{/if}{#if lessonClassActive}<div class="lesson-start" class:fold-when-editing={!!lesson && !lessonListOpen}><button type="button" class={lesson || staleDraft ? 'outline' : 'primary'} disabled={lessonBusy} onclick={recordToday}>{todayDraft ? 'Lanjutkan draf hari ini' : 'Catat pertemuan hari ini'}</button><button type="button" class="outline" aria-expanded={lessonOtherDate} aria-controls="lesson-other-date" disabled={lessonBusy} onclick={() => { lessonOtherDate = !lessonOtherDate; }}>Tanggal lain</button><span class="muted">{formatDate(todayIso(), 'weekday')}{todayLessons.length ? ` · ${todayLessons.length} pertemuan hari ini` : ''}</span></div>
        {#if lessonOtherDate}<form id="lesson-other-date" class="lesson-other-date" class:fold-when-editing={!!lesson && !lessonListOpen} onsubmit={createLesson}><div class="form-grid"><label>Tanggal<input type="date" bind:value={lessonDate} max={todayIso()} onchange={() => { lessonNumber = nextLessonNumber(lessonDate); }} required disabled={lessonBusy}/><DateHint value={lessonDate}/></label><label>Nomor pertemuan pada tanggal itu<input type="number" min="1" max="99" step="1" bind:value={lessonNumber} required disabled={lessonBusy}/></label></div><div class="form-actions"><button class="outline" disabled={lessonBusy}>Buat draf</button></div></form>{/if}{:else}<p class="muted">Kelas nonaktif. Pertemuan baru tidak dapat dibuat; pertemuan lama tetap dapat dibuka.</p>{/if}
        <div class="lesson-list-block" class:collapsed={!!lesson && !lessonListOpen}><div class="lesson-list-head"><h3 class="lesson-list-title">Daftar pertemuan</h3>{#if lesson}<button type="button" class="outline lesson-list-toggle" aria-expanded={lessonListOpen} aria-controls="lesson-list-body" onclick={() => { lessonListOpen = !lessonListOpen; }}>{lessonListOpen ? 'Sembunyikan daftar' : `Ganti pertemuan (${lessons.length})`}</button>{/if}</div><div id="lesson-list-body"><LessonList {lessons} currentId={lesson?.id ?? null} busy={lessonBusy} onopen={openLessonById}/></div></div>{/if}
        {#if lesson}<div class="annual-summary"><h3 id="lesson-editor-title" class="lesson-editor-title" tabindex="-1">{formatDate(lesson.date, 'weekday')} · Pertemuan {lesson.number} <span class="workspace-status" data-state={lesson.state}>{lesson.state === 'draft' ? 'Draf' : 'Terkirim'}</span></h3><p class="muted">{lesson.state === 'draft' ? 'Draf belum masuk laporan sampai dikirim.' : 'Terkirim dan masuk laporan. Koreksi membutuhkan alasan; rapor yang telah disahkan tidak berubah.'}</p>{#if lesson.source === 'history'}<p class="muted">Riwayat impor hanya berisi presensi yang tercatat; capaian dan kelancaran dapat kosong.</p>{/if}
          <div class="lesson-tally"><p aria-live="polite">{#each lessonTally as [state, count]}<span>{state} <b>{count}</b></span>{' '}{/each}<span>Belum dicatat <b>{lessonUnrecorded}</b></span></p>{#if lessonEditable && lessonUnrecorded}<button type="button" class="outline" disabled={lessonBusy} onclick={markAllPresent}>Tandai semua hadir</button>{/if}</div>
          <fieldset class="lesson-fields" class:readonly={!lessonEditable} disabled={lessonBusy || (lesson.state !== 'draft' && !lessonCorrecting)} oninput={() => { lessonDirty = true; if (!lessonFailed && !reloadNeeded.lesson) lessonMessage = ''; }} onchange={() => { lessonDirty = true; if (!lessonFailed && !reloadNeeded.lesson) lessonMessage = ''; }}>
            <legend class="visually-hidden">Catatan per santri</legend><p class="table-scroll-hint lesson-scroll-hint">Geser tabel ke samping untuk melihat seluruh kolom.</p><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table needs keyboard focus) --><div class="table-wrap lesson-wrap" role="region" aria-label="Catatan pembelajaran, dapat digeser ke samping" tabindex="0"><table class="lesson-table"><thead><tr><th>Santri</th><th>Kehadiran</th><th>Jilid</th><th>Halaman</th><th>Kelancaran</th><th>Adab</th><th>Catatan</th></tr></thead><tbody>{#each lesson.entries as entry}<tr class:compact={!entryIsOpen(entry)} class:absent={!!entry.attendance && entry.attendance !== 'Hadir'} onfocusout={event => foldWhenComplete(entry, event)}><td class="lesson-student">{entry.name}<small class="under">{nisText(entry.nis)}</small>{#if lessonEditable && lesson.source !== 'history' && entry.previous}<small class="under lesson-previous">{previousReading(entry.previous)}</small>{/if}</td><td class="lesson-attendance" data-label="Kehadiran"><div class="attendance-choice" role="radiogroup" tabindex="-1" id={`lesson-${entry.studentId}-attendance`} aria-invalid={!!fieldErrors[`lesson-${entry.studentId}-attendance`]} aria-describedby={fieldErrors[`lesson-${entry.studentId}-attendance`] ? `lesson-${entry.studentId}-attendance-error` : undefined} oninput={clearFieldError} onchange={() => openWhenPresent(entry)} aria-label={`Kehadiran ${entry.name}`}>{#each attendanceOptions as option}<label><input type="radio" name={`lesson-${entry.studentId}-attendance-choice`} value={option} bind:group={entry.attendance}/><span>{option}</span></label>{/each}</div>{@render fieldError(`lesson-${entry.studentId}-attendance`)}</td><td data-label="Jilid"><input bind:value={entry.jilid} id={`lesson-${entry.studentId}-jilid`} aria-invalid={!!fieldErrors[`lesson-${entry.studentId}-jilid`]} aria-describedby={fieldErrors[`lesson-${entry.studentId}-jilid`] ? `lesson-${entry.studentId}-jilid-error` : undefined} oninput={clearFieldError} maxlength="50" aria-label={`Jilid ${entry.name}`}/>{@render fieldError(`lesson-${entry.studentId}-jilid`)}</td><td data-label="Halaman"><input type="number" min="1" max="100000" step="1" bind:value={entry.page} id={`lesson-${entry.studentId}-page`} aria-invalid={!!fieldErrors[`lesson-${entry.studentId}-page`]} aria-describedby={fieldErrors[`lesson-${entry.studentId}-page`] ? `lesson-${entry.studentId}-page-error` : undefined} oninput={clearFieldError} aria-label={`Halaman ${entry.name}`}/>{@render fieldError(`lesson-${entry.studentId}-page`)}</td><td class="lesson-fluency" data-label="Kelancaran"><div class="attendance-choice fluency-choice" role="radiogroup" tabindex="-1" id={`lesson-${entry.studentId}-fluency`} aria-invalid={!!fieldErrors[`lesson-${entry.studentId}-fluency`]} aria-describedby={fieldErrors[`lesson-${entry.studentId}-fluency`] ? `lesson-${entry.studentId}-fluency-error` : undefined} oninput={clearFieldError} aria-label={`Kelancaran ${entry.name}`}>{#each ['Lancar', 'Belum lancar'] as option}<label><input type="radio" name={`lesson-${entry.studentId}-fluency-choice`} value={option} bind:group={entry.fluency}/><span>{option}</span></label>{/each}</div>{@render fieldError(`lesson-${entry.studentId}-fluency`)}</td><td class="lesson-fluency lesson-adab" data-label="Adab"><div class="attendance-choice fluency-choice adab-choice" role="radiogroup" tabindex="-1" id={`lesson-${entry.studentId}-adab`} aria-invalid={!!fieldErrors[`lesson-${entry.studentId}-adab`]} aria-describedby={fieldErrors[`lesson-${entry.studentId}-adab`] ? `lesson-${entry.studentId}-adab-error` : undefined} oninput={clearFieldError} aria-label={`Adab ${entry.name}`}>{#each ['Baik', 'Tidak baik'] as option}<label><input type="radio" name={`lesson-${entry.studentId}-adab-choice`} value={option} bind:group={entry.adab}/><span>{option}</span></label>{/each}</div>{@render fieldError(`lesson-${entry.studentId}-adab`)}</td><td class="lesson-note" class:empty-note={!entry.note} data-label="Catatan"><input bind:value={entry.note} maxlength="1000" aria-label={`Catatan ${entry.name}`}/></td>{#if lessonEditable && (entry.attendance || entrySummary(entry))}<td class="lesson-toggle"><button type="button" class="entry-toggle" aria-expanded={entryIsOpen(entry)} aria-label={`${entryIsOpen(entry) ? 'Tutup isian' : 'Buka isian'} ${entry.name}`} onclick={() => entryOpen[entry.studentId] = !entryIsOpen(entry)}>{#if entryIsOpen(entry)}Tutup isian{:else if entrySummary(entry)}<span>{entrySummary(entry)}</span><small>Ubah</small>{:else}{entry.attendance === 'Hadir' ? 'Isi capaian' : 'Tambah catatan'}{/if}</button></td>{/if}</tr>{/each}</tbody></table></div>
          </fieldset><div class="lesson-actions"><p class="lesson-progress">{#if !lessonEditable}<span>Kehadiran <b>{lesson.entries.length - lessonUnrecorded}/{lesson.entries.length}</b></span>{:else if nextIncomplete}<button type="button" class="lesson-next" disabled={lessonBusy} onclick={goToNextIncomplete} aria-label={`Lengkap ${lessonReady} dari ${lesson.entries.length} santri. Ke santri berikutnya yang belum lengkap: ${nextIncomplete.name}`}>Lengkap <b>{lessonReady}/{lesson.entries.length}</b><span class="lesson-next-cue" aria-hidden="true"><span class="wide-label">Berikutnya</span><span>›</span></span></button>{:else}<span>Lengkap <b>{lessonReady}/{lesson.entries.length}</b></span>{/if}{#if lessonDirty}<span class="drawer-dirty">Belum disimpan</span>{/if}</p>{#if lesson.state === 'draft'}<div class="form-actions"><button class="outline" disabled={lessonBusy} onclick={() => saveLesson('draft')}><span>Simpan<span class="wide-label">{' draf'}</span></span></button><button class="primary" disabled={lessonBusy} onclick={() => saveLesson('submitted')}><span>Kirim<span class="wide-label">{' pertemuan'}</span></span></button></div>{:else if lessonCorrecting}<label class="field-label">Alasan koreksi (minimal 3 karakter)<textarea bind:value={lessonReason} oninput={() => { lessonDirty = true; if (!lessonFailed && !reloadNeeded.lesson) lessonMessage = ''; }} minlength="3" maxlength="1000" disabled={lessonBusy}></textarea></label><div class="form-actions"><button class="outline" disabled={lessonBusy} onclick={cancelLessonCorrection}>Batalkan koreksi</button><button class="primary" disabled={lessonBusy || lessonReason.trim().length < 3} onclick={() => saveLesson('submitted')}>Simpan koreksi</button></div>{:else}<div class="form-actions"><button class="outline" disabled={lessonBusy} onclick={() => { lessonCorrecting = true; lessonMessage = ''; }}>Koreksi pertemuan</button></div>{/if}</div>{#if lesson.state === 'draft' && (data.role === 'admin' || lesson.createdBy === data.id)}<div class="form-actions lesson-danger"><button class="outline danger-text" disabled={lessonBusy} onclick={deleteLessonDraft}>Hapus draf</button></div>{/if}
        </div>{/if}
      </section>
    {/if}
  {/if}
</main>
  </div>
</div>
