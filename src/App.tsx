import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdaptationTile } from './components/AdaptationTile';
import { CalendarHabitsTile } from './components/CalendarHabitsTile';
import { EntertainmentTile } from './components/EntertainmentTile';
import { NewsFeedTile } from './components/NewsFeedTile';
import { ProfileTile } from './components/ProfileTile';
import { applyArticleFeedback, rankNewsArticles } from './lib/adaptation';
import { parseISODate, toISODate, toggleHabitForDate } from './lib/habits';
import {
  OFFLINE_DEMO_ARTICLES,
  fetchLiveNews,
  type SourceStatus,
} from './lib/newsClient';
import { calculateAge, getZodiacSign } from './lib/profile';
import {
  clearAdaptationStorage,
  loadAdaptation,
  loadEntertainment,
  loadHabitLogs,
  loadHabits,
  loadProfile,
  saveAdaptation,
  saveEntertainment,
  saveHabitLogs,
  saveHabits,
  saveProfile,
} from './lib/storage';
import type {
  AdaptationState,
  EntertainmentState,
  Habit,
  HabitLogs,
  NewsArticle,
  RankedArticle,
  UserProfile,
} from './types/portal';

export function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [habits, setHabits] = useState<Habit[]>(() => loadHabits());
  const [habitLogs, setHabitLogs] = useState<HabitLogs>(() => loadHabitLogs());
  const [adaptation, setAdaptation] = useState<AdaptationState>(() => loadAdaptation());
  const [entertainment, setEntertainment] = useState<EntertainmentState>(() =>
    loadEntertainment()
  );

  const [selectedDate, setSelectedDate] = useState<string>(() => toISODate(new Date()));

  const [rawArticles, setRawArticles] = useState<NewsArticle[]>([]);
  const [sourcesStatus, setSourcesStatus] = useState<SourceStatus[]>([]);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [newsLoading, setNewsLoading] = useState<boolean>(true);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  const loadNews = useCallback(async (opts?: { force?: boolean; simulateError?: boolean }) => {
    setNewsLoading(true);
    setNewsError(null);
    setIsDemoMode(false);
    try {
      const data = await fetchLiveNews(opts);
      setRawArticles(data.articles);
      setSourcesStatus(data.sourcesStatus);
      setFetchedAt(data.fetchedAt);
    } catch (err) {
      setRawArticles([]);
      setSourcesStatus([]);
      setNewsError(err instanceof Error ? err.message : 'Ошибка загрузки новостей');
    } finally {
      setNewsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNews();
  }, [loadNews]);

  const age = useMemo(() => calculateAge(profile.birthDate), [profile.birthDate]);
  const zodiac = useMemo(() => getZodiacSign(profile.birthDate), [profile.birthDate]);

  const rankedArticles = useMemo(
    () => rankNewsArticles(rawArticles, profile, zodiac, adaptation),
    [rawArticles, profile, zodiac, adaptation]
  );

  function handleChangeProfile(next: UserProfile) {
    setProfile(next);
    saveProfile(next);
  }

  function handleAddHabit(title: string) {
    const next: Habit[] = [
      ...habits,
      {
        id: `habit-${Date.now()}`,
        title,
        createdAt: new Date().toISOString(),
      },
    ];
    setHabits(next);
    saveHabits(next);
  }

  function handleDeleteHabit(habitId: string) {
    const next = habits.filter((h) => h.id !== habitId);
    setHabits(next);
    saveHabits(next);
  }

  function handleToggleHabit(habitId: string, date: string) {
    const nextLogs = toggleHabitForDate(habitLogs, date, habitId);
    setHabitLogs(nextLogs);
    saveHabitLogs(nextLogs);
  }

  function handleFeedback(article: RankedArticle, vote: 'like' | 'dislike') {
    const next = applyArticleFeedback(adaptation, article, vote);
    setAdaptation(next);
    saveAdaptation(next);
  }

  function handleResetAdaptation() {
    const cleared = clearAdaptationStorage();
    setAdaptation(cleared);
  }

  function handleChangeEntertainment(next: EntertainmentState) {
    setEntertainment(next);
    saveEntertainment(next);
  }

  function handleLoadDemoFallback() {
    setNewsError(null);
    setIsDemoMode(true);
    setRawArticles(OFFLINE_DEMO_ARTICLES);
  }

  const formattedSelectedDate = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseISODate(selectedDate));

  return (
    <div className="portal-shell">
      <header className="masthead">
        <div className="masthead-inner">
          <div className="brand-group">
            <h1 className="brand-title">Пульс дня</h1>
            <span className="brand-date tabular-nums">
              Выбрана дата: {formattedSelectedDate}
            </span>
          </div>

          <div className="masthead-meta">
            <div className="profile-summary-bar tabular-nums">
              {profile.name.trim() || 'Гость'}
              {age !== null ? ` · ${age} лет` : ''}
              {zodiac ? ` · ${zodiac.symbol} ${zodiac.nameRu}` : ''}
            </div>
          </div>
        </div>
      </header>

      <main className="portal-main">
        <div className="portal-column">
          <CalendarHabitsTile
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            habits={habits}
            logs={habitLogs}
            onAddHabit={handleAddHabit}
            onDeleteHabit={handleDeleteHabit}
            onToggleHabit={handleToggleHabit}
          />
          <ProfileTile profile={profile} onChangeProfile={handleChangeProfile} />
        </div>

        <div className="portal-column">
          <NewsFeedTile
            articles={rankedArticles}
            loading={newsLoading}
            error={newsError}
            isDemoMode={isDemoMode}
            sourcesStatus={sourcesStatus}
            fetchedAt={fetchedAt}
            onRefresh={() => loadNews({ force: true })}
            onSimulateError={() => loadNews({ simulateError: true })}
            onLoadDemoFallback={handleLoadDemoFallback}
            onFeedback={handleFeedback}
          />
        </div>

        <div className="portal-column portal-column-right">
          <EntertainmentTile
            selectedDate={selectedDate}
            zodiac={zodiac}
            state={entertainment}
            onChangeState={handleChangeEntertainment}
          />
          <AdaptationTile
            adaptation={adaptation}
            onReset={handleResetAdaptation}
          />
        </div>
      </main>
    </div>
  );
}

export default App;
