# 웹소설 플랫폼 흐름 대시보드

네이버 시리즈, 카카오페이지, 문피아, 리디의 공개 페이지를 기준으로 신작/연재 흐름을 보여주는 Vite + React 대시보드입니다.

## 포함 기능
- 공개 페이지 기반 수집 스크립트 (`npm run collect`)
- 장르 / 상태 / 태그 요약 생성
- 플랫폼별 상태 카드와 수집 제한 표시
- Vercel / Netlify 배포 가능
- GitHub Actions 일일 자동 갱신 예시 포함

## 실행
```bash
npm install
npm run collect
npm run test
npm run build
npm run dev
```

## 데이터 수집 원칙
- 네이버 시리즈: 메인 웹소설 홈 카드 파싱
- 카카오페이지: 홈 공개 HTML 내 웹소설 카드 파싱
- 문피아: 메인 공개 리스트 파싱
- 리디: 수집 시점 Cloudflare 보안 챌린지로 자동 수집 제한 상태 표시

## 배포
### Vercel
- Import Project 후 기본 설정으로 배포 가능
- Build Command: `npm run collect && npm run build`
- Output Directory: `dist`

### Netlify
- Build command: `npm run collect && npm run build`
- Publish directory: `dist`

## 자동 갱신
GitHub Actions 예시 워크플로는 로컬 작업본에서 준비되어 있습니다. 현재 GitHub 토큰에 `workflow` 권한이 없으면 첫 푸시 시 포함되지 않을 수 있으며, 권한 갱신 후 다시 추가하면 됩니다.

## 한계
- 일부 플랫폼은 봇 차단 / Cloudflare / 동적 렌더링으로 인해 전체 자동 수집이 제한될 수 있습니다.
- 현재 MVP는 공개 홈/메인 노출 작품을 기준으로 흐름을 요약합니다.
