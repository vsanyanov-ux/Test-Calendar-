import type { NewsArticle } from '../types/portal';

export interface SourceStatus {
  id: string;
  name: string;
  ok: boolean;
  count: number;
  error?: string;
}

export interface NewsApiResponse {
  articles: NewsArticle[];
  sourcesStatus: SourceStatus[];
  fetchedAt: string;
  cached?: boolean;
  error?: string;
}

export async function fetchLiveNews(options?: {
  force?: boolean;
  simulateError?: boolean;
}): Promise<NewsApiResponse> {
  const params = new URLSearchParams();
  if (options?.force) params.set('force', '1');
  if (options?.simulateError) params.set('simulateError', '1');

  const query = params.toString();
  const response = await fetch(`/api/news${query ? `?${query}` : ''}`);
  const data = (await response.json()) as NewsApiResponse;

  if (!response.ok || data.articles.length === 0) {
    throw new Error(data.error || 'Источники новостей временно недоступны.');
  }

  return data;
}

/**
 * Clearly labeled offline sample dataset used ONLY when real sources are unavailable
 * and the user explicitly chooses to view a demo snapshot.
 */
export const OFFLINE_DEMO_ARTICLES: NewsArticle[] = [
  {
    id: 'demo-tech-1',
    title: '[Демо-пример] Локальные модели и веб-приложения: как работают гибридные архитектуры',
    summary: 'Пример записи для автономного режима, когда внешние RSS-ленты недоступны.',
    url: 'https://habr.com',
    source: 'Демо-архив (Habr)',
    sourceId: 'demo',
    category: 'tech',
    publishedAt: new Date().toISOString(),
    isFallback: true,
  },
  {
    id: 'demo-science-1',
    title: '[Демо-пример] Новые наблюдения экзопланет с помощью инфракрасной спектроскопии',
    summary: 'Пример записи для автономного режима, когда внешние RSS-ленты недоступны.',
    url: 'https://nplus1.ru',
    source: 'Демо-архив (N+1)',
    sourceId: 'demo',
    category: 'science',
    publishedAt: new Date().toISOString(),
    isFallback: true,
  },
  {
    id: 'demo-business-1',
    title: '[Демо-пример] Подписные модели и персонализация в медиа-сервисах',
    summary: 'Пример записи для автономного режима, когда внешние RSS-ленты недоступны.',
    url: 'https://vc.ru',
    source: 'Демо-архив (VC.ru)',
    sourceId: 'demo',
    category: 'business',
    publishedAt: new Date().toISOString(),
    isFallback: true,
  },
  {
    id: 'demo-world-1',
    title: '[Демо-пример] Обзор ключевых международных событий недели',
    summary: 'Пример записи для автономного режима, когда внешние RSS-ленты недоступны.',
    url: 'https://lenta.ru',
    source: 'Демо-архив (Lenta.ru)',
    sourceId: 'demo',
    category: 'world',
    publishedAt: new Date().toISOString(),
    isFallback: true,
  },
  {
    id: 'demo-culture-1',
    title: '[Демо-пример] Интерактивный дизайн и типографика современных порталов',
    summary: 'Пример записи для автономного режима, когда внешние RSS-ленты недоступны.',
    url: 'https://www.theverge.com',
    source: 'Демо-архив (The Verge)',
    sourceId: 'demo',
    category: 'culture',
    publishedAt: new Date().toISOString(),
    isFallback: true,
  },
];
