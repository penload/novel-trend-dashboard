import { load } from 'cheerio';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const scratchDir = path.join(root, 'scratch');
const publicDataDir = path.join(root, 'public', 'data');
const collectedAt = new Date().toISOString();

const genreRules = [
  { genre: '무협', keywords: ['천마', '무림', '검', '무공', '협', '빙궁'] },
  { genre: '로맨스', keywords: ['결혼', '계약', '공작', '황제', '악녀', '남주', '약혼', '육아', '영애'] },
  { genre: '판타지', keywords: ['회귀', '귀환', '헌터', '탑', 'S급', '마왕', '마법', '던전', '신수', '게임', '괴담', '데뷔'] }
];
const tagKeywords = ['회귀', '귀환', '빙의', '헌터', '아카데미', '계약결혼', '계약', '재벌', '복수', '육아', 'S급', '탑', '천마', '무림', '게임', '악녀', '공작', '황제', '데뷔', '아이돌', '괴담'];

function inferGenre(title) {
  for (const rule of genreRules) {
    if (rule.keywords.some((keyword) => title.includes(keyword))) return rule.genre;
  }
  return '기타';
}

function inferTags(title) {
  return tagKeywords.filter((keyword) => title.includes(keyword));
}

function normalizeState(text) {
  if (text.includes('신규') || text.includes('신작')) return 'new';
  if (text.includes('완결')) return 'completed';
  if (text.includes('업데이트') || text.includes('새로운 에피소드') || text.includes('새글')) return 'serial';
  return 'unknown';
}

async function getHtml(url, fallbackFile) {
  try {
    const html = execFileSync('curl', [
      '-L',
      '--max-time',
      '20',
      '-A',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36',
      '-H',
      'Accept-Language: ko-KR,ko;q=0.9,en;q=0.8',
      url
    ], { encoding: 'utf-8', maxBuffer: 20 * 1024 * 1024 });
    return { html, live: true, message: '실시간 공개 페이지에서 수집했습니다.' };
  } catch (error) {
    const html = await fs.readFile(path.join(scratchDir, fallbackFile), 'utf-8');
    return { html, live: false, message: `실시간 수집이 제한되어 저장된 공개 HTML 스냅샷으로 대체했습니다. (${String(error.message)})` };
  }
}

function summarize(works, platformStatus) {
  const byPlatform = {};
  const byGenre = {};
  const byState = { new: 0, serial: 0, completed: 0, unknown: 0 };
  const tags = new Map();

  for (const work of works) {
    byPlatform[work.platform] = (byPlatform[work.platform] || 0) + 1;
    byGenre[work.genre] = (byGenre[work.genre] || 0) + 1;
    byState[work.state] += 1;
    for (const tag of work.tags) tags.set(tag, (tags.get(tag) || 0) + 1);
  }

  return {
    totalWorks: works.length,
    byPlatform,
    byGenre,
    byState,
    topTags: [...tags.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')).slice(0, 10).map(([tag, count]) => ({ tag, count })),
    topWorks: [...works].sort((a, b) => b.metricValue - a.metricValue).slice(0, 8),
    platformStatus,
    collectedAt
  };
}

async function collectNaver() {
  const url = 'https://series.naver.com/novel/home.series';
  const { html, live, message } = await getHtml(url, 'naver.html');
  const $ = load(html);
  const works = [];

  $('li').each((index, element) => {
    if (works.length >= 18) return;
    const anchor = $(element).find('a[href*="/novel/detail.series?"]').first();
    const title = $(element).find('strong').first().text().replace(/신규|새로운 에피소드/g, '').trim();
    const author = $(element).find('.author').first().text().trim();
    const scoreText = $(element).find('.score em').first().text().trim();
    if (!anchor.length || !title || !author) return;

    const badgeText = $(element).find('strong em').map((_, em) => $(em).text().trim()).get().filter(Boolean);
    works.push({
      id: `naver-${index}-${title}`,
      platform: 'naver_series',
      platformLabel: '네이버 시리즈',
      title,
      author,
      genre: inferGenre(title),
      state: normalizeState(badgeText.join(' ')),
      badges: badgeText,
      tags: inferTags(title),
      metricLabel: '평점',
      metricValue: Number(scoreText || 0),
      collectedAt,
      url: `https://series.naver.com${anchor.attr('href')}`
    });
  });

  return {
    works,
    status: { platform: 'naver_series', label: '네이버 시리즈', fetched: live, message, url, workCount: works.length }
  };
}

async function collectMunpia() {
  const url = 'https://novel.munpia.com/';
  const { html, live, message } = await getHtml(url, 'munpia.html');
  const $ = load(html);
  const works = [];

  $('#SECTION-LIST li').each((index, element) => {
    if (works.length >= 18) return;
    const titleNode = $(element).find('a.title').first();
    const author = $(element).find('a.author').first().text().trim();
    const title = titleNode.text().trim();
    if (!title || !author) return;
    const badges = $(element).find('.iconset .npic').map((_, item) => $(item).text().trim()).get().filter(Boolean);
    works.push({
      id: `munpia-${index}-${title}`,
      platform: 'munpia',
      platformLabel: '문피아',
      title,
      author,
      genre: inferGenre(title),
      state: normalizeState(badges.join(' ')),
      badges,
      tags: inferTags(title),
      metricLabel: '노출지표',
      metricValue: 18 - index,
      collectedAt,
      url: titleNode.attr('href')
    });
  });

  return {
    works,
    status: { platform: 'munpia', label: '문피아', fetched: live, message, url, workCount: works.length }
  };
}

async function collectKakao() {
  const url = 'https://page.kakao.com/';
  const { html, live, message } = await getHtml(url, 'kakao-home.html');
  const text = html.replace(/\n/g, ' ');
  const works = [];
  let cursor = 0;

  while (works.length < 18) {
    const start = text.indexOf('작품, ', cursor);
    if (start === -1) break;
    const end = text.indexOf('웹소설, 버튼', start);
    if (end === -1) break;

    const chunk = text.slice(start + '작품, '.length, end);
    cursor = end + '웹소설, 버튼'.length;

    const parts = chunk.split(',').map((item) => item.trim()).filter(Boolean);
    const title = parts[0] || '';
    const viewsPart = parts.find((part) => part.startsWith('조회수')) || '조회수 0';
    const badges = parts.slice(1).filter((part) => !part.startsWith('조회수') && !part.includes('연령 제한'));
    const views = parseKoreanNumber(viewsPart.replace('조회수', '').trim());

    if (!title || works.some((work) => work.title === title)) continue;

    works.push({
      id: `kakao-${works.length}-${title}`,
      platform: 'kakao_page',
      platformLabel: '카카오페이지',
      title,
      author: '공개 홈 미표기',
      genre: inferGenre(title),
      state: normalizeState(badges.join(' ')),
      badges,
      tags: inferTags(title),
      metricLabel: '조회수',
      metricValue: views,
      collectedAt,
      url
    });
  }

  return {
    works,
    status: { platform: 'kakao_page', label: '카카오페이지', fetched: live, message, url, workCount: works.length }
  };
}

function parseKoreanNumber(raw) {
  const text = raw.trim();
  if (!text) return 0;
  if (text.includes('억')) {
    const [eok, man = '0'] = text.split('억');
    return Number(eok.replace(/,/g, '')) * 100000000 + Number(man.replace(/[^0-9.]/g, '') || 0) * 10000;
  }
  if (text.includes('만')) return Number(text.replace(/[^0-9.]/g, '')) * 10000;
  return Number(text.replace(/,/g, ''));
}

async function collectRidi() {
  const url = 'https://ridibooks.com/webnovel/recommendation';
  try {
    const html = execFileSync('curl', ['-I', '-L', '--max-time', '20', url], { encoding: 'utf-8' });
    if (/403 Forbidden|Cf-Mitigated/i.test(html)) throw new Error('Cloudflare challenge');
    return { works: [], status: { platform: 'ridi', label: '리디', fetched: true, message: '페이지 접근은 되었지만 MVP 파서는 아직 미구현 상태입니다.', url, workCount: 0 } };
  } catch (error) {
    return {
      works: [],
      status: {
        platform: 'ridi',
        label: '리디',
        fetched: false,
        message: `Cloudflare 보안 챌린지로 자동 수집이 제한되었습니다. (${String(error.message)})`,
        url,
        workCount: 0
      }
    };
  }
}

async function main() {
  await fs.mkdir(publicDataDir, { recursive: true });
  const results = await Promise.all([collectNaver(), collectKakao(), collectMunpia(), collectRidi()]);
  const works = results.flatMap((result) => result.works);
  const platformStatus = results.map((result) => result.status);
  const summary = summarize(works, platformStatus);

  await fs.writeFile(path.join(publicDataDir, 'latest.json'), JSON.stringify(works, null, 2));
  await fs.writeFile(path.join(publicDataDir, 'summary.json'), JSON.stringify(summary, null, 2));

  console.log(`Collected ${works.length} works`);
  console.log(JSON.stringify(platformStatus, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
