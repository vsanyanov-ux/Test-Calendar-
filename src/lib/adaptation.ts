import type {
  AdaptationState,
  FeedbackEntry,
  InterestCategory,
  NewsArticle,
  RankedArticle,
  UserProfile,
  ZodiacInfo,
} from '../types/portal';
import { getInterestLabel } from './profile';

export const INITIAL_TOPIC_WEIGHTS: Record<InterestCategory, number> = {
  tech: 0,
  science: 0,
  business: 0,
  world: 0,
  culture: 0,
};

export const ADAPTATION_RULES = {
  interestMatchBonus: 3.0,
  zodiacAffinityBonus: 0.4,
  likeTopicDelta: 1.5,
  dislikeTopicDelta: -1.5,
  likeSourceDelta: 1.0,
  dislikeSourceDelta: -1.0,
  minWeight: -6.0,
  maxWeight: 6.0,
} as const;

export function createInitialAdaptationState(): AdaptationState {
  return {
    topicWeights: { ...INITIAL_TOPIC_WEIGHTS },
    sourceWeights: {},
    feedbackHistory: [],
    lastUpdated: null,
  };
}

function clampWeight(value: number): number {
  return Math.max(ADAPTATION_RULES.minWeight, Math.min(ADAPTATION_RULES.maxWeight, value));
}

function getZodiacPreferredCategories(zodiac: ZodiacInfo | null): InterestCategory[] {
  if (!zodiac) return [];
  switch (zodiac.element) {
    case 'Огонь':
      return ['business', 'tech'];
    case 'Воздух':
      return ['tech', 'science'];
    case 'Земля':
      return ['business', 'world'];
    case 'Вода':
      return ['culture', 'science'];
    default:
      return [];
  }
}

/**
 * Ranks news articles based on user profile interests, zodiac context,
 * and accumulated adaptation weights, returning explicit explanation reasons.
 */
export function rankNewsArticles(
  articles: NewsArticle[],
  profile: UserProfile,
  zodiac: ZodiacInfo | null,
  adaptation: AdaptationState
): RankedArticle[] {
  const feedbackMap = new Map<string, 'like' | 'dislike'>();
  for (const entry of adaptation.feedbackHistory) {
    feedbackMap.set(entry.articleId, entry.vote);
  }

  const zodiacCategories = getZodiacPreferredCategories(zodiac);

  const ranked = articles.map((article, index) => {
    let score = 0;
    const reasons: string[] = [];

    if (profile.interests.includes(article.category)) {
      score += ADAPTATION_RULES.interestMatchBonus;
      reasons.push(
        `Совпадает с интересом «${getInterestLabel(article.category)}» (+${ADAPTATION_RULES.interestMatchBonus.toFixed(1)})`
      );
    }

    if (zodiac && zodiacCategories.includes(article.category)) {
      score += ADAPTATION_RULES.zodiacAffinityBonus;
      reasons.push(
        `Контекст знака ${zodiac.nameRu} (${zodiac.element}): +${ADAPTATION_RULES.zodiacAffinityBonus.toFixed(1)}`
      );
    }

    const topicWeight = adaptation.topicWeights[article.category] ?? 0;
    if (topicWeight !== 0) {
      score += topicWeight;
      const sign = topicWeight > 0 ? '+' : '';
      reasons.push(
        `Адаптация по теме «${getInterestLabel(article.category)}»: ${sign}${topicWeight.toFixed(1)}`
      );
    }

    const sourceWeight = adaptation.sourceWeights[article.source] ?? 0;
    if (sourceWeight !== 0) {
      score += sourceWeight;
      const sign = sourceWeight > 0 ? '+' : '';
      reasons.push(`Оценка источника ${article.source}: ${sign}${sourceWeight.toFixed(1)}`);
    }

    const userVote = feedbackMap.get(article.id);
    if (userVote === 'like') {
      score += 0.5;
      reasons.push('Отмечено вами как «Интересно» (+0.5)');
    } else if (userVote === 'dislike') {
      score -= 3.0;
      reasons.push('Скрыто ниже из-за отметки «Не интересно» (-3.0)');
    }

    // Small recency tie-breaker (newer items slightly favored)
    const recencyBonus = Math.max(0, 0.3 - index * 0.01);
    score += recencyBonus;

    if (reasons.length === 0) {
      reasons.push('Общая лента дня (пока без совпадений с вашими интересами и оценками)');
    }

    return {
      ...article,
      score: Number(score.toFixed(2)),
      reasons,
      userVote,
    };
  });

  return ranked.sort((a, b) => b.score - a.score);
}

/**
 * Applies or toggles a user's like/dislike vote on an article, updating topic and source weights.
 */
export function applyArticleFeedback(
  state: AdaptationState,
  article: NewsArticle,
  vote: 'like' | 'dislike',
  timestamp: string = new Date().toISOString()
): AdaptationState {
  const existing = state.feedbackHistory.find((item) => item.articleId === article.id);
  const nextTopicWeights = { ...state.topicWeights };
  const nextSourceWeights = { ...state.sourceWeights };
  let nextHistory = [...state.feedbackHistory];

  // Revert previous vote effect if the article was already rated
  if (existing) {
    const revertTopic =
      existing.vote === 'like'
        ? -ADAPTATION_RULES.likeTopicDelta
        : -ADAPTATION_RULES.dislikeTopicDelta;
    const revertSource =
      existing.vote === 'like'
        ? -ADAPTATION_RULES.likeSourceDelta
        : -ADAPTATION_RULES.dislikeSourceDelta;

    nextTopicWeights[article.category] = clampWeight(
      (nextTopicWeights[article.category] ?? 0) + revertTopic
    );
    nextSourceWeights[article.source] = clampWeight(
      (nextSourceWeights[article.source] ?? 0) + revertSource
    );
    nextHistory = nextHistory.filter((item) => item.articleId !== article.id);

    // Clicking the same vote again toggles it off
    if (existing.vote === vote) {
      return {
        topicWeights: nextTopicWeights,
        sourceWeights: nextSourceWeights,
        feedbackHistory: nextHistory,
        lastUpdated: timestamp,
      };
    }
  }

  const topicDelta =
    vote === 'like' ? ADAPTATION_RULES.likeTopicDelta : ADAPTATION_RULES.dislikeTopicDelta;
  const sourceDelta =
    vote === 'like' ? ADAPTATION_RULES.likeSourceDelta : ADAPTATION_RULES.dislikeSourceDelta;

  nextTopicWeights[article.category] = clampWeight(
    (nextTopicWeights[article.category] ?? 0) + topicDelta
  );
  nextSourceWeights[article.source] = clampWeight(
    (nextSourceWeights[article.source] ?? 0) + sourceDelta
  );

  const entry: FeedbackEntry = {
    articleId: article.id,
    title: article.title,
    category: article.category,
    source: article.source,
    vote,
    timestamp,
  };

  return {
    topicWeights: nextTopicWeights,
    sourceWeights: nextSourceWeights,
    feedbackHistory: [entry, ...nextHistory].slice(0, 50),
    lastUpdated: timestamp,
  };
}
