# 개발 안내

[프로젝트 소개](../README.md) · [문서 목록](README.md)

## 실행

Node.js 24가 필요합니다.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

http://localhost:3000/IdeaDock/ 를 엽니다. 체험 모드는 설정 없이 동작합니다. Google Drive 연결에는 `.env.local`의 `NEXT_PUBLIC_GOOGLE_CLIENT_ID`가 필요하며, 만드는 방법은 [Pages와 OAuth 안내](PAGES.md)에 있습니다.

Windows PowerShell에서 `npm`이 차단되면 `npm.cmd`를 쓰고, 파일 복사는 `Copy-Item .env.example .env.local`로 합니다.

## 명령

| 명령                              | 내용                                      |
| --------------------------------- | ----------------------------------------- |
| `npm run typecheck`               | 타입 검사                                 |
| `npm test`                        | 단위·데이터베이스 정책 테스트             |
| `npm run build`                   | 정적 사이트 생성과 결과 검증              |
| `npx playwright install chromium` | 화면 테스트용 브라우저 설치(처음 한 번)   |
| `npm run test:e2e`                | 데스크톱·모바일 화면 테스트와 접근성 검사 |
| `npm run test:e2e:drive`          | 모의 Google Drive로 저장·충돌·재시도 검사 |
| `npm run bench`                   | 로딩 성능 측정                            |

모의 Drive 테스트는 실제 Google 계정이나 실제 두 기기에서의 확인을 대신하지 않습니다.

main에 합쳐진 커밋이 CI를 통과하면 GitHub Pages에 자동으로 배포됩니다.

## 구조

```text
src/app/          페이지, 메타데이터, 디자인 토큰과 스타일
src/components/
  dock            전체 화면, 상세 패널, 설정
  explorer        폴더, 목록, 카드, 선택과 끌기
  editor          Tiptap 본문 편집기
  dialogs         앱 안 대화상자와 되돌리기 알림
src/lib/
  use-ideas       아이디어 자동 저장, 충돌, 동기화
  use-folders     폴더 저장과 동기화
  drive           Google 로그인과 Drive API
  local-db        기기 초안(IndexedDB)
  draft-merge     여러 탭의 초안 합치기
  search          검색과 강조
  migration       백업, 이전, 가져오기
auth-worker/      선택 사항: 로그인 유지용 Cloudflare Worker
supabase/         이전 저장 방식의 데이터베이스 정책(되돌리기용 보존)
tests/            단위 테스트와 e2e/ 화면 테스트
```

- 본문은 HTML이 아닌 Tiptap JSON으로 저장합니다.
- 링크는 HTTP·HTTPS만, 이미지는 PNG·JPEG·WebP·GIF만 받습니다. 아이디어당 12장, 장당 5MB이며 체험 모드는 장당 1MB입니다.
- 접근 토큰은 탭 안에 최대 1시간만 보관합니다. 자세한 내용은 [로그인 유지](AUTH.md)에 있습니다.

## README 그림 다시 만들기

화면을 바꾼 뒤 실행합니다. 지어낸 예시 데이터만 사용합니다. 애니메이션에는 `ffmpeg`가 필요합니다.

```bash
npm run build && npm run start
node scripts/generate-screenshots.mjs
```

`npm run start`는 계속 실행되므로 두 번째 명령은 다른 터미널에서 실행하세요.
