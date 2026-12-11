import { formatDate } from './date-format';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

// Indonesian text for native constraint failures; null when the field is valid or carries an app-set message.
export function validationText(field: Field): string | null {
  const v = field.validity;
  if (v.valid || v.customError) return null;
  const input = field instanceof HTMLInputElement ? field : null;
  const type = input?.type ?? field.tagName.toLowerCase();
  if (v.valueMissing) {
    if (type === 'select' || type === 'select-one' || type === 'radio') return 'Pilih salah satu opsi.';
    if (type === 'checkbox') return 'Centang kotak ini untuk melanjutkan.';
    if (type === 'file') return 'Pilih berkas terlebih dahulu.';
    return 'Isian ini wajib diisi.';
  }
  if (v.badInput) return type === 'date' ? 'Tanggal belum lengkap atau tidak valid.' : type === 'number' ? 'Masukkan angka.' : 'Isian tidak valid.';
  if (v.typeMismatch) return type === 'email' ? 'Masukkan alamat email yang valid, misalnya nama@contoh.id.' : 'Format isian tidak sesuai.';
  if (v.tooShort) return `Minimal ${(field as HTMLInputElement).minLength} karakter (saat ini ${field.value.length}).`;
  if (v.tooLong) return `Maksimal ${(field as HTMLInputElement).maxLength} karakter.`;
  if (v.rangeUnderflow) return type === 'date' ? `Tanggal paling awal ${formatDate(input!.min)}.` : `Nilai minimal ${input!.min}.`;
  if (v.rangeOverflow) return type === 'date' ? `Tanggal paling akhir ${formatDate(input!.max)}.` : `Nilai maksimal ${input!.max}.`;
  if (v.stepMismatch) return type === 'number' ? 'Masukkan bilangan bulat yang sesuai.' : 'Nilai tidak sesuai.';
  if (v.patternMismatch) return field.title || 'Format isian tidak sesuai.';
  return 'Isian tidak valid.';
}

// Capture phase on the document runs before form-level handlers, so their inline hints read the Indonesian text.
// The message is cleared on the next task, so the browser re-validates natively on the next attempt.
export function installIndonesianValidation(doc: Document = document): () => void {
  const onInvalid = (event: Event) => {
    const field = event.target as Field;
    if (!field?.validity) return;
    const text = validationText(field);
    if (!text) return;
    field.setCustomValidity(text);
    setTimeout(() => { if (field.validationMessage === text) field.setCustomValidity(''); });
  };
  doc.addEventListener('invalid', onInvalid, true);
  return () => doc.removeEventListener('invalid', onInvalid, true);
}
