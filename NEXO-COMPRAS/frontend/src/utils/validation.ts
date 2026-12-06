export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  if (!email || email.length > 254 || /\s/.test(email)) return false;
  const atIndex = email.indexOf('@');
  if (atIndex <= 0 || atIndex !== email.lastIndexOf('@')) return false;

  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  if (!local || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return false;
  }
  if (!domain || domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) {
    return false;
  }

  const parts = domain.split('.');
  if (parts.length < 2) return false;
  const tld = parts[parts.length - 1];
  if (!/^[a-zA-Z]{2,}$/.test(tld)) return false;

  return parts.every((part) => /^[a-zA-Z0-9-]+$/.test(part) && !part.startsWith('-') && !part.endsWith('-'));
}

export function extractPhoneDigitsBR(value: string): string {
  const digits = value.replace(/\D/g, '');
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
    return digits.slice(2, 13);
  }
  return digits.slice(0, 11);
}

export function formatPhoneBR(value: string): string {
  const digits = extractPhoneDigitsBR(value);
  if (!digits) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export function isValidPhoneBR(value: string): boolean {
  const digits = extractPhoneDigitsBR(value);
  if (digits.length !== 10 && digits.length !== 11) return false;

  const ddd = Number(digits.slice(0, 2));
  if (!Number.isInteger(ddd) || ddd < 11 || ddd > 99 || ddd % 10 === 0) return false;

  if (/^(\d)\1+$/.test(digits)) return false;
  const subscriber = digits.slice(2);
  if (/^0+$/.test(subscriber)) return false;

  if (digits.length === 11) {
    return digits[2] === '9';
  }
  return ['2', '3', '4', '5'].includes(digits[2]);
}

export function normalizePhoneStorageBR(value: string): string {
  if (!isValidPhoneBR(value)) return '';
  return `55${extractPhoneDigitsBR(value)}`;
}

export interface PasswordEvaluation {
  minLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  isValid: boolean;
  error: string;
}

export function evaluatePassword(pwd: string): PasswordEvaluation {
  const minLength = pwd.length >= 8;
  const hasLetter = /[A-Za-zÀ-ÿ]/.test(pwd);
  const hasNumber = /\d/.test(pwd);
  const isValid = minLength && hasLetter && hasNumber;

  let error = '';
  if (!pwd) error = 'Informe uma senha.';
  else if (!minLength) error = 'Senha muito curta.';
  else if (!hasLetter) error = 'Informe pelo menos uma letra.';
  else if (!hasNumber) error = 'Informe pelo menos um número.';

  return { minLength, hasLetter, hasNumber, isValid, error };
}
