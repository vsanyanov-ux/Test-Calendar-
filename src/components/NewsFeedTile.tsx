import { ExternalLink, Newspaper, RefreshCw, ThumbsDown, ThumbsUp } from 'lucide-react';
import { getInterestLabel } from '../lib/profile';
import type { SourceStatus } from '../lib/newsClient';
import type { RankedArticle } from '../types/portal';

interface NewsFeedTileProps {
  articles: RankedArticle[];
  loading: boolean;
  error: string | null;
  isDemoMode: boolean;
  sourcesStatus: SourceStatus[];
  fetchedAt: string | null;
  onRefresh: () => void;
  onSimulateError: () => void;
  onLoadDemoFallback: () => void;
  onFeedback: (article: RankedArticle, vote: 'like' | 'dislike') => void;
}

export function NewsFeedTile({
  articles,
  loading,
  error,
  isDemoMode,
  sourcesStatus,
  fetchedAt,
  onRefresh,
  onSimulateError,
  onLoadDemoFallback,
  onFeedback,
}: NewsFeedTileProps) {
  const okCount = sourcesStatus.filter((s) => s.ok).length;

  return (
    <section className="tile tile-accent-news" aria-labelledby="news-tile-title">
      <div className="tile-header">
        <h2 id="news-tile-title" className="tile-title">
          <Newspaper size={18} aria-hidden="true" />
          Персональная лента новостей
        </h2>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            type="button"
            className="btn"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Обновить
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onSimulateError}
            disabled={loading}
            title="Проверить отображение ошибки, если источники недоступны"
          >
            Тест сбоя
          </button>
        </div>
      </div>

      <div className="news-toolbar">
        <span className="news-status-line tabular-nums">
          {isDemoMode
            ? 'Показаны демо-примеры (не реальные новости).'
            : sourcesStatus.length > 0
              ? `Активные источники: ${okCount} из ${sourcesStatus.length}`
              : 'Загрузка реальных RSS-лент'}
          {fetchedAt && !isDemoMode
            ? ` · обновлено в ${new Date(fetchedAt).toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit',
              })}`
            : ''}
        </span>
      </div>

      {loading && (
        <div aria-busy="true" aria-label="Загрузка новостей">
          <div className="skeleton-line" style={{ width: '40%' }} />
          <div className="skeleton-line" style={{ width: '90%' }} />
          <div className="skeleton-line" style={{ width: '75%', marginBottom: '1.25rem' }} />
          <div className="skeleton-line" style={{ width: '35%' }} />
          <div className="skeleton-line" style={{ width: '85%' }} />
        </div>
      )}

      {!loading && error && (
        <div className="state-box state-error" role="alert">
          <p style={{ margin: '0 0 0.75rem', fontWeight: 600 }}>
            Не удалось загрузить новости: {error}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={onRefresh}>
              Повторить запрос
            </button>
            <button type="button" className="btn" onClick={onLoadDemoFallback}>
              Показать демо-пример (офлайн)
            </button>
          </div>
        </div>
      )}

      {!loading && !error && articles.length === 0 && (
        <div className="state-box">
          Подходящих новостей пока нет. Попробуйте обновить ленту или выбрать дополнительные интересы в профиле.
        </div>
      )}

      {!loading && !error && articles.length > 0 && (
        <div className="news-list">
          {articles.map((article) => {
            const publishedLabel = new Date(article.publishedAt).toLocaleDateString('ru-RU', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article key={article.id} className="news-card">
                <div className="news-source-line">
                  <span>
                    <strong>{article.source}</strong> · {getInterestLabel(article.category)}
                  </span>
                  <span className="tabular-nums">{publishedLabel}</span>
                </div>

                <h3 className="news-title">
                  <a href={article.url} target="_blank" rel="noopener noreferrer">
                    {article.title}{' '}
                    <ExternalLink
                      size={14}
                      style={{ display: 'inline', verticalAlign: 'middle', opacity: 0.65 }}
                      aria-hidden="true"
                    />
                  </a>
                </h3>

                {article.summary && <p className="news-summary">{article.summary}</p>}

                <p className="news-reason tabular-nums">
                  <strong>Почему показано (балл {article.score}):</strong>{' '}
                  {article.reasons.join(' · ')}
                </p>

                <div className="news-actions">
                  <button
                    type="button"
                    className={`btn vote-btn ${article.userVote === 'like' ? 'is-liked' : ''}`}
                    onClick={() => onFeedback(article, 'like')}
                    aria-pressed={article.userVote === 'like'}
                  >
                    <ThumbsUp size={14} />
                    Интересно
                  </button>
                  <button
                    type="button"
                    className={`btn vote-btn ${article.userVote === 'dislike' ? 'is-disliked' : ''}`}
                    onClick={() => onFeedback(article, 'dislike')}
                    aria-pressed={article.userVote === 'dislike'}
                  >
                    <ThumbsDown size={14} />
                    Не интересно
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
