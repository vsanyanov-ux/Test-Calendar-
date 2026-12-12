import type { InterestCategory, InterestMeta, ZodiacInfo } from '../types/portal';

export const INTEREST_CATALOG: InterestMeta[] = [
  { id: 'tech', label: 'Технологии и IT', description: 'Разработка, AI, гаджеты и софт' },
  { id: 'science', label: 'Наука', description: 'Исследования, космос, медицина и открытия' },
  { id: 'business', label: 'Бизнес и стартапы', description: 'Рынки, продукты, экономика' },
  { id: 'world', label: 'Мир и события', description: 'Международная повестка и общество' },
  { id: 'culture', label: 'Культура и медиа', description: 'Кино, игры, дизайн и тренды' },
];

export const ZODIAC_SIGNS: ZodiacInfo[] = [
  { id: 'capricorn', nameRu: 'Козерог', symbol: '♑', element: 'Земля', dateRange: '22 дек — 19 янв' },
  { id: 'aquarius', nameRu: 'Водолей', symbol: '♒', element: 'Воздух', dateRange: '20 янв — 18 фев' },
  { id: 'pisces', nameRu: 'Рыбы', symbol: '♓', element: 'Вода', dateRange: '19 фев — 20 мар' },
  { id: 'aries', nameRu: 'Овен', symbol: '♈', element: 'Огонь', dateRange: '21 мар — 19 апр' },
  { id: 'taurus', nameRu: 'Телец', symbol: '♉', element: 'Земля', dateRange: '20 апр — 20 мая' },
  { id: 'gemini', nameRu: 'Близнецы', symbol: '♊', element: 'Воздух', dateRange: '21 мая — 20 июн' },
  { id: 'cancer', nameRu: 'Рак', symbol: '♋', element: 'Вода', dateRange: '21 июн — 22 июл' },
  { id: 'leo', nameRu: 'Лев', symbol: '♌', element: 'Огонь', dateRange: '23 июл — 22 авг' },
  { id: 'virgo', nameRu: 'Дева', symbol: '♍', element: 'Земля', dateRange: '23 авг — 22 сен' },
  { id: 'libra', nameRu: 'Весы', symbol: '♎', element: 'Воздух', dateRange: '23 сен — 22 окт' },
  { id: 'scorpio', nameRu: 'Скорпион', symbol: '♏', element: 'Вода', dateRange: '23 окт — 21 ноя' },
  { id: 'sagittarius', nameRu: 'Стрелец', symbol: '♐', element: 'Огонь', dateRange: '22 ноя — 21 дек' },
];

export interface BirthDateValidation {
  valid: boolean;
  error?: string;
}

/**
 * Validates a YYYY-MM-DD birth date string.
 * Rejects malformed strings, impossible calendar dates (e.g. Feb 30),
 * future dates, and unrealistic ages (> 120 years).
 */
export function validateBirthDate(birthDate: string, referenceDate: Date = new Date()): BirthDateValidation {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    return { valid: false, error: 'Укажите дату рождения в формате ГГГГ-ММ-ДД.' };
  }

  const [yearStr, monthStr, dayStr] = birthDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return { valid: false, error: 'Такой календарной даты не существует.' };
  }

  const refUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  if (parsed.getTime() > refUtc) {
    return { valid: false, error: 'Дата рождения не может быть в будущем.' };
  }

  const age = calculateAge(birthDate, referenceDate);
  if (age === null || age > 120) {
    return { valid: false, error: 'Проверьте год рождения: возраст должен быть от 0 до 120 лет.' };
  }

  return { valid: true };
}

/**
 * Calculates full years of age for a valid birthDate relative to referenceDate.
 */
export function calculateAge(birthDate: string, referenceDate: Date = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [y, m, d] = birthDate.split('-').map(Number);
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    return null;
  }

  let age = referenceDate.getFullYear() - y;
  const monthDiff = referenceDate.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < d)) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

/**
 * Determines the Western zodiac sign from a YYYY-MM-DD birth date.
 */
export function getZodiacSign(birthDate: string): ZodiacInfo | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [, monthStr, dayStr] = birthDate.split('-');
  const month = Number(monthStr);
  const day = Number(dayStr);

  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return ZODIAC_SIGNS[0];
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return ZODIAC_SIGNS[1];
  if ((month === 2 && day >= 19) || (month === 3 && day <= 20)) return ZODIAC_SIGNS[2];
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return ZODIAC_SIGNS[3];
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return ZODIAC_SIGNS[4];
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return ZODIAC_SIGNS[5];
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return ZODIAC_SIGNS[6];
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return ZODIAC_SIGNS[7];
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return ZODIAC_SIGNS[8];
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return ZODIAC_SIGNS[9];
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return ZODIAC_SIGNS[10];
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return ZODIAC_SIGNS[11];
  return null;
}

export function getInterestLabel(id: InterestCategory): string {
  return INTEREST_CATALOG.find((item) => item.id === id)?.label ?? id;
}
