import type { PlatformStatus, Summary, Work, WorkState } from './types';

const TAG_KEYWORDS = ['회귀', '귀환', '빙의', '헌터', '아카데미', '계약결혼', '재벌', '복수', '육아', 'S급', '탑', '천마', '무림', '게임', '악녀', '공작', '황제', '데뷔', '아이돌'];

const GENRE_RULES: Array<{ genre: string; keywords: string[] }> = [
  { genre: '무협', keywords: ['천마', '무림', '검', '무공', '협', '북해빙궁'] },
  { genre: '로맨스', keywords: ['결혼', '계약', '공작', '황제', '악녀', '남주', '약혼', '육아', '영애'] },
  { genre: '판타지', keywords: ['회귀', '귀환', '헌터', '탑', 'S급', '마왕', '마법', '던전', '신수', '게임', '데뷔', '괴담'] }
];

export function inferGenre(title: string): string {
  for (const rule of GENRE_RULES) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) {
      return rule.genre;
    }
  }

  return '기타';
}

export function inferTags(title: string): string[] {
  return TAG_KEYWORDS.filter((keyword) => title.includes(keyword));
}

export function normalizeState(badges: string[]): WorkState {
  const badgeText = badges.join(' ');
  if (badgeText.includes('신규') || badgeText.includes('신작')) return 'new';
  if (badgeText.includes('완결')) return 'completed';
  if (badgeText.includes('업데이트') || badgeText.includes('새로운 에피소드') || badgeText.includes('새글')) return 'serial';
  return 'unknown';
}

export function summarizeWorks(works: Work[], platformStatus: PlatformStatus[]): Summary {
  const byPlatform: Record<string, number> = {};
  const byGenre: Record<string, number> = {};
  const byState: Record<WorkState, number> = { new: 0, serial: 0, completed: 0, unknown: 0 };
  const tagCounter = new Map<string, number>();

  for (const work of works) {
    byPlatform[work.platform] = (byPlatform[work.platform] ?? 0) + 1;
    byGenre[work.genre] = (byGenre[work.genre] ?? 0) + 1;
    byState[work.state] += 1;

    for (const tag of work.tags) {
      tagCounter.set(tag, (tagCounter.get(tag) ?? 0) + 1);
    }
  }

  const topTags = [...tagCounter.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))
    .slice(0, 10)
    .map(([tag, count]) => ({ tag, count }));

  const topWorks = [...works]
    .sort((a, b) => b.metricValue - a.metricValue)
    .slice(0, 8);

  return {
    totalWorks: works.length,
    byPlatform,
    byGenre,
    byState,
    topTags,
    topWorks,
    platformStatus,
    collectedAt: works[0]?.collectedAt ?? new Date().toISOString()
  };
}
