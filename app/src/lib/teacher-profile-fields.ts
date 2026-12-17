// Teacher personal data fields shared by the server (validation) and the UI (labels). All optional.
import type { ProfileField } from './student-profile-fields';

export const teacherProfileFields: ProfileField[] = [
  { key: 'gender', column: 'gender', label: 'Jenis kelamin', type: 'gender' },
  { key: 'birthPlace', column: 'birth_place', label: 'Tempat lahir', type: 'text', max: 100 },
  { key: 'birthDate', column: 'birth_date', label: 'Tanggal lahir', type: 'date' },
  { key: 'phone', column: 'phone', label: 'No. HP/WA', type: 'phone', max: 20 },
  { key: 'address', column: 'address', label: 'Alamat', type: 'text', max: 300 },
  { key: 'education', column: 'education', label: 'Pendidikan terakhir', type: 'text', max: 100 },
  { key: 'startedOn', column: 'started_on', label: 'Mulai mengajar', type: 'date' }
];

// Ustadz for men, Ustadzah for women; unknown gender shows the name alone.
export const teacherGreeting = (gender: string | null | undefined) => gender === 'L' ? 'Ustadz' : gender === 'P' ? 'Ustadzah' : '';
