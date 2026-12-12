import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ADAPTATION_RULES } from '../lib/adaptation';
import { INTEREST_CATALOG, getInterestLabel } from '../lib/profile';
import type { AdaptationState } from '../types/portal';

interface AdaptationTileProps {
  adaptation: AdaptationState;
  onReset: () => void;
}

export function AdaptationTile({ adaptation, onReset }: AdaptationTileProps) {
  const hasChanges =
    adaptation.feedbackHistory.length > 0 ||
    Object.values(adaptation.topicWeights).some((w) => w !== 0);

  const sourceEntries = Object.entries(adaptation.sourceWeights).filter(
    ([, weight]) => weight !== 0
  );

  return (
    <section className="tile" aria-labelledby="adaptation-tile-title">
      <div className="tile-header">
        <h2 id="adaptation-tile-title" className="tile-title">
          <SlidersHorizontal size={18} aria-hidden="true" />
          Адаптация ленты
        </h2>
        <button
          type="button"
          className="btn"
          onClick={onReset}
          disabled={!hasChanges}
          title="Сбросить накопленные веса тем и источников к 0"
        >
          <RotateCcw size={14} />
          Сбросить
        </button>
      </div>

      <p className="tile-subtitle">
        Начальные веса всех тем и источников равны <strong>0.0</strong>. Оценка «Интересно» добавляет +{ADAPTATION_RULES.likeTopicDelta} к теме и +{ADAPTATION_RULES.likeSourceDelta} к источнику; «Не интересно» вычитает столько же.
      </p>

      <div className="weights-grid">
        {INTEREST_CATALOG.map((item) => {
          const weight = adaptation.topicWeights[item.id] ?? 0;
          const sign = weight > 0 ? '+' : '';
          return (
            <div key={item.id} className="weight-row tabular-nums">
              <span>{item.label}</span>
              <strong>
                {sign}
                {weight.toFixed(1)}
              </strong>
            </div>
          );
        })}
      </div>

      {sourceEntries.length > 0 && (
        <div style={{ marginBottom: '0.85rem' }}>
          <span className="field-label">Веса источников</span>
          <div className="weights-grid" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
            {sourceEntries.map(([source, weight]) => {
              const sign = weight > 0 ? '+' : '';
              return (
                <div key={source} className="weight-row tabular-nums">
                  <span>{source}</span>
                  <strong>
                    {sign}
                    {weight.toFixed(1)}
                  </strong>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <span className="field-label">
          Сигналы, изменившие порядок ({adaptation.feedbackHistory.length})
        </span>
        {adaptation.feedbackHistory.length === 0 ? (
          <p className="tile-subtitle" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
            Пока нет оценок. Нажмите «Интересно» или «Не интересно» под любой новостью.
          </p>
        ) : (
          <ul className="feedback-log">
            {adaptation.feedbackHistory.slice(0, 6).map((entry) => (
              <li key={`${entry.articleId}-${entry.timestamp}`}>
                <strong>{entry.vote === 'like' ? '+' : '−'}</strong>{' '}
                {entry.title.slice(0, 55)}
                {entry.title.length > 55 ? '…' : ''} ({getInterestLabel(entry.category)})
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
