// One password length rule for every role, shared by the server and the forms.
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const passwordLengthValid = (value: unknown): value is string =>
  typeof value === 'string' && value.length >= PASSWORD_MIN && value.length <= PASSWORD_MAX;
