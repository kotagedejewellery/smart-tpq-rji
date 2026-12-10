// Student biodata fields shared by the server (validation) and the UI (labels, grouping).
// Approved set: no NIK, religion, or parents' birth/education details (data minimisation, PRD §6).
export type ProfileFieldType = 'text' | 'date' | 'gender' | 'count' | 'phone';
export type ProfileField = { key: string; column: string; label: string; type: ProfileFieldType; max?: number; guardian?: boolean };

export const profileGroups: { title: string; fields: ProfileField[] }[] = [
  { title: 'Identitas', fields: [
    { key: 'nickname', column: 'nickname', label: 'Nama panggilan', type: 'text', max: 60, guardian: true },
    { key: 'gender', column: 'gender', label: 'Jenis kelamin', type: 'gender', guardian: true },
    { key: 'birthPlace', column: 'birth_place', label: 'Tempat lahir', type: 'text', max: 100, guardian: true },
    { key: 'birthDate', column: 'birth_date', label: 'Tanggal lahir', type: 'date', guardian: true },
    { key: 'childOrder', column: 'child_order', label: 'Anak ke-', type: 'count' },
    { key: 'siblingCount', column: 'sibling_count', label: 'Dari bersaudara', type: 'count' },
    { key: 'aspiration', column: 'aspiration', label: 'Cita-cita', type: 'text', max: 100 },
    { key: 'address', column: 'address', label: 'Alamat', type: 'text', max: 300 }
  ] },
  { title: 'Penerimaan', fields: [
    { key: 'acceptedOn', column: 'accepted_on', label: 'Tanggal diterima', type: 'date', guardian: true },
    { key: 'initialJilid', column: 'initial_jilid', label: 'Jilid saat diterima', type: 'text', max: 30 }
  ] },
  { title: 'Sekolah formal', fields: [
    { key: 'schoolName', column: 'school_name', label: 'Nama sekolah', type: 'text', max: 150 },
    { key: 'schoolLevel', column: 'school_level', label: 'Jenjang', type: 'text', max: 30 },
    { key: 'schoolGrade', column: 'school_grade', label: 'Kelas sekolah', type: 'text', max: 30 }
  ] },
  { title: 'Orang tua', fields: [
    { key: 'fatherName', column: 'father_name', label: 'Nama ayah', type: 'text', max: 150 },
    { key: 'fatherJob', column: 'father_job', label: 'Pekerjaan ayah', type: 'text', max: 100 },
    { key: 'motherName', column: 'mother_name', label: 'Nama ibu', type: 'text', max: 150 },
    { key: 'motherJob', column: 'mother_job', label: 'Pekerjaan ibu', type: 'text', max: 100 },
    { key: 'parentPhone', column: 'parent_phone', label: 'No. HP orang tua', type: 'phone', max: 20 }
  ] }
];

export const profileFields = profileGroups.flatMap(group => group.fields);
export type ProfileValues = Record<string, string | number | null>;
export const genderLabel: Record<string, string> = { L: 'Laki-laki', P: 'Perempuan' };
