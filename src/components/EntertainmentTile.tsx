import { Dices, Sparkles } from 'lucide-react';
import {
  TAROT_DECK,
  drawTarotCard,
  getDailyHoroscope,
  getDailyMindset,
  rollDice,
} from '../lib/entertainment';
import { parseISODate } from '../lib/habits';
import type { EntertainmentState, ZodiacInfo } from '../types/portal';

interface EntertainmentTileProps {
  selectedDate: string;
  zodiac: ZodiacInfo | null;
  state: EntertainmentState;
  onChangeState: (next: EntertainmentState) => void;
}

export function EntertainmentTile({
  selectedDate,
  zodiac,
  state,
  onChangeState,
}: EntertainmentTileProps) {
  const dateLabel = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
  }).format(parseISODate(selectedDate));

  const mindset = getDailyMindset(selectedDate);
  const horoscope = getDailyHoroscope(selectedDate, zodiac);

  const tarotRecord = state.tarotByDate[selectedDate];
  const tarotCard = tarotRecord
    ? TAROT_DECK.find((c) => c.id === tarotRecord.cardId) ?? null
    : null;

  const diceRecord = state.diceByDate[selectedDate];

  function handleDrawTarot() {
    const { card, reversed } = drawTarotCard();
    onChangeState({
      ...state,
      tarotByDate: {
        ...state.tarotByDate,
        [selectedDate]: {
          cardId: card.id,
          reversed,
          drawnAt: new Date().toISOString(),
        },
      },
    });
  }

  function handleResetTarot() {
    const nextTarot = { ...state.tarotByDate };
    delete nextTarot[selectedDate];
    onChangeState({
      ...state,
      tarotByDate: nextTarot,
    });
  }

  function handleRollDice() {
    const value = rollDice();
    const prevCount = diceRecord?.rollCount ?? 0;
    onChangeState({
      ...state,
      diceByDate: {
        ...state.diceByDate,
        [selectedDate]: {
          value,
          rolledAt: new Date().toISOString(),
          rollCount: prevCount + 1,
        },
      },
    });
  }

  return (
    <section className="tile tile-accent-fun" aria-labelledby="fun-tile-title">
      <div className="tile-header">
        <h2 id="fun-tile-title" className="tile-title">
          <Sparkles size={18} aria-hidden="true" />
          Настрой и развлечения
        </h2>
      </div>

      <div className="entertainment-disclaimer">
        Развлекательный блок: установка дня, гороскоп, карта Таро и кубик созданы для отдыха и не являются научным прогнозом.
      </div>

      <div className="fun-section">
        <h3 className="fun-heading">Установка на {dateLabel}</h3>
        <p style={{ margin: 0, fontSize: 'var(--text-body)' }}>{mindset}</p>
      </div>

      <div className="fun-section">
        <h3 className="fun-heading">Гороскоп на {dateLabel}</h3>
        <p style={{ margin: 0, fontSize: 'var(--text-body)', color: 'var(--text-secondary)' }}>
          {horoscope}
        </p>
      </div>

      <div className="fun-section">
        <h3 className="fun-heading">Карта Таро на день</h3>
        <p className="tile-subtitle" style={{ marginBottom: '0.55rem' }}>
          Правило: одна карта закрепляется за выбранным днём. При желании расклад дня можно сбросить и вытянуть заново.
        </p>

        {!tarotCard ? (
          <button type="button" className="btn btn-fun" onClick={handleDrawTarot}>
            Вытянуть карту дня
          </button>
        ) : (
          <div className="tarot-result">
            <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
              {tarotCard.name} {tarotRecord.reversed ? '(перевёрнутая)' : '(прямая)'}
            </div>
            <p style={{ margin: '0 0 0.35rem', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              {tarotRecord.reversed ? tarotCard.reversedMeaning : tarotCard.uprightMeaning}
            </p>
            <p style={{ margin: '0 0 0.6rem', fontSize: 'var(--text-sm)' }}>
              <strong>Совет:</strong> {tarotCard.advice}
            </p>
            <button type="button" className="btn" onClick={handleResetTarot}>
              Сбросить карту дня
            </button>
          </div>
        )}
      </div>

      <div className="fun-section" style={{ paddingBottom: 0 }}>
        <h3 className="fun-heading">Виртуальный кубик</h3>
        <p className="tile-subtitle" style={{ marginBottom: '0.55rem' }}>
          Правило: кубик можно бросать неограниченно, счётчик сохраняет число бросков за выбранный день.
        </p>
        <div className="dice-row">
          <button type="button" className="btn btn-fun" onClick={handleRollDice}>
            <Dices size={16} />
            Бросить кубик
          </button>
          {diceRecord && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span className="dice-face tabular-nums" aria-live="polite">
                {diceRecord.value}
              </span>
              <span className="habit-meta tabular-nums">
                Бросков за день: {diceRecord.rollCount}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
