export type PlatformKey = 'naver_series' | 'kakao_page' | 'munpia' | 'ridi';
export type WorkState = 'new' | 'serial' | 'completed' | 'unknown';

export interface Work {
  id: string;
  platform: PlatformKey;
  platformLabel: string;
  title: string;
  author: string;
  genre: string;
  state: WorkState;
  badges: string[];
  tags: string[];
  metricLabel: string;
  metricValue: number;
  collectedAt: string;
  url: string;
}

export interface PlatformStatus {
  platform: PlatformKey;
  label: string;
  fetched: boolean;
  message: string;
  url: string;
  workCount: number;
}

export interface Summary {
  totalWorks: number;
  byPlatform: Record<string, number>;
  byGenre: Record<string, number>;
  byState: Record<WorkState, number>;
  topTags: Array<{ tag: string; count: number }>;
  topWorks: Work[];
  platformStatus: PlatformStatus[];
  collectedAt: string;
}
