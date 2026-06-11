import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type { Summary, Work } from './lib/types';
import './index.css';

const COLORS = ['#7c3aed', '#06b6d4', '#f97316', '#22c55e', '#eab308', '#ef4444'];
const STATE_LABELS: Record<string, string> = {
  new: '신작',
  serial: '연재중',
  completed: '완결',
  unknown: '기타'
};

function formatMetric(label: string, value: number) {
  if (label === '조회수') {
    return new Intl.NumberFormat('ko-KR').format(Math.round(value));
  }
  return value.toFixed(1);
}

function App() {
  const [works, setWorks] = useState<Work[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [platformFilter, setPlatformFilter] = useState('all');
  const [genreFilter, setGenreFilter] = useState('all');

  useEffect(() => {
    Promise.all([
      fetch('./data/latest.json').then((res) => res.json()),
      fetch('./data/summary.json').then((res) => res.json())
    ]).then(([worksData, summaryData]) => {
      setWorks(worksData);
      setSummary(summaryData);
    });
  }, []);

  const filteredWorks = useMemo(() => {
    return works.filter((work) => {
      const matchesPlatform = platformFilter === 'all' || work.platform === platformFilter;
      const matchesGenre = genreFilter === 'all' || work.genre === genreFilter;
      return matchesPlatform && matchesGenre;
    });
  }, [genreFilter, platformFilter, works]);

  const genres = useMemo(() => Array.from(new Set(works.map((work) => work.genre))).sort((a, b) => a.localeCompare(b, 'ko')), [works]);

  if (!summary) {
    return <div className="loading">데이터를 불러오는 중입니다…</div>;
  }

  const platformLabelMap = Object.fromEntries(summary.platformStatus.map((item) => [item.platform, item.label]));
  const platformChart = Object.entries(summary.byPlatform).map(([name, count]) => ({ name: platformLabelMap[name] ?? name, count }));
  const genreChart = Object.entries(summary.byGenre).map(([name, count]) => ({ name, count }));
  const stateChart = Object.entries(summary.byState).map(([name, count]) => ({ name: STATE_LABELS[name] ?? name, count }));

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Vibe Coding Assignment</p>
          <h1>웹소설 플랫폼 흐름 대시보드</h1>
          <p className="subtitle">
            네이버 시리즈, 카카오페이지, 문피아, 리디의 공개 페이지를 기준으로 신작/연재 흐름을 자동 수집·정리한 MVP입니다.
          </p>
        </div>
        <div className="hero-meta">
          <div className="stat-card accent">
            <span>총 수집 작품</span>
            <strong>{summary.totalWorks}</strong>
          </div>
          <div className="stat-card">
            <span>최종 갱신</span>
            <strong>{new Date(summary.collectedAt).toLocaleString('ko-KR')}</strong>
          </div>
        </div>
      </header>

      <section className="grid stats-grid">
        {summary.platformStatus.map((item) => (
          <article key={item.platform} className="panel">
            <div className="panel-head">
              <h2>{item.label}</h2>
              <span className={item.fetched ? 'badge ok' : 'badge warn'}>{item.fetched ? '수집 성공' : '제한/대체'}</span>
            </div>
            <strong className="big-number">{item.workCount}</strong>
            <p>{item.message}</p>
            <a href={item.url} target="_blank" rel="noreferrer">원본 페이지 보기</a>
          </article>
        ))}
      </section>

      <section className="grid chart-grid">
        <article className="panel chart-panel">
          <div className="panel-head"><h2>플랫폼별 작품 수</h2></div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={platformChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3350" />
              <XAxis dataKey="name" stroke="#9aa4c7" />
              <YAxis stroke="#9aa4c7" />
              <Tooltip />
              <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                {platformChart.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </article>

        <article className="panel chart-panel">
          <div className="panel-head"><h2>장르 분포</h2></div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={genreChart} layout="vertical" margin={{ left: 16, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3350" />
              <XAxis type="number" stroke="#9aa4c7" />
              <YAxis type="category" dataKey="name" width={80} stroke="#9aa4c7" />
              <Tooltip />
              <Bar dataKey="count" fill="#7c3aed" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </article>

        <article className="panel chart-panel">
          <div className="panel-head"><h2>상태 분포</h2></div>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={stateChart} dataKey="count" nameKey="name" outerRadius={100} label>
                {stateChart.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </article>
      </section>

      <section className="grid bottom-grid">
        <article className="panel">
          <div className="panel-head"><h2>핵심 인사이트</h2></div>
          <ul className="insight-list">
            <li>판타지 계열 키워드(회귀, 헌터, 탑, S급)가 여전히 상위권을 형성합니다.</li>
            <li>로맨스/로판 계열에서는 계약결혼, 공작, 육아 같은 관계 서사가 반복적으로 보입니다.</li>
            <li>카카오페이지 홈과 네이버 시리즈 메인에서는 ‘최신 회차 업데이트’와 ‘신규’ 배지가 강하게 노출됩니다.</li>
            <li>리디는 수집 시점에 Cloudflare 보안 챌린지로 자동 수집이 제한되어 상태 카드로 별도 표시했습니다.</li>
          </ul>
        </article>

        <article className="panel">
          <div className="panel-head"><h2>자주 보이는 키워드</h2></div>
          <div className="tag-cloud">
            {summary.topTags.map((item, index) => (
              <span key={item.tag} className="tag" style={{ fontSize: `${0.9 + index * 0.05}rem` }}>
                #{item.tag} <em>{item.count}</em>
              </span>
            ))}
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="panel-head filters">
          <h2>작품 목록</h2>
          <div className="filter-row">
            <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)}>
              <option value="all">전체 플랫폼</option>
              {summary.platformStatus.map((item) => <option key={item.platform} value={item.platform}>{item.label}</option>)}
            </select>
            <select value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)}>
              <option value="all">전체 장르</option>
              {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>플랫폼</th>
                <th>작품명</th>
                <th>작가</th>
                <th>장르</th>
                <th>상태</th>
                <th>지표</th>
                <th>태그</th>
              </tr>
            </thead>
            <tbody>
              {filteredWorks.map((work) => (
                <tr key={work.id}>
                  <td>{work.platformLabel}</td>
                  <td><a href={work.url} target="_blank" rel="noreferrer">{work.title}</a></td>
                  <td>{work.author}</td>
                  <td>{work.genre}</td>
                  <td>{STATE_LABELS[work.state] ?? work.state}</td>
                  <td>{work.metricLabel} {formatMetric(work.metricLabel, work.metricValue)}</td>
                  <td>{work.tags.length ? work.tags.join(', ') : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default App;
