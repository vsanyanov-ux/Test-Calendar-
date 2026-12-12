import { describe, expect, it } from 'vitest';
import { calculateAge, getZodiacSign, validateBirthDate } from '../src/lib/profile';
import {
  getDayCompletionStats,
  getHabitStreak,
  getMonthCalendarCells,
  toggleHabitForDate,
} from '../src/lib/habits';
import { drawTarotCard, getDailyHoroscope, getDailyMindset, rollDice } from '../src/lib/entertainment';
import {
  applyArticleFeedback,
  createInitialAdaptationState,
  rankNewsArticles,
} from '../src/lib/adaptation';
import type { NewsArticle, UserProfile } from '../src/types/portal';

describe('profile logic', () => {
  it('validates valid and invalid birth dates', () => {
    const ref = new Date(2026, 11, 12); // 2026-12-12
    expect(validateBirthDate('1996-05-14', ref).valid).toBe(true);
    expect(validateBirthDate('2026-12-13', ref).valid).toBe(false);
    expect(validateBirthDate('1999-02-30', ref).valid).toBe(false);
    expect(validateBirthDate('1880-01-01', ref).valid).toBe(false);
    expect(validateBirthDate('invalid', ref).valid).toBe(false);
  });

  it('calculates age accurately before and after birthday', () => {
    const ref = new Date(2026, 11, 12); // Dec 12, 2026
    expect(calculateAge('1996-12-12', ref)).toBe(30);
    expect(calculateAge('1996-12-13', ref)).toBe(29);
    expect(calculateAge('1996-05-14', ref)).toBe(30);
  });

  it('maps birth dates to correct zodiac signs', () => {
    expect(getZodiacSign('1996-05-14')?.nameRu).toBe('Телец');
    expect(getZodiacSign('1990-01-05')?.nameRu).toBe('Козерог');
    expect(getZodiacSign('1995-08-10')?.nameRu).toBe('Лев');
  });
});

describe('habits and calendar logic', () => {
  const habits = [
    { id: 'h1', title: 'Water', createdAt: '2026-01-01' },
    { id: 'h2', title: 'Read', createdAt: '2026-01-01' },
  ];

  it('toggles habit completions per specific date without affecting other days', () => {
    let logs = toggleHabitForDate({}, '2026-12-12', 'h1');
    logs = toggleHabitForDate(logs, '2026-12-11', 'h2');

    expect(getDayCompletionStats(habits, logs, '2026-12-12')).toEqual({
      completed: 1,
      total: 2,
      percent: 50,
    });
    expect(logs['2026-12-11']).toEqual(['h2']);

    logs = toggleHabitForDate(logs, '2026-12-12', 'h1');
    expect(logs['2026-12-12']).toEqual([]);
  });

  it('calculates consecutive-day streak', () => {
    const logs = {
      '2026-12-10': ['h1'],
      '2026-12-11': ['h1'],
      '2026-12-12': ['h1'],
    };
    expect(getHabitStreak(logs, 'h1', '2026-12-12')).toBe(3);
    expect(getHabitStreak(logs, 'h2', '2026-12-12')).toBe(0);
  });

  it('builds Monday-first month calendar grid', () => {
    const cells = getMonthCalendarCells(2026, 11); // December 2026 (starts on Tuesday -> 1 empty cell)
    expect(cells[0].date).toBeNull();
    expect(cells[1]).toEqual({ date: '2026-12-01', dayNumber: 1 });
  });
});

describe('entertainment logic', () => {
  it('returns deterministic daily mindset and horoscope', () => {
    const mindsetA = getDailyMindset('2026-12-12');
    const mindsetB = getDailyMindset('2026-12-12');
    expect(mindsetA).toBe(mindsetB);

    const zodiac = getZodiacSign('1996-05-14');
    const horoscope = getDailyHoroscope('2026-12-12', zodiac);
    expect(horoscope).toContain('Телец');
  });

  it('draws tarot card and rolls dice within bounds', () => {
    const draw = drawTarotCard(() => 0.1);
    expect(draw.card.id).toBeTruthy();
    expect(draw.reversed).toBe(true);

    const roll = rollDice(() => 0.99);
    expect(roll).toBe(6);
  });
});

describe('news adaptation engine', () => {
  const profile: UserProfile = {
    name: 'Иван',
    birthDate: '1996-05-14',
    interests: ['tech'],
    updatedAt: '2026-12-12T00:00:00Z',
  };
  const zodiac = getZodiacSign(profile.birthDate);

  const articles: NewsArticle[] = [
    {
      id: 'a1',
      title: 'Science discovery',
      summary: 'Summary',
      url: 'https://example.com/1',
      source: 'N+1',
      sourceId: 'nplus1',
      category: 'science',
      publishedAt: '2026-12-12T10:00:00Z',
    },
    {
      id: 'a2',
      title: 'Tech release',
      summary: 'Summary',
      url: 'https://example.com/2',
      source: 'Habr',
      sourceId: 'habr',
      category: 'tech',
      publishedAt: '2026-12-12T09:00:00Z',
    },
  ];

  it('ranks articles matching user interests higher with explanations', () => {
    const ranked = rankNewsArticles(articles, profile, zodiac, createInitialAdaptationState());
    expect(ranked[0].id).toBe('a2');
    expect(ranked[0].reasons.some((r) => r.includes('Технологии'))).toBe(true);
  });

  it('adapts weights on like/dislike and supports toggling off', () => {
    let state = createInitialAdaptationState();
    state = applyArticleFeedback(state, articles[0], 'like');
    expect(state.topicWeights.science).toBe(1.5);
    expect(state.sourceWeights['N+1']).toBe(1.0);

    // Ranking should now boost science article
    const rankedAfterLike = rankNewsArticles(articles, profile, zodiac, state);
    expect(rankedAfterLike[0].reasons.some((r) => r.includes('Адаптация по теме'))).toBe(true);

    // Toggle same vote off
    state = applyArticleFeedback(state, articles[0], 'like');
    expect(state.topicWeights.science).toBe(0);
    expect(state.sourceWeights['N+1']).toBe(0);
    expect(state.feedbackHistory).toHaveLength(0);
  });
});
