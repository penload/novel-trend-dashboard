import { describe, expect, it } from 'vitest';
import { inferGenre, inferTags, summarizeWorks } from './analysis';
import type { Work } from './types';

describe('analysis helpers', () => {
  it('infers genre from title keywords', () => {
    expect(inferGenre('회귀한 천재 헌터의 탑 공략법')).toBe('판타지');
    expect(inferGenre('공작가의 계약 결혼')).toBe('로맨스');
    expect(inferGenre('천마 귀환 무림 정복기')).toBe('무협');
  });

  it('extracts repeating tags from title', () => {
    expect(inferTags('아카데미에서 회귀한 S급 헌터')).toEqual(['회귀', '헌터', '아카데미', 'S급']);
  });

  it('summarizes works by platform, genre, state, and top tags', () => {
    const works: Work[] = [
      {
        id: '1',
        platform: 'naver_series',
        platformLabel: '네이버 시리즈',
        title: '회귀한 헌터의 탑 공략',
        author: '작가A',
        genre: '판타지',
        state: 'new',
        badges: ['신규'],
        tags: ['회귀', '헌터', '탑'],
        metricLabel: '평점',
        metricValue: 9.8,
        collectedAt: '2026-06-11T00:00:00.000Z',
        url: 'https://example.com/1'
      },
      {
        id: '2',
        platform: 'kakao_page',
        platformLabel: '카카오페이지',
        title: '공작가의 계약 결혼',
        author: '작가B',
        genre: '로맨스',
        state: 'serial',
        badges: ['최신 회차 업데이트'],
        tags: ['계약결혼'],
        metricLabel: '조회수',
        metricValue: 1200000,
        collectedAt: '2026-06-11T00:00:00.000Z',
        url: 'https://example.com/2'
      },
      {
        id: '3',
        platform: 'naver_series',
        platformLabel: '네이버 시리즈',
        title: '천마 귀환 무림 정복기',
        author: '작가C',
        genre: '무협',
        state: 'serial',
        badges: ['새로운 에피소드'],
        tags: ['천마', '귀환'],
        metricLabel: '평점',
        metricValue: 8.7,
        collectedAt: '2026-06-11T00:00:00.000Z',
        url: 'https://example.com/3'
      }
    ];

    const summary = summarizeWorks(works, []);

    expect(summary.totalWorks).toBe(3);
    expect(summary.byPlatform.naver_series).toBe(2);
    expect(summary.byGenre['판타지']).toBe(1);
    expect(summary.byState.new).toBe(1);
    expect(summary.topTags[0]).toEqual({ tag: '계약결혼', count: 1 });
  });
});
