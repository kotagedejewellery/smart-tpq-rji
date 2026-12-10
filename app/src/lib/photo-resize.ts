// Shrinks a chosen photo in the browser and re-encodes it as JPEG. Drawing to a canvas drops all metadata,
// including the GPS location phone cameras embed. The server still checks type and size.
export const PHOTO_MAX_BYTES = 300 * 1024;
const MAX_SIDE = 512;
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

export async function resizePhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('Pilih berkas gambar (JPEG, PNG, atau WebP).');
  if (file.size > MAX_SOURCE_BYTES) throw new Error('Berkas gambar terlalu besar; batas 15 MB.');
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error('Gambar tidak dapat dibaca. Coba foto lain.'); }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Peramban tidak dapat memproses gambar.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size <= PHOTO_MAX_BYTES) return blob;
  }
  throw new Error('Foto tidak dapat diperkecil di bawah 300 KB.');
}
