import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import {
  getDayCompletionStats,
  getHabitStreak,
  getMonthCalendarCells,
  getRecentHistory,
  isHabitCompletedOnDate,
  parseISODate,
  toISODate,
} from '../lib/habits';
import type { Habit, HabitLogs } from '../types/portal';

interface CalendarHabitsTileProps {
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  habits: Habit[];
  logs: HabitLogs;
  onAddHabit: (title: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onToggleHabit: (habitId: string, date: string) => void;
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function CalendarHabitsTile({
  selectedDate,
  onSelectDate,
  habits,
  logs,
  onAddHabit,
  onDeleteHabit,
  onToggleHabit,
}: CalendarHabitsTileProps) {
  const initialDate = parseISODate(selectedDate);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [newHabitTitle, setNewHabitTitle] = useState('');

  const todayIso = toISODate(new Date());
  const cells = getMonthCalendarCells(viewYear, viewMonth);
  const monthLabel = new Intl.DateTimeFormat('ru-RU', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(viewYear, viewMonth, 1));

  const selectedLabel = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
  }).format(parseISODate(selectedDate));

  const dayStats = getDayCompletionStats(habits, logs, selectedDate);
  const recentHistory = getRecentHistory(habits, logs, selectedDate, 7);

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function handleSubmitHabit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newHabitTitle.trim();
    if (!trimmed) return;
    onAddHabit(trimmed);
    setNewHabitTitle('');
  }

  return (
    <section className="tile tile-accent-habits" aria-labelledby="habits-tile-title">
      <div className="tile-header">
        <h2 id="habits-tile-title" className="tile-title">
          <CalendarDays size={18} aria-hidden="true" />
          Календарь и привычки
        </h2>
        <span className="habit-meta tabular-nums">
          {dayStats.completed}/{dayStats.total} ({dayStats.percent}%)
        </span>
      </div>

      <div className="calendar-nav">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => shiftMonth(-1)}
          aria-label="Предыдущий месяц"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="calendar-month-label">{monthLabel}</span>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => shiftMonth(1)}
          aria-label="Следующий месяц"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="calendar-grid" role="grid" aria-label="Календарь">
        {WEEKDAYS.map((day) => (
          <div key={day} className="calendar-weekday">
            {day}
          </div>
        ))}
        {cells.map((cell, idx) => {
          if (!cell.date) {
            return <div key={`empty-${idx}`} />;
          }
          const isSelected = cell.date === selectedDate;
          const isToday = cell.date === todayIso;
          const hasLogs = (logs[cell.date] ?? []).length > 0;

          return (
            <button
              key={cell.date}
              type="button"
              className={`calendar-day tabular-nums ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''}`}
              onClick={() => onSelectDate(cell.date!)}
              aria-pressed={isSelected}
              title={cell.date}
            >
              <span>{cell.dayNumber}</span>
              {hasLogs && <span className="calendar-dot" />}
            </button>
          );
        })}
      </div>

      <p className="tile-subtitle">
        Отметки привычек за <strong>{selectedLabel}</strong>
      </p>

      <form className="habit-form" onSubmit={handleSubmitHabit}>
        <input
          type="text"
          className="text-input"
          value={newHabitTitle}
          onChange={(e) => setNewHabitTitle(e.target.value)}
          placeholder="Новая привычка..."
          aria-label="Название новой привычки"
        />
        <button type="submit" className="btn btn-primary" aria-label="Добавить привычку">
          <Plus size={16} />
          Добавить
        </button>
      </form>

      {habits.length === 0 ? (
        <div className="state-box">
          Привычек пока нет. Добавьте первую выше, чтобы отслеживать выполнение по дням.
        </div>
      ) : (
        <ul className="habit-list">
          {habits.map((habit) => {
            const done = isHabitCompletedOnDate(logs, selectedDate, habit.id);
            const streak = getHabitStreak(logs, habit.id, selectedDate);
            return (
              <li key={habit.id} className={`habit-item ${done ? 'is-done' : ''}`}>
                <label className="habit-check-label">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => onToggleHabit(habit.id, selectedDate)}
                  />
                  <span className={done ? 'habit-done-text' : ''}>{habit.title}</span>
                </label>
                <span className="habit-meta tabular-nums" title="Серия дней подряд">
                  {streak > 0 ? `${streak} дн.` : '0 дн.'}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onDeleteHabit(habit.id)}
                  aria-label={`Удалить привычку ${habit.title}`}
                  style={{ padding: '0.25rem' }}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="history-strip">
        <span className="field-label">История за 7 дней до выбранной даты</span>
        <div className="history-bars">
          {recentHistory.map((item) => {
            const pct = item.total > 0 ? Math.round((item.completed / item.total) * 100) : 0;
            const dayNum = item.date.slice(-2);
            return (
              <div key={item.date} className="history-col tabular-nums" title={`${item.date}: ${item.completed}/${item.total}`}>
                <div className="history-bar-track">
                  <div className="history-bar-fill" style={{ height: `${pct}%` }} />
                </div>
                <span>{dayNum}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
