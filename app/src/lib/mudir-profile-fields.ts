// Mudir personal data: the guru biodata fields, without No. HP (kept on the term itself) and "Mulai mengajar"
// (a mudir has the term's start date instead). All optional; shared by the server (validation) and the UI (labels).
import { teacherProfileFields } from './teacher-profile-fields';

export const mudirProfileFields = teacherProfileFields.filter(field => field.key !== 'phone' && field.key !== 'startedOn');
