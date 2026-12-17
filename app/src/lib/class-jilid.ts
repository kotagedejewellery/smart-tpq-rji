// Class level shown on the class roster: Jilid 1-6, then Al-Qur'an. Stored as text; null means not set.
export const classJilidOptions = ['1', '2', '3', '4', '5', '6', "Al-Qur'an"] as const;

export function classJilidLabel(jilid: string | null | undefined): string {
  if (!jilid) return 'Belum ditentukan';
  return /^\d+$/.test(jilid) ? `Jilid ${jilid}` : jilid;
}

// "bin" / "binti" from the biodata gender; empty while gender is not recorded.
export function binBinti(gender: string | null | undefined): string {
  return gender === 'L' ? 'bin' : gender === 'P' ? 'binti' : '';
}
