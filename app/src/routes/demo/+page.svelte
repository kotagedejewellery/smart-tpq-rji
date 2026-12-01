<script lang="ts">
  import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
  import Users from '@lucide/svelte/icons/users';
  import GraduationCap from '@lucide/svelte/icons/graduation-cap';
  import School from '@lucide/svelte/icons/school';
  import BookOpenCheck from '@lucide/svelte/icons/book-open-check';
  import ClipboardList from '@lucide/svelte/icons/clipboard-list';
  import FileText from '@lucide/svelte/icons/file-text';
  import Settings from '@lucide/svelte/icons/settings';
  import Search from '@lucide/svelte/icons/search';
  import Bell from '@lucide/svelte/icons/bell';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import CircleHelp from '@lucide/svelte/icons/circle-help';
  import Menu from '@lucide/svelte/icons/menu';
  import X from '@lucide/svelte/icons/x';
  import Plus from '@lucide/svelte/icons/plus';
  import Download from '@lucide/svelte/icons/download';
  import Printer from '@lucide/svelte/icons/printer';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import Eye from '@lucide/svelte/icons/eye';
  import Save from '@lucide/svelte/icons/save';
  import Send from '@lucide/svelte/icons/send';
  import Info from '@lucide/svelte/icons/info';
  import Clock3 from '@lucide/svelte/icons/clock-3';
  import { summarizeTeacherAttendance, teacherWorkMinutes, type TeacherAttendance } from '#lib/teacher-attendance.ts';
  import { students as initialStudents, scoreGroups, summarizeAttendance, parseStudentCsv, toCsv, validateLesson, validScores, matchesReportPeriod, recordDemoSession, checkStudentImport, selectDemoStudent, demoStudentHistory, type Student, type LessonSession } from '#lib/demo.ts';

  type Role = 'Admin' | 'Guru / Wali Kelas' | 'Wali Santri';
  type View = 'dashboard' | 'santri' | 'guru' | 'kelas' | 'pembelajaran' | 'laporan' | 'rapor' | 'pengaturan' | 'perkembangan' | 'wali' | 'akun';
  let role = $state<Role>('Admin');
  let view = $state<View>('dashboard');
  let menuOpen = $state(false);
  let search = $state('');
  let selectedClass = $state('Kelas 1A');
  let selectedStudent = $state('S-001');
  let reportPeriod = $state('Bulanan');
  let schoolYear = $state('2026 / 2027');
  let activeSemester = $state('Semester 1');
  let editingPeriod = $state(false);
  let yearInput = $state('2026 / 2027');
  let semesterInput = $state('Semester 1');
  let reportDate = $state('2026-11-24');
  let lessonDate = $state('2026-11-24');
  let lessonNumber = $state('Pertemuan 1');
  let activeLessonKey = 'Kelas 1A|2026-11-24|Pertemuan 1';
  let activeLessonClass = 'Kelas 1A';
  let lessonDrafts = $state<Record<string, Student[]>>({});
  let activeTab = $state('Perkembangan');
  let importPreview = $state<{ valid: { id: string; name: string; className: string }[]; errors: string[] } | null>(null);
  let importFileName = $state('');
  let addingStudent = $state(false);
  let editingStudent = $state<string | null>(null);
  let editor = $state<'guru' | 'wali' | 'kelas' | 'akun' | null>(null);
  type DemoEntry = { kind: 'guru' | 'wali' | 'kelas' | 'akun'; name: string; detail: string; extra: string };
  let extraEntries = $state<DemoEntry[]>([
    { kind: 'guru', name: 'Ustadzah Amina', detail: 'Kelas 1A', extra: '' },
    { kind: 'guru', name: 'Ustadz Yusuf', detail: 'Kelas 1B', extra: '' },
    { kind: 'wali', name: 'Wali Alya', detail: 'S-001', extra: 'Orang tua' },
    { kind: 'akun', name: 'Admin contoh', detail: 'admin@example.test', extra: 'Admin' },
    { kind: 'akun', name: 'Guru contoh', detail: 'guru@example.test', extra: 'Guru / Wali Kelas' },
    { kind: 'kelas', name: 'Kelas 1A', detail: 'Ustadzah Amina', extra: '' },
    { kind: 'kelas', name: 'Kelas 1B', detail: 'Ustadz Yusuf', extra: '' }
  ]);
  type TeacherRecord = TeacherAttendance & { teacher: string; date: string; arrival: string; departure: string; minutes: number | null };
  let teacherRecords = $state<TeacherRecord[]>([]);
  let teacherName = $state('Ustadzah Amina');
  let teacherDate = $state('2026-11-24');
  let teacherArrival = $state('');
  let teacherDeparture = $state('');
  let teacherChecks = $state<TeacherAttendance>({});
  let teacherDrafts = $state<{ teacher: string; date: string; arrival: string; departure: string; checks: TeacherAttendance }[]>([]);
  let activeTeacher = 'Ustadzah Amina';
  let activeTeacherDate = '2026-11-24';
  let teacherMonthRows = $derived(teacherRecords.filter(row => row.teacher === teacherName && row.date.slice(0, 7) === teacherDate.slice(0, 7)));
  let teacherMonthSummary = $derived(summarizeTeacherAttendance(teacherMonthRows));
  let teacherWeekRows = $derived(teacherRecords.filter(row => row.teacher === teacherName && matchesReportPeriod(row.date, teacherDate, 'Pekanan') && row.minutes !== null));
  let teacherWeekMinutes = $derived(teacherWeekRows.reduce((sum, row) => sum + (row.minutes ?? 0), 0));
  function formatMinutes(minutes: number) { return `${Math.floor(minutes / 60)} jam ${minutes % 60} menit`; }
  function preserveTeacherDraft() {
    if (!activeTeacher || !activeTeacherDate) return;
    teacherDrafts = [...teacherDrafts.filter(draft => draft.teacher !== activeTeacher || draft.date !== activeTeacherDate),
      { teacher: activeTeacher, date: activeTeacherDate, arrival: teacherArrival, departure: teacherDeparture, checks: { ...teacherChecks } }];
  }
  function loadTeacherRecord() {
    preserveTeacherDraft();
    activeTeacher = teacherName;
    activeTeacherDate = teacherDate;
    const draft = teacherDrafts.find(row => row.teacher === teacherName && row.date === teacherDate);
    const record = teacherRecords.find(row => row.teacher === teacherName && row.date === teacherDate);
    teacherArrival = draft?.arrival ?? record?.arrival ?? '';
    teacherDeparture = draft?.departure ?? record?.departure ?? '';
    teacherChecks = draft ? { ...draft.checks } : { h: record?.h ?? false, session1: record?.session1 ?? false, session2: record?.session2 ?? false, session3: record?.session3 ?? false, ev: record?.ev ?? false, tb: record?.tb ?? false };
  }
  function saveTeacherRecord(event: SubmitEvent) {
    event.preventDefault();
    if (role !== 'Admin' || !teacherName || !teacherDate) return;
    const minutes = teacherArrival || teacherDeparture ? teacherWorkMinutes(teacherArrival, teacherDeparture) : null;
    if ((teacherArrival || teacherDeparture) && minutes === null) { notice = 'Isi jam datang dan pulang yang valid dan berbeda.'; return; }
    const record = { teacher: teacherName, date: teacherDate, arrival: teacherArrival, departure: teacherDeparture, minutes, ...teacherChecks };
    teacherRecords = [...teacherRecords.filter(row => row.teacher !== teacherName || row.date !== teacherDate), record];
    preserveTeacherDraft();
    notice = 'Presensi guru contoh tersimpan sementara di halaman ini dan hilang saat halaman dimuat ulang.';
  }
  let editingEntry = $state<DemoEntry | null>(null);
  let classList = $derived(extraEntries.filter(entry => entry.kind === 'kelas').map(entry => entry.name));
  let studentName = $state('');
  let studentId = $state('');
  let note = $state('');
  let hafalan = $state('');
  let notice = $state('');
  let rows = $state<Student[]>(initialStudents.map((student) => ({ ...student })));
  let lessonRows = $state<Student[]>(initialStudents.map((student) => ({ ...student })));
  let sessions = $state<LessonSession[]>(['Kelas 1A', 'Kelas 1B'].map(className => ({ className, date: '2026-11-24', number: 'Pertemuan 1', rows: initialStudents.filter(student => student.className === className).map(student => ({ ...student })) })));
  let availableClasses = $derived(role === 'Guru / Wali Kelas' ? classList.filter(cls => cls === 'Kelas 1A') : classList);
  let permittedStudents = $derived(role === 'Guru / Wali Kelas' ? rows.filter(student => student.className === 'Kelas 1A') : rows);
  let scores = $state<Record<string, string>>({});
  let reportSemester = $state('Semester 1');
  let reportDrafts = $state<Record<string, { scores: Record<string, string>; note: string; hafalan: string }>>({});
  let activeReportKey: string | null = null;
  let classRows = $derived(rows.filter((student) => student.className === selectedClass));
  let lessonClassRows = $derived(lessonRows.filter((student) => student.className === selectedClass));
  let filteredSessions = $derived(sessions.filter(session => session.className === selectedClass && matchesReportPeriod(session.date, reportDate, reportPeriod)));
  let reportRows = $derived(filteredSessions.flatMap(session => session.rows.map(student => ({ ...student, date: session.date, number: session.number }))));
  let reportSummary = $derived(summarizeAttendance(reportRows));
  let selected = $derived(selectDemoStudent(rows, role, selectedStudent));
  let studentHistory = $derived(demoStudentHistory(sessions, role, selected?.id));
  let visibleRows = $derived(permittedStudents.filter((student) => `${student.name} ${student.id} ${student.className}`.toLowerCase().includes(search.toLowerCase())));
  let totals = $derived(summarizeAttendance(permittedStudents));
  let present = $derived(totals.present);
  let smooth = $derived(totals.fluent);
  let nav: { id: View; label: string; icon: typeof Users; roles: Role[] }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['Admin', 'Guru / Wali Kelas', 'Wali Santri'] },
    { id: 'santri', label: 'Data Santri', icon: Users, roles: ['Admin', 'Guru / Wali Kelas'] },
    { id: 'guru', label: 'Data Guru', icon: GraduationCap, roles: ['Admin'] },
    { id: 'wali', label: 'Data Wali Santri', icon: Users, roles: ['Admin'] },
    { id: 'kelas', label: 'Data Kelas', icon: School, roles: ['Admin', 'Guru / Wali Kelas'] },
    { id: 'pembelajaran', label: 'Input Pembelajaran', icon: BookOpenCheck, roles: ['Admin', 'Guru / Wali Kelas'] },
    { id: 'laporan', label: 'Laporan', icon: ClipboardList, roles: ['Admin', 'Guru / Wali Kelas'] },
    { id: 'rapor', label: 'Rapor Santri', icon: FileText, roles: ['Admin', 'Guru / Wali Kelas'] },
    { id: 'perkembangan', label: 'Perkembangan Anak', icon: BookOpen, roles: ['Wali Santri'] },
    { id: 'akun', label: 'Akun Pengguna', icon: Settings, roles: ['Admin'] },
    { id: 'pengaturan', label: 'Pengaturan', icon: Settings, roles: ['Admin'] }
  ];
  let title = $derived(nav.find((item) => item.id === view)?.label ?? 'Dashboard');
  function navigate(id: View) { if (view === 'pembelajaran') saveLessonDraft(); if (view === 'rapor') { preserveReportDraft(); activeReportKey = null; } view = id; menuOpen = false; notice = ''; search = ''; editor = null; editingEntry = null; if (id === 'rapor') loadReportDraft(); if (id === 'pembelajaran') loadLessonDraft(); }
  function changeRole() { if (view === 'pembelajaran') saveLessonDraft(); if (view === 'rapor') { preserveReportDraft(); activeReportKey = null; } view = 'dashboard'; selectedClass = 'Kelas 1A'; selectedStudent = role === 'Guru / Wali Kelas' ? (rows.find(student => student.className === 'Kelas 1A')?.id ?? '') : 'S-001'; menuOpen = false; notice = ''; editor = null; editingEntry = null; }
  function simulate(message: string) { notice = `${message} Ini hanya simulasi; perubahan tidak disimpan.`; }
  function exportCsv(kind: 'students' | 'report') {
    const data = kind === 'students' ? permittedStudents.map(s => [s.id, s.name, s.className]) : reportRows.map(s => [s.date, s.number, s.id, s.name, s.className, s.attendance, s.attendance === 'Hadir' ? s.fluency : '']);
    const headers = kind === 'students' ? ['NIS', 'Nama', 'Kelas'] : ['Tanggal', 'Pertemuan', 'NIS', 'Nama', 'Kelas', 'Kehadiran', 'Kelancaran'];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([toCsv([headers, ...data])], { type: 'text/csv;charset=utf-8' }));
    link.download = kind === 'students' ? 'demo-santri.csv' : 'demo-laporan.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    notice = 'CSV contoh diunduh; data bukan laporan resmi.';
  }
  async function previewImport(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    importFileName = file.name;
    if (file.size > 1024 * 1024) importPreview = { valid: [], errors: ['Berkas melebihi 1 MB.'] };
    else {
      try {
        importPreview = checkStudentImport(parseStudentCsv(await file.text()), rows, classList);
      }
      catch { importPreview = { valid: [], errors: ['Berkas tidak dapat dibaca.'] }; }
    }
    input.value = '';
  }
  function preserveReportDraft() {
    if (activeReportKey) reportDrafts[activeReportKey] = { scores: { ...scores }, note, hafalan };
  }
  function loadReportDraft() {
    preserveReportDraft();
    activeReportKey = selected ? `${selected.id}:${schoolYear}:${reportSemester}` : null;
    const draft = activeReportKey ? reportDrafts[activeReportKey] : undefined;
    scores = draft ? { ...draft.scores } : {};
    note = draft?.note ?? '';
    hafalan = draft?.hafalan ?? '';
  }
  function saveReportDraft() {
    if (!validScores(scores)) { notice = 'Nilai harus berada dalam rentang 0â€“100.'; return; }
    preserveReportDraft();
    notice = 'Draft contoh tersimpan sementara di halaman ini dan akan hilang saat halaman dimuat ulang.';
  }
  function openEntry(entry: DemoEntry) { editingEntry = entry; editor = entry.kind; }
  function openNewEntry(kind: NonNullable<typeof editor>) { editingEntry = null; editor = editor === kind ? null : kind; }
  function saveDemoEntry(event: SubmitEvent) {
    event.preventDefault();
    if (!editor || role !== 'Admin') return;
    const form = new FormData(event.currentTarget as HTMLFormElement);
    const name = String(form.get('name') ?? '').trim();
    const detail = String(form.get('detail') ?? '').trim();
    const extra = String(form.get('extra') ?? '').trim();
    if (!name || !detail || (editor === 'wali' && !extra)) { notice = 'Lengkapi semua kolom wajib.'; return; }
    if (editor === 'guru' && extraEntries.some(item => item.kind === 'guru' && item !== editingEntry && item.name.toLowerCase() === name.toLowerCase())) { notice = 'Nama guru contoh sudah digunakan.'; return; }
    if (editor === 'kelas' && !editingEntry && classList.some(c => c.toLowerCase() === name.toLowerCase())) { notice = 'Nama kelas contoh sudah digunakan.'; return; }
    if (editor === 'akun' && extraEntries.some(item => item.kind === 'akun' && item !== editingEntry && item.detail.toLowerCase() === detail.toLowerCase())) { notice = 'Email contoh sudah digunakan.'; return; }
    if (editingEntry) {
      if (editor === 'guru' && editingEntry.name !== name) {
        for (const item of extraEntries) if (item.kind === 'kelas' && item.detail === editingEntry.name) item.detail = name;
        teacherRecords = teacherRecords.map(row => row.teacher === editingEntry!.name ? { ...row, teacher: name } : row);
        teacherDrafts = teacherDrafts.map(row => row.teacher === editingEntry!.name ? { ...row, teacher: name } : row);
        if (activeTeacher === editingEntry.name) activeTeacher = name;
        if (teacherName === editingEntry.name) teacherName = name;
      }
      editingEntry.name = name; editingEntry.detail = detail; editingEntry.extra = extra;
    }
    else extraEntries.push({ kind: editor, name, detail, extra });
    editor = null; editingEntry = null;
    notice = 'Data contoh diperbarui sementara dan akan hilang saat halaman dimuat ulang.';
  }
  function saveLessonDraft() {
    lessonDrafts[activeLessonKey] = lessonRows.filter(student => student.className === activeLessonClass).map(student => ({ ...student }));
  }
  function loadLessonDraft() {
    saveLessonDraft();
    activeLessonClass = selectedClass;
    activeLessonKey = `${selectedClass}|${lessonDate}|${lessonNumber}`;
    const previous = lessonDrafts[activeLessonKey] ?? sessions.find(session => session.className === selectedClass && session.date === lessonDate && session.number === lessonNumber)?.rows ?? [];
    lessonRows = rows.map(student => { const draft = previous.find(item => item.id === student.id); return draft ? { ...draft, id: student.id, name: student.name, className: student.className } : { ...(student.className === selectedClass ? { ...student, attendance: '', fluency: '', jilid: '', page: '' } : student) }; });
  }
  function sendLesson() {
    if (!lessonDate) { notice = 'Pilih tanggal pertemuan.'; return; }
    const issue = validateLesson(lessonClassRows);
    if (issue) { notice = issue; return; }
    const submittedRows = lessonClassRows.map(student => ({ ...student }));
    const session = { className: selectedClass, date: lessonDate, number: lessonNumber, rows: submittedRows };
    sessions = recordDemoSession(sessions, session);
    saveLessonDraft();
    const latest = sessions.filter(item => item.className === selectedClass).sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number))[0];
    const latestById = new Map(latest.rows.map(student => [student.id, student]));
    rows = rows.map(student => student.className === selectedClass ? { ...student, ...(latestById.get(student.id) ?? {}) } : student);
    notice = 'Laporan contoh dikirim dalam sesi ini; tidak tersimpan di server dan akan hilang saat halaman dimuat ulang.';
  }
  function editStudent(student: Student) { editingStudent = student.id; studentName = student.name; studentId = student.id; selectedClass = student.className; addingStudent = true; }
  function addStudent(event: SubmitEvent) {
    event.preventDefault();
    if (role !== 'Admin' || !studentName.trim() || !studentId.trim()) return;
    if (!editingStudent && rows.some((student) => student.id.toLowerCase() === studentId.trim().toLowerCase())) { notice = 'NIS contoh sudah digunakan. Gunakan NIS lain.'; return; }
    if (editingStudent) {
      rows = rows.map(student => student.id === editingStudent ? { ...student, name: studentName.trim(), className: selectedClass, ...(student.className !== selectedClass ? { attendance: '', fluency: '' } : {}) } : student);
      lessonRows = lessonRows.map(student => student.id === editingStudent ? { ...student, name: studentName.trim(), className: selectedClass, ...(student.className !== selectedClass ? { attendance: '', fluency: '' } : {}) } : student);
      notice = 'Data santri contoh diubah sementara; riwayat pertemuan tetap sesuai catatan semula.';
    } else {
      const student = { id: studentId.trim(), name: studentName.trim(), className: selectedClass, jilid: '', page: '', attendance: '', fluency: '' };
      rows.push({ ...student }); lessonRows.push({ ...student });
      notice = 'Santri contoh ditambahkan sementara dan belum memiliki catatan kehadiran.';
    }
    editingStudent = null; studentName = ''; studentId = ''; addingStudent = false;
  }
</script>

<svelte:head><title>{title} | RJI Smart TPQ</title><meta name="description" content="Demo sistem monitoring pembelajaran TPQ Riyadhul Jannah Indonesia" /></svelte:head>

<div class="app-shell">
  {#if menuOpen}<button class="backdrop" aria-label="Tutup navigasi" onclick={() => menuOpen = false}></button>{/if}
  <aside id="main-navigation" class:open={menuOpen} class="sidebar" aria-label="Navigasi utama">
    <div class="brand"><div class="brand-mark"><BookOpen size={22} strokeWidth={1.8}/></div><div><strong>RJI Smart TPQ</strong><span>Riyadhul Jannah Indonesia</span></div><button class="close-nav icon-button" aria-label="Tutup navigasi" onclick={() => menuOpen = false}><X size={20}/></button></div>
    <div class="side-caption">MENU UTAMA</div>
    <nav>{#each nav.filter((item) => item.roles.includes(role)) as item}<button class:active={view === item.id} onclick={() => navigate(item.id)}><item.icon size={18} strokeWidth={1.8}/><span>{item.label}</span>{#if view === item.id}<span class="active-line"></span>{/if}</button>{/each}</nav>
    <div class="sidebar-bottom"><div class="help-icon"><CircleHelp size={19}/></div><div><strong>Butuh bantuan?</strong><p>Hubungi pengelola TPQ untuk bantuan penggunaan.</p></div></div>
    <div class="side-footer">RJI Smart TPQ <span>â€¢</span> Demo</div>
  </aside>
  <div class="main-area">
    <header class="topbar"><div class="top-left"><button class="mobile-menu icon-button" aria-label="Buka navigasi" aria-controls="main-navigation" aria-expanded={menuOpen} onclick={() => menuOpen = true}><Menu size={22}/></button><span class="crumb">RJI Smart TPQ</span><ChevronRight size={15}/><strong>{title}</strong></div><div class="top-right"><a class="login-link" href="/akses">Data tersimpan</a><span class="demo-pill"><span></span> Mode demo</span><button class="icon-button bell" aria-label="Notifikasi belum tersedia" onclick={() => simulate('Notifikasi belum tersedia.')}><Bell size={19}/></button><div class="profile"><div class="avatar">{role === 'Admin' ? 'AD' : role === 'Wali Santri' ? 'WS' : 'GK'}</div><div class="profile-text"><strong>{role}</strong><span>Akun contoh</span></div><ChevronDown size={15}/></div></div></header>
    <main>
      <div class="demo-banner"><Info size={16}/><span><strong>Anda sedang melihat demo.</strong> Semua data adalah contoh dan tidak tersimpan permanen.</span><label>Perspektif <select bind:value={role} onchange={changeRole} aria-label="Pilih perspektif demo"><option>Admin</option><option>Guru / Wali Kelas</option><option>Wali Santri</option></select></label><a class="mobile-access-link" href="/akses">Data tersimpan</a></div>
      {#if notice}<div class="notice" role="status"><Info size={17}/><span>{notice}</span><button class="icon-button" aria-label="Tutup pemberitahuan" onclick={() => notice = ''}><X size={16}/></button></div>{/if}

      {#if view === 'dashboard'}
        <div class="page-heading"><div><div class="breadcrumb-small">Beranda <ChevronRight size={13}/> Dashboard</div><h1>Assalamuâ€™alaikum, {role === 'Wali Santri' ? 'Wali Santri' : role === 'Admin' ? 'Admin' : 'Ustadz / Ustadzah'}</h1><p>Pantau pembelajaran dan perkembangan santri dalam satu tempat.{role === "Guru / Wali Kelas" ? " Perspektif guru contoh ditugaskan pada Kelas 1A." : ""}</p></div><div class="heading-actions"><span class="date-label"><CalendarDays size={16}/> Tahun ajaran contoh</span>{#if role !== 'Wali Santri'}<button class="primary" onclick={() => navigate('pembelajaran')}><Plus size={17}/> Input pembelajaran</button>{/if}</div></div>
        {#if role === 'Wali Santri'}
          <section class="welcome-panel"><div><h2>Perjalanan belajar, selangkah demi selangkah.</h2><p>Lihat kehadiran dan perkembangan anak pada data contoh.</p><button class="light-button" onclick={() => navigate('perkembangan')}>Lihat perkembangan <ArrowUpRight size={16}/></button></div><div class="welcome-art"><BookOpen size={70} strokeWidth={1}/></div></section>
        {:else}
          <section class="summary-grid" aria-label="Ringkasan contoh"><article class="summary"><div class="summary-icon green"><Users size={21}/></div><div><span>Santri aktif</span><strong>{permittedStudents.length}</strong><small>Santri pada data contoh</small></div><ArrowUpRight size={16} class="summary-arrow"/></article><article class="summary"><div class="summary-icon gold"><GraduationCap size={21}/></div><div><span>Guru aktif</span><strong>{extraEntries.filter(e => e.kind === "guru" && availableClasses.includes(e.detail)).length}</strong><small>Pengajar contoh</small></div><ArrowUpRight size={16} class="summary-arrow"/></article><article class="summary"><div class="summary-icon blue"><School size={21}/></div><div><span>Kelas aktif</span><strong>{availableClasses.length}</strong><small>Kelas pada data contoh</small></div><ArrowUpRight size={16} class="summary-arrow"/></article><article class="summary"><div class="summary-icon mint"><CalendarDays size={21}/></div><div><span>Pertemuan</span><strong>3</strong><small>Contoh per pekan</small></div><ArrowUpRight size={16} class="summary-arrow"/></article></section>
          <div class="content-grid"><section class="panel overview"><div class="panel-head"><div><h2>Ringkasan pembelajaran</h2><p>Gambaran data contoh untuk periode ini</p></div><button class="text-button" onclick={() => navigate('laporan')}>Lihat laporan <ChevronRight size={15}/></button></div><div class="overview-body"><div class="progress-card"><div class="progress-label"><span>Kehadiran santri</span><span class="tag">Periode contoh</span></div><div class="metric-line"><strong>{totals.attendancePercent === null ? "â€”" : `${totals.attendancePercent}%`}</strong><span>dari catatan contoh</span></div><div class="track"><div class="bar" style={`width: ${totals.attendancePercent ?? 0}%`}></div></div><div class="legend"><span><i class="dot green-dot"></i> Hadir <b>{present}</b></span><span><i class="dot gold-dot"></i> Lainnya <b>{permittedStudents.filter(s => ["Izin", "Sakit", "Alpa"].includes(s.attendance)).length}</b></span></div></div><div class="progress-card"><div class="progress-label"><span>Kelancaran belajar</span><span class="tag">Periode contoh</span></div><div class="metric-line"><strong>{totals.fluencyPercent === null ? "â€”" : `${totals.fluencyPercent}%`}</strong><span>dari santri hadir</span></div><div class="track"><div class="bar gold-bar" style={`width: ${present ? smooth / present * 100 : 0}%`}></div></div><div class="legend"><span><i class="dot green-dot"></i> Lancar <b>{smooth}</b></span><span><i class="dot gold-dot"></i> Belum lancar <b>{present - smooth}</b></span></div></div></div><div class="overview-note"><Info size={15}/> Angka di atas menggunakan data sintetis untuk demonstrasi.</div></section>
          <section class="panel schedule"><div class="panel-head"><div><h2>Aktivitas terbaru</h2><p>Contoh aktivitas pembelajaran</p></div><Clock3 size={18}/></div><div class="activity"><div class="activity-icon"><BookOpenCheck size={17}/></div><div><strong>Pembelajaran kelas 1A</strong><p>Catatan pertemuan contoh</p></div><span>Hari ini</span></div><div class="activity"><div class="activity-icon amber"><ClipboardList size={17}/></div><div><strong>Rekap kehadiran</strong><p>Data kelas siap ditinjau</p></div><span>Kemarin</span></div><div class="activity"><div class="activity-icon"><FileText size={17}/></div><div><strong>Rapor semester</strong><p>Pratinjau format rapor</p></div><span>Contoh</span></div><button class="outline full" onclick={() => navigate('laporan')}>Lihat semua laporan <ChevronRight size={15}/></button></section></div>
          <section class="panel class-panel"><div class="panel-head"><div><h2>Monitoring per kelas</h2><p>Ringkasan kelas pada data contoh</p></div><button class="text-button" onclick={() => navigate('kelas')}>Lihat semua kelas <ChevronRight size={15}/></button></div><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table region needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Tabel, dapat digeser ke samping" tabindex="0"><table><thead><tr><th>Kelas</th><th>Wali kelas</th><th>Jumlah santri</th><th>Kehadiran contoh</th><th>Status</th><th></th></tr></thead><tbody>{#each availableClasses as cls}{@const classPercent = summarizeAttendance(rows.filter(s => s.className === cls)).attendancePercent}<tr><td><strong>{cls}</strong></td><td>{extraEntries.find(e => e.kind === 'kelas' && e.name === cls)?.detail ?? 'Belum ditetapkan'}</td><td>{rows.filter((s) => s.className === cls).length} santri</td><td><span class="mini-track"><i style={`width: ${classPercent ?? 0}%`}></i></span> {classPercent === null ? 'â€”' : `${classPercent}%`}</td><td><span class="badge success">Aktif</span></td><td><button class="row-link" onclick={() => { selectedClass = cls; navigate('pembelajaran'); }}>Lihat <ChevronRight size={14}/></button></td></tr>{/each}</tbody></table></div></section>
        {/if}
      {:else if view === 'santri'}
        <div class="page-heading"><div><div class="breadcrumb-small">Pengelolaan <ChevronRight size={13}/> Data Santri</div><h1>Data Santri</h1><p>Kelola dan pantau daftar santri di setiap kelas.</p></div>{#if role === 'Admin'}<button class="primary" onclick={() => { editingStudent = null; studentName = ''; studentId = ''; addingStudent = !addingStudent; }}><Plus size={17}/> Tambah santri</button>{/if}</div>
        {#if addingStudent && role === 'Admin'}<form class="panel inline-form" onsubmit={addStudent}><h2>{editingStudent ? "Ubah" : "Tambah"} santri contoh</h2><div class="form-grid"><label>Nama santri<input bind:value={studentName} required placeholder="Nama lengkap"/></label><label>NIS<input bind:value={studentId} readonly={!!editingStudent} required placeholder="Nomor induk"/></label><label>Kelas<select bind:value={selectedClass}>{#each availableClasses as cls}<option>{cls}</option>{/each}</select></label></div><div class="form-actions"><button type="button" class="outline" onclick={() => { addingStudent = false; editingStudent = null; studentName = ""; studentId = ""; }}>Batal</button><button class="primary">Simpan contoh</button></div></form>{/if}
        <section class="panel"><div class="panel-head"><div><h2>Daftar santri</h2><p>{visibleRows.length} santri contoh ditampilkan</p></div><button class="outline" onclick={() => exportCsv('students')}><Download size={16}/> Ekspor CSV contoh</button></div><div class="filters"><label class="search"><Search size={17}/><input bind:value={search} placeholder="Cari nama atau NIS..." aria-label="Cari nama atau NIS"/></label><span class="tag">Semua kelas</span></div><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table region needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Tabel, dapat digeser ke samping" tabindex="0"><table><thead><tr><th>Santri</th><th>NIS</th><th>Kelas</th><th>Capaian</th><th>Status</th><th></th></tr></thead><tbody>{#each visibleRows as student}<tr><td><div class="person"><div class="person-avatar">{student.name.slice(0,1)}</div><strong>{student.name}</strong></div></td><td>{student.id}</td><td>{student.className}</td><td>{student.jilid ? `Jilid ${student.jilid} Â· Hal. ${student.page}` : 'Belum ada catatan'}</td><td><span class="badge success">Aktif</span></td><td><button class="row-link" onclick={() => { selectedStudent = student.id; navigate('perkembangan'); }}>Lihat <ChevronRight size={14}/></button>{#if role === "Admin"}<button class="row-link" onclick={() => editStudent(student)} aria-label={`Ubah ${student.name}`}>Ubah</button>{/if}</td></tr>{:else}<tr><td colspan="6" class="empty">Tidak ada santri yang cocok dengan pencarian.</td></tr>{/each}</tbody></table></div></section>
      {:else if view === 'pembelajaran'}
        <div class="page-heading"><div><div class="breadcrumb-small">Pembelajaran <ChevronRight size={13}/> Input pertemuan</div><h1>Input Pembelajaran</h1><p>Catat kehadiran dan perkembangan santri per pertemuan.</p></div><span class="tag">Data contoh</span></div>
        <section class="panel"><div class="panel-head"><div><h2>Detail pertemuan</h2><p>Pilih kelas dan lengkapi catatan setiap santri.</p></div></div><div class="form-grid"><label>Tanggal pertemuan<input type="date" bind:value={lessonDate} onchange={loadLessonDraft}/></label><label>Kelas<select bind:value={selectedClass} onchange={loadLessonDraft}>{#each availableClasses as cls}<option>{cls}</option>{/each}</select></label><label>Pertemuan<select bind:value={lessonNumber} onchange={loadLessonDraft}><option>Pertemuan 1</option><option>Pertemuan 2</option><option>Pertemuan 3</option></select></label></div></section>
        <section class="panel"><div class="panel-head"><div><h2>Daftar santri</h2><p>{classRows.length} santri dalam {selectedClass}</p></div><span class="tag">Perubahan hanya di tampilan ini</span></div><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table region needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Tabel, dapat digeser ke samping" tabindex="0"><table class="input-table"><thead><tr><th>Nama santri</th><th>Kehadiran</th><th>Jilid</th><th>Halaman</th><th>Kelancaran</th></tr></thead><tbody>{#each lessonClassRows as student}<tr><td><strong>{student.name}</strong><small class="under">{student.id}</small></td><td><select bind:value={student.attendance} aria-label={`Kehadiran ${student.name}`}><option value="">Belum dicatat</option><option>Hadir</option><option>Izin</option><option>Sakit</option><option>Alpa</option></select></td><td><input bind:value={student.jilid} disabled={student.attendance !== 'Hadir'} aria-label={`Jilid ${student.name}`} /></td><td><input type="number" min="1" bind:value={student.page} disabled={student.attendance !== 'Hadir'} aria-label={`Halaman ${student.name}`}/></td><td><select bind:value={student.fluency} disabled={student.attendance !== 'Hadir'} aria-label={`Kelancaran ${student.name}`}><option value="">Pilih kelancaran</option><option>Lancar</option><option>Belum lancar</option></select></td></tr>{/each}</tbody></table></div><div class="form-actions"><button class="outline" onclick={() => { saveLessonDraft(); notice = 'Draft contoh tetap tersimpan selama halaman ini terbuka; belum tersimpan di server.'; }}><Save size={16}/> Simpan draft</button><button class="primary" onclick={sendLesson}><Send size={16}/> Kirim laporan</button></div></section>
      {:else if view === 'laporan'}
        <div class="page-heading"><div><div class="breadcrumb-small">Monitoring <ChevronRight size={13}/> Laporan</div><h1>Laporan Pembelajaran</h1><p>Tinjau kehadiran dan perkembangan santri berdasarkan periode.</p></div><button class="outline" onclick={() => exportCsv('report')}><Download size={16}/> Ekspor CSV contoh</button></div><section class="panel"><div class="panel-head"><div><h2>Filter laporan</h2><p>Pilih cakupan laporan yang ingin dilihat.</p></div></div><div class="form-grid"><label>Jenis laporan<select bind:value={reportPeriod}><option>Harian</option><option>Pekanan</option><option>Bulanan</option><option>Tahunan</option></select></label><label>Kelas<select bind:value={selectedClass}>{#each availableClasses as cls}<option>{cls}</option>{/each}</select></label><label>Tanggal acuan<input type="date" bind:value={reportDate}/></label></div></section><section class="panel"><div class="panel-head"><div><h2>Laporan {reportPeriod.toLowerCase()} Â· {selectedClass}</h2><p>{filteredSessions.length} pertemuan contoh yang telah dikirim. Bukan laporan resmi.</p></div><button class="outline" onclick={() => window.print()}><Printer size={16}/> Cetak contoh</button></div><div class="report-stats"><div><span>Santri tercatat</span><strong>{new Set(reportRows.map(s => s.id)).size}</strong></div><div><span>Hadir</span><strong>{reportSummary.present}</strong></div><div><span>Izin</span><strong>{reportRows.filter(s => s.attendance === 'Izin').length}</strong></div><div><span>Sakit</span><strong>{reportRows.filter(s => s.attendance === 'Sakit').length}</strong></div><div><span>Alpa</span><strong>{reportRows.filter(s => s.attendance === 'Alpa').length}</strong></div><div><span>Kehadiran</span><strong>{reportSummary.attendancePercent === null ? '-' : `${reportSummary.attendancePercent}%`}</strong></div></div><p class="muted">Kehadiran = hadir dibagi (hadir + izin + sakit + alpa). Hanya pertemuan contoh yang dikirim dihitung; persentase dibulatkan ke bilangan bulat.</p>{#if reportPeriod === 'Tahunan'}<div class="annual-summary"><h3>Ringkasan per bulan</h3><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table region needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Rekap bulanan, dapat digeser ke samping" tabindex="0"><table><thead><tr><th>Bulan</th><th>Pertemuan</th><th>Hadir</th><th>Izin</th><th>Sakit</th><th>Alpa</th></tr></thead><tbody>{#each Array.from({ length: 12 }, (_, i) => i + 1) as month}{@const monthSessions = filteredSessions.filter(session => Number(session.date.slice(5, 7)) === month)}{@const monthRows = monthSessions.flatMap(session => session.rows)}<tr><td>{new Intl.DateTimeFormat('id-ID', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, month - 1, 1)))}</td><td>{monthSessions.length}</td><td>{monthRows.filter(item => item.attendance === 'Hadir').length}</td><td>{monthRows.filter(item => item.attendance === 'Izin').length}</td><td>{monthRows.filter(item => item.attendance === 'Sakit').length}</td><td>{monthRows.filter(item => item.attendance === 'Alpa').length}</td></tr>{/each}</tbody></table></div></div>{/if}<!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table region needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Tabel, dapat digeser ke samping" tabindex="0"><table><thead><tr><th>Tanggal</th><th>Nama santri</th><th>Kehadiran</th><th>Capaian</th><th>Kelancaran</th><th></th></tr></thead><tbody>{#each reportRows as s}<tr><td>{s.date} <small class="under">{s.number}</small></td><td><strong>{s.name}</strong></td><td>{s.attendance || 'Belum dicatat'}</td><td>{s.attendance === 'Hadir' && s.jilid && s.page ? `Jilid ${s.jilid} Â· Hal. ${s.page}` : 'â€”'}</td><td>{s.attendance === 'Hadir' ? s.fluency : 'â€”'}</td><td><button class="row-link" onclick={() => { selectedStudent = s.id; navigate('perkembangan'); }}>Detail <ChevronRight size={14}/></button></td></tr>{:else}<tr><td colspan="6" class="empty">Tidak ada pertemuan terkirim pada periode ini.</td></tr>{/each}</tbody></table></div></section>
      {:else if view === 'rapor'}
        {#if selected}
        <div class="page-heading"><div><div class="breadcrumb-small">Penilaian <ChevronRight size={13}/> Rapor Santri</div><h1>Rapor Santri</h1><p>Siapkan penilaian dan lihat pratinjau rapor semester.</p></div><button class="outline" onclick={() => window.print()}><Printer size={16}/> Cetak contoh</button></div><div class="notice"><Info size={17}/><span>Komponen nilai adalah contoh. Bobot, predikat, dan pengesahan menunggu aturan resmi TPQ.</span></div><section class="panel"><div class="panel-head"><div><h2>Informasi rapor</h2><p>Pilih santri untuk melihat format penilaian. Draf dipertahankan sementara saat berpindah, dan hilang jika halaman dimuat ulang.</p></div></div><div class="form-grid"><label>Santri<select bind:value={selectedStudent} onchange={loadReportDraft}>{#each permittedStudents as s}<option value={s.id}>{s.name} â€” {s.className}</option>{/each}</select></label><label>Tahun ajaran<input value={schoolYear} readonly/></label><label>Periode<select bind:value={reportSemester} onchange={loadReportDraft}><option>Semester 1</option><option>Semester 2</option></select></label></div></section><div class="rapor-grid"><div>{#each scoreGroups as group}<section class="panel score-panel"><div class="panel-head"><div><h2>{group.title}</h2><p>Masukkan nilai contoh dari 0 sampai 100.</p></div><span class="tag">{group.items.length} komponen</span></div><div class="score-list">{#each group.items as item}<label><span>{item}</span><input type="number" min="0" max="100" placeholder="â€”" bind:value={scores[item]} aria-label={`Nilai ${item}`}/></label>{/each}</div></section>{/each}<section class="panel"><h2>Catatan wali kelas</h2><label class="field-label">Capaian hafalan<input bind:value={hafalan} placeholder="Contoh: surat yang telah dihafal"/></label><label class="field-label">Nasihat untuk santri<textarea bind:value={note} placeholder="Tuliskan catatan perkembangan..."></textarea></label><div class="form-actions"><button class="outline" onclick={saveReportDraft}><Save size={16}/> Simpan draft</button><button class="primary" onclick={() => simulate('Pengajuan rapor belum tersedia.')}><Send size={16}/> Ajukan rapor</button></div></section></div><aside class="panel preview report-preview"><div class="panel-head"><div><h2>Pratinjau rapor</h2><p>Format contoh</p></div><Eye size={18}/></div><div class="preview-brand"><BookOpen size={23}/><strong>RJI SMART TPQ</strong><span>Riyadhul Jannah Indonesia</span></div><div class="preview-title">RAPOR SANTRI<small>{reportSemester} Â· {schoolYear} (contoh)</small></div><div class="preview-meta"><span>Nama</span><strong>{selected.name}</strong><span>NIS</span><strong>{selected.id}</strong><span>Kelas</span><strong>{selected.className}</strong></div><div class="preview-summary"><span>Komponen terisi</span><strong>{Object.values(scores).filter(v => v !== '' && v != null).length} / 17</strong></div>
          {#each scoreGroups as group}<section class="preview-section"><h3>{group.title}</h3>{#each group.items as item}<div class="preview-row"><span>{item}</span><strong>{scores[item] ?? 'â€”'}</strong></div>{/each}</section>{/each}
          <div class="preview-meta"><span>Jilid</span><strong>{selected.jilid || 'Belum ada data'}</strong><span>Kehadiran</span><strong>{selected.attendance || 'Belum dicatat'} (pertemuan contoh)</strong><span>Hafalan</span><strong>{hafalan || 'Belum diisi'}</strong></div><section class="preview-section"><h3>Nasihat wali kelas</h3><p>{note || 'Belum diisi'}</p></section><p class="preview-note">Rata-rata dan predikat akan ditampilkan setelah aturan resmi ditetapkan.</p></aside></div>
        {:else}<section class="panel empty-state"><h2>Belum ada santri yang dapat ditampilkan</h2><p>Belum ada santri contoh dalam cakupan perspektif ini.</p></section>{/if}
      {:else if view === 'perkembangan'}
        {#if selected}
        <div class="page-heading"><div><div class="breadcrumb-small">Monitoring <ChevronRight size={13}/> Perkembangan Santri</div><h1>Perkembangan Santri</h1><p>Lihat perjalanan belajar dan kehadiran santri.</p></div><button class="outline" onclick={() => window.print()}><Printer size={16}/> Cetak contoh</button></div><section class="panel student-header"><div class="large-avatar">{selected.name.slice(0,1)}</div><div><h2>{selected.name}</h2><p>{selected.id} &nbsp; â€¢ &nbsp; {selected.className}</p><span class="badge success">Santri aktif</span></div>{#if role !== 'Wali Santri'}<label>Pilih santri<select bind:value={selectedStudent}>{#each permittedStudents as s}<option value={s.id}>{s.name}</option>{/each}</select></label>{/if}</section><div class="tabs">{#each ['Perkembangan', 'Kehadiran', 'Rapor'] as tab}<button class:current={activeTab === tab} onclick={() => activeTab = tab}>{tab}</button>{/each}</div>{#if activeTab === 'Perkembangan'}<div class="content-grid"><section class="panel"><div class="panel-head"><div><h2>Capaian saat ini</h2><p>Catatan terakhir pada data contoh</p></div><div class="summary-icon green"><BookOpen size={20}/></div></div><div class="achievement"><span>Bacaan Al-Qurâ€™an</span><strong>{selected.jilid && selected.page ? `Jilid ${selected.jilid} Â· Halaman ${selected.page}` : 'Belum ada capaian'}</strong><p>Terus mendampingi setiap langkah belajar santri.</p></div></section><section class="panel"><h2>Ringkasan kehadiran</h2><p class="muted">Data contoh pertemuan terakhir</p><div class="report-stats two"><div><span>Kehadiran</span><strong>{selected.attendance || 'Belum dicatat'}</strong></div><div><span>Kelancaran</span><strong>{selected.attendance === 'Hadir' ? selected.fluency : 'â€”'}</strong></div></div></section></div>{:else if activeTab === 'Kehadiran'}<section class="panel"><h2>Riwayat kehadiran</h2><p class="muted">Contoh catatan pertemuan terakhir.</p>{#each studentHistory as record}<div class="activity"><div class="activity-icon"><CalendarDays size={17}/></div><div><strong>{record.date} Â· {record.number}</strong><p>{record.className} {record.attendance === "Hadir" && record.jilid && record.page ? `Â· Jilid ${record.jilid}, hal. ${record.page}` : ""}</p></div><span class="badge success">{record.attendance}</span></div>{:else}<p class="empty">Belum ada pertemuan contoh untuk santri ini.</p>{/each}</section>{:else}<section class="panel empty-state"><FileText size={28}/><h2>Belum ada rapor resmi</h2><p>Rapor yang telah disahkan akan ditampilkan di sini. Draft contoh tidak dibagikan kepada wali.</p>{#if role !== "Wali Santri"}<button class="outline" onclick={() => navigate("rapor")}>Buka penilaian rapor contoh</button>{/if}</section>{/if}
        {:else}<section class="panel empty-state"><h2>Belum ada santri yang dapat ditampilkan</h2><p>Belum ada santri contoh dalam cakupan perspektif ini.</p></section>{/if}
      {:else if view === 'guru'}
        <div class="page-heading"><div><div class="breadcrumb-small">Pengelolaan <ChevronRight size={13}/> Data Guru</div><h1>Data Guru</h1><p>Kelola data pengajar dan penugasan kelas.</p></div><button class="primary" onclick={() => openNewEntry('guru')}><Plus size={17}/> Tambah guru</button></div>{#if editor === 'guru'}<form class="panel inline-form" onsubmit={saveDemoEntry}><h2>{editingEntry ? "Ubah" : "Tambah"} guru contoh</h2><p class="muted">Data pada formulir ini tidak disimpan atau dikirim.</p><div class="form-grid" style="margin-top:16px"><label>Nama<input name="name" required value={editingEntry?.name ?? ""} placeholder="Masukkan nama"/></label><label>Kelas ditugaskan<select name="detail" value={editingEntry?.detail ?? classList[0]}>{#each classList as cls}<option>{cls}</option>{/each}</select></label></div><div class="form-actions"><button type="button" class="outline" onclick={() => { editor = null; editingEntry = null; }}>Batal</button><button class="primary" type="submit">Simpan contoh</button></div></form>{/if}<section class="panel"><div class="panel-head"><div><h2>Daftar guru</h2><p>{extraEntries.filter(e => e.kind === 'guru').length} guru contoh ditampilkan</p></div></div><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table region needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Tabel, dapat digeser ke samping" tabindex="0"><table><thead><tr><th>Nama guru</th><th>Penugasan</th><th>Status</th><th></th></tr></thead><tbody>{#each extraEntries.filter(e => e.kind === 'guru') as entry}<tr><td><strong>{entry.name}</strong></td><td>{entry.detail}</td><td><span class="badge success">Contoh</span></td><td><button class="row-link" onclick={() => openEntry(entry)} aria-label={`Ubah ${entry.name}`}>Ubah <ChevronRight size={14}/></button></td></tr>{/each}</tbody></table></div></section>
        <section class="panel" aria-labelledby="teacher-attendance-title">
          <div class="panel-head"><div><h2 id="teacher-attendance-title">Presensi guru contoh</h2><p>Data hanya berada di halaman ini. Draf tidak masuk rekap sebelum disimpan. Arti H, EV, dan TB belum ditetapkan; centang tidak menjadi nilai rapor.</p></div></div>
          <form onsubmit={saveTeacherRecord}>
            <div class="form-grid">
              <label>Guru<select bind:value={teacherName} onchange={loadTeacherRecord}>{#each extraEntries.filter(e => e.kind === 'guru') as teacher}<option value={teacher.name}>{teacher.name}</option>{/each}</select></label>
              <label>Tanggal<input type="date" bind:value={teacherDate} onchange={loadTeacherRecord} required/></label>
              <label>Jam datang (opsional)<input type="time" bind:value={teacherArrival}/></label>
              <label>Jam pulang (opsional)<input type="time" bind:value={teacherDeparture}/></label>
            </div>
            <fieldset class="teacher-checks"><legend>Centang kegiatan contoh</legend><p class="muted">Tidak dicentang belum berarti tidak hadir. Isi kedua jam jika mencatat jam amal.</p><div>{#each [{ key: 'h', label: 'H' }, { key: 'session1', label: 'Sesi 1' }, { key: 'session2', label: 'Sesi 2' }, { key: 'session3', label: 'Sesi 3' }, { key: 'ev', label: 'EV' }, { key: 'tb', label: 'TB' }] as item}<label><input type="checkbox" bind:checked={teacherChecks[item.key as keyof TeacherAttendance]}/>{item.label}</label>{/each}</div></fieldset>
            <div class="form-actions"><button class="primary" type="submit"><Save size={16}/> Simpan contoh</button></div>
          </form>
          <div class="annual-summary"><h3>Rekap bulan {teacherDate.slice(0, 7)}</h3><p class="muted">{teacherMonthRows.length} tanggal tersimpan; H terpisah dari total centang kegiatan.</p><div class="report-stats"><div><span>H</span><strong>{teacherMonthSummary.h}</strong></div><div><span>Sesi 1</span><strong>{teacherMonthSummary.session1}</strong></div><div><span>Sesi 2</span><strong>{teacherMonthSummary.session2}</strong></div><div><span>Sesi 3</span><strong>{teacherMonthSummary.session3}</strong></div><div><span>EV</span><strong>{teacherMonthSummary.ev}</strong></div><div><span>TB</span><strong>{teacherMonthSummary.tb}</strong></div><div><span>Total kegiatan</span><strong>{teacherMonthSummary.activities}</strong></div></div><p class="muted">Jam tercatat pekan pilihan (Senin sampai Minggu): {teacherWeekRows.length ? formatMinutes(teacherWeekMinutes) : '-'}. Estimasi empat minggu: {teacherWeekRows.length ? formatMinutes(teacherWeekMinutes * 4) : '-'}; ini bukan total aktual bulanan.</p></div>
        </section>
      {:else if view === 'wali'}
        <div class="page-heading"><div><div class="breadcrumb-small">Pengelolaan <ChevronRight size={13}/> Data Wali Santri</div><h1>Data Wali Santri</h1><p>Kelola hubungan wali dengan santri yang didampingi.</p></div><button class="primary" onclick={() => openNewEntry('wali')}><Plus size={17}/> Tambah wali</button></div>{#if editor === 'wali'}<form class="panel inline-form" onsubmit={saveDemoEntry}><h2>{editingEntry ? "Ubah" : "Tambah"} wali santri contoh</h2><p class="muted">Data pada formulir ini tidak disimpan atau dikirim.</p><div class="form-grid" style="margin-top:16px"><label>Nama<input name="name" required value={editingEntry?.name ?? ""} placeholder="Masukkan nama"/></label><label>Santri terkait<select name="detail" value={editingEntry?.detail ?? rows[0]?.id}>{#each rows as student}<option value={student.id}>{student.name} Â· {student.id}</option>{/each}</select></label><label>Hubungan<input name="extra" value={editingEntry?.extra ?? ""} required placeholder="Orang tua / wali"/></label></div><div class="form-actions"><button type="button" class="outline" onclick={() => { editor = null; editingEntry = null; }}>Batal</button><button class="primary" type="submit">Simpan contoh</button></div></form>{/if}<section class="panel"><div class="panel-head"><div><h2>Daftar wali santri</h2><p>Data sintetis untuk peninjauan.</p></div></div><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table region needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Tabel, dapat digeser ke samping" tabindex="0"><table><thead><tr><th>Nama wali</th><th>Santri terkait</th><th>Hubungan</th><th>Status</th><th></th></tr></thead><tbody>{#each extraEntries.filter(e => e.kind === 'wali') as entry}<tr><td><strong>{entry.name}</strong></td><td>{rows.find(student => student.id === entry.detail)?.name ?? "Santri tidak ditemukan"}</td><td>{entry.extra}</td><td><span class="badge success">Contoh</span></td><td><button class="row-link" onclick={() => openEntry(entry)} aria-label={`Ubah ${entry.name}`}>Ubah <ChevronRight size={14}/></button></td></tr>{/each}</tbody></table></div></section>
      {:else if view === 'akun'}
        <div class="page-heading"><div><div class="breadcrumb-small">Pengelolaan <ChevronRight size={13}/> Akun Pengguna</div><h1>Akun Pengguna</h1><p>Kelola akses admin, guru, dan wali santri.</p></div><button class="primary" onclick={() => openNewEntry('akun')}><Plus size={17}/> Tambah akun</button></div>{#if editor === 'akun'}<form class="panel inline-form" onsubmit={saveDemoEntry}><h2>{editingEntry ? "Ubah" : "Tambah"} akun contoh</h2><p class="muted">Data pada formulir ini tidak disimpan atau dikirim.</p><div class="form-grid" style="margin-top:16px"><label>Nama<input name="name" required value={editingEntry?.name ?? ""} placeholder="Masukkan nama"/></label><label>Email<input name="detail" value={editingEntry?.detail ?? ""} type="email" required placeholder="nama@example.test"/></label><label>Peran<select name="extra" value={editingEntry?.extra ?? "Admin"}><option>Admin</option><option>Guru / Wali Kelas</option><option>Wali Santri</option></select></label></div><div class="form-actions"><button type="button" class="outline" onclick={() => { editor = null; editingEntry = null; }}>Batal</button><button class="primary" type="submit">Simpan contoh</button></div></form>{/if}<section class="panel"><div class="panel-head"><div><h2>Akun contoh</h2><p>Pembuatan, pengaturan peran, dan pemulihan akun akan terhubung pada tahap backend.</p></div></div><!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table region needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Tabel, dapat digeser ke samping" tabindex="0"><table><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th></th></tr></thead><tbody>{#each extraEntries.filter(e => e.kind === 'akun') as entry}<tr><td><strong>{entry.name}</strong></td><td>{entry.detail}</td><td>{entry.extra}</td><td><span class="badge success">Contoh</span></td><td><button class="row-link" onclick={() => openEntry(entry)} aria-label={`Ubah ${entry.name}`}>Ubah <ChevronRight size={14}/></button></td></tr>{/each}</tbody></table></div></section>
      {:else if view === 'kelas'}
        <div class="page-heading"><div><div class="breadcrumb-small">Pengelolaan <ChevronRight size={13}/> Data Kelas</div><h1>Data Kelas</h1><p>Kelola kelas dan lihat daftar santri di setiap kelas.</p></div>{#if role === 'Admin'}<button class="primary" onclick={() => openNewEntry('kelas')}><Plus size={17}/> Tambah kelas</button>{/if}</div>{#if editor === 'kelas' && role === 'Admin'}<form class="panel inline-form" onsubmit={saveDemoEntry}><h2>{editingEntry ? "Ubah" : "Tambah"} kelas contoh</h2><p class="muted">Data pada formulir ini tidak disimpan atau dikirim.</p><div class="form-grid" style="margin-top:16px"><label>Nama<input name="name" required value={editingEntry?.name ?? ""} readonly={!!editingEntry} placeholder="Masukkan nama"/></label><label>Wali kelas<select name="detail" value={editingEntry?.detail ?? "Ustadzah Amina"}>{#each extraEntries.filter(e => e.kind === "guru") as teacher}<option>{teacher.name}</option>{/each}</select></label><label>Tahun ajaran<input value={schoolYear} readonly/></label></div><div class="form-actions"><button type="button" class="outline" onclick={() => { editor = null; editingEntry = null; }}>Batal</button><button class="primary" type="submit">Simpan contoh</button></div></form>{/if}<div class="class-grid">{#each availableClasses as cls}<section class="panel class-card"><div class="class-icon"><School size={21}/></div><h2>{cls}</h2><span class="badge success">Aktif</span><p>Wali kelas: {extraEntries.find(e => e.kind === 'kelas' && e.name === cls)?.detail ?? 'Belum ditetapkan'}</p><div class="class-footer"><span><Users size={16}/> {rows.filter(s => s.className === cls).length} santri</span>{#if role === "Admin"}<button class="row-link" onclick={() => { const entry = extraEntries.find(e => e.kind === "kelas" && e.name === cls); if (entry) openEntry(entry); }}>Ubah</button>{/if}<button class="row-link" onclick={() => { selectedClass = cls; navigate('pembelajaran'); }}>Buka kelas <ChevronRight size={14}/></button></div></section>{/each}</div>
      {:else}
        <div class="page-heading"><div><div class="breadcrumb-small">Pengelolaan <ChevronRight size={13}/> Pengaturan</div><h1>Pengaturan</h1><p>Kelola pengaturan dasar dan data aplikasi.</p></div></div><section class="panel"><div class="panel-head"><div><h2>Tahun ajaran dan periode</h2><p>Pengaturan contoh untuk peninjauan antarmuka.</p></div></div><div class="form-grid">{#if editingPeriod}<label>Tahun ajaran<input bind:value={yearInput} required placeholder="2026 / 2027"/></label><label>Periode aktif<select bind:value={semesterInput}><option>Semester 1</option><option>Semester 2</option></select></label>{:else}<label>Tahun ajaran<input value={schoolYear} readonly/></label><label>Periode aktif<input value={activeSemester} readonly/></label>{/if}</div><div class="form-actions">{#if editingPeriod}<button class="outline" onclick={() => editingPeriod = false}>Batal</button><button class="primary" onclick={() => { if (!yearInput.trim()) { notice = 'Isi tahun ajaran contoh.'; return; } schoolYear = yearInput.trim(); activeSemester = semesterInput; editingPeriod = false; notice = 'Pengaturan contoh berubah selama halaman ini terbuka; data laporan tetap difilter berdasarkan tanggal.'; }}>Simpan contoh</button>{:else}<button class="outline" onclick={() => { yearInput = schoolYear; semesterInput = activeSemester; editingPeriod = true; }}>Ubah pengaturan</button>{/if}</div></section><section class="panel"><h2>Impor data awal</h2><p class="muted">Tinjau dan verifikasi data sebelum digunakan dalam sistem.</p><label class="import-label">Berkas CSV contoh (maks. 1 MB)<input type="file" accept=".csv,text/csv" onchange={previewImport}/></label><p class="muted">Gunakan kolom NIS,Nama,Kelas. Berkas dibaca di perangkat ini dan tidak dikirim atau diimpor.</p>{#if importPreview}<div class="import-preview"><h3>Pratinjau: {importFileName}</h3><p class="muted">{importPreview.valid.length} baris dapat dibaca; {importPreview.errors.length} baris bermasalah. NIS dan kelas dibandingkan dengan data contoh; status santri belum diverifikasi.</p>{#if importPreview.errors.length}<ul>{#each importPreview.errors.slice(0,20) as issue}<li>{issue}</li>{/each}</ul>{/if}<!-- svelte-ignore a11y_no_noninteractive_tabindex (Scrollable table region needs keyboard focus) --><div class="table-wrap" role="region" aria-label="Tabel, dapat digeser ke samping" tabindex="0"><table><thead><tr><th>NIS</th><th>Nama</th><th>Kelas</th></tr></thead><tbody>{#each importPreview.valid.slice(0,50) as record}<tr><td>{record.id}</td><td>{record.name}</td><td>{record.className}</td></tr>{/each}</tbody></table></div>{#if importPreview.valid.length > 50}<p class="muted">Hanya 50 baris pertama ditampilkan.</p>{/if}</div>{/if}</section><section class="panel"><h2>Keamanan akun</h2><p class="muted">Kelola contoh akun; pemulihan kata sandi tersedia pada tahap integrasi.</p><button class="outline" onclick={() => navigate('akun')}><Settings size={16}/> Kelola akun</button></section>
      {/if}
      <footer><span>Â© RJI Smart TPQ <span class="footer-sep">â€¢</span> TPQ Riyadhul Jannah Indonesia</span><span>Mode demonstrasi</span></footer>
    </main>
  </div>
</div>





