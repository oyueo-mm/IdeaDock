<div align="center">

<img src="public/icons/icon.svg" width="88" alt="">

# IdeaDock

**떠오른 생각을 한 줄로 기록하고, 차근차근 완성하는 개인 아이디어 작업 공간**

[![CI](https://img.shields.io/github/actions/workflow/status/oyueo-mm/IdeaDock/ci.yml?branch=main&label=CI&style=flat-square&color=3c6494)](https://github.com/oyueo-mm/IdeaDock/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-3c6494?style=flat-square&logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-3c6494?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3c6494?style=flat-square&logo=typescript&logoColor=white)
![Google Drive](https://img.shields.io/badge/%EC%A0%80%EC%9E%A5-Google_Drive-3c6494?style=flat-square&logo=googledrive&logoColor=white)

### [바로 써 보기 →](https://oyueo-mm.github.io/IdeaDock/)

로그인 없이 **체험 모드 열기**로 모든 편집 기능을 볼 수 있습니다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/workspace-dark.png">
  <img src="docs/images/workspace-light.png" alt="왼쪽 탐색, 가운데 아이디어 목록, 오른쪽 편집 패널로 나뉜 IdeaDock 화면">
</picture>

</div>

## 무엇을 할 수 있나

|                 |                                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------------- |
| **빠른 기록**   | 입력창에 제목을 적고 <kbd>Enter</kbd>. 본문은 체크리스트, 제목, 링크, 이미지로 나중에 채웁니다.     |
| **즉시 검색**   | <kbd>/</kbd>를 누르고 입력하면 제목·본문·태그·링크·개선 사항을 찾아 일치한 글자를 표시합니다.       |
| **목록과 카드** | 훑어볼 때는 목록, 그림으로 찾을 때는 카드. 고른 보기는 기기에 기억됩니다.                           |
| **정리**        | 하위 폴더, 태그, 고정, 다중 선택, 끌어서 이동. 휴지통으로 보낸 항목은 바로 되돌릴 수 있습니다.      |
| **완성까지**    | 아이디어마다 개선할 점을 체크하고, 버전을 남겨 비교하거나 복원합니다.                               |
| **내 Drive**    | 문서와 이미지가 내 Google Drive의 IdeaDock 폴더에 저장됩니다. 앱은 자신이 만든 파일에만 접근합니다. |
| **가져오기**    | Word 문서와 JSON 백업을 미리 보고 확인한 뒤에 가져옵니다.                                           |
| **어디서나**    | 데스크톱 3단 화면과 모바일 전체 화면 편집, 홈 화면 설치, 라이트·다크 테마를 지원합니다.             |

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/cards-dark.png">
  <img src="docs/images/cards-light.png" width="68%" alt="그림이 있는 카드 보기">
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/mobile-detail-dark.png">
  <img src="docs/images/mobile-detail-light.png" width="21%" alt="모바일 편집 화면">
</picture>

</div>

## 저장은 이렇게 됩니다

```mermaid
flowchart LR
  A[입력] --> B[(이 기기<br/>IndexedDB 초안)]
  B -->|0.7초 뒤 자동 저장| C[(내 Google Drive<br/>변경 이력)]
  C -->|15초마다 확인| D[다른 기기]
  C -.->|동시에 고쳤다면| E{충돌 안내}
  E --> F[서버 버전 사용]
  E --> G[내 초안을 복사본으로 보존]
```

- 입력한 내용은 먼저 기기에 남고, 그다음 Drive로 올라갑니다. 연결이 끊겨도 초안은 유지됩니다.
- 상단에 **저장됨 · 저장 중 · 오프라인 · 연결 필요 · 확인 필요** 상태가 항상 보입니다.
- 다른 기기와 동시에 고치면 덮어쓰지 않고 어느 쪽을 쓸지 묻습니다. 충돌한 아이디어만 기다리고 나머지는 계속 저장됩니다.
- 접근 토큰은 탭 안에 최대 1시간만 보관합니다. 자세한 내용은 [로그인 유지](docs/AUTH.md)에 있습니다.

> [!NOTE]
> 체험 모드 데이터는 그 브라우저에만 저장되고 로그인해도 자동으로 옮겨지지 않습니다. 공용 기기에서는 백업한 뒤 브라우저의 사이트 데이터를 지우세요.

## 단축키

| 키                                                | 동작                       |
| ------------------------------------------------- | -------------------------- |
| <kbd>/</kbd>                                      | 검색                       |
| <kbd>↑</kbd> <kbd>↓</kbd>, <kbd>Enter</kbd>       | 목록에서 이동, 열기        |
| <kbd>Ctrl</kbd> 또는 <kbd>Shift</kbd> + 클릭      | 여러 항목 선택             |
| <kbd>Ctrl</kbd> + <kbd>A</kbd>, <kbd>Delete</kbd> | 목록 전체 선택, 휴지통으로 |
| <kbd>F2</kbd>                                     | 폴더 이름 변경             |
| <kbd>Esc</kbd>                                    | 선택 해제, 창 닫기         |

브라우저의 <kbd>Ctrl</kbd>+<kbd>N</kbd>과 <kbd>Ctrl</kbd>+<kbd>K</kbd>는 가로채지 않습니다.

## 직접 실행하기

Node.js 24가 필요합니다.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

http://localhost:3000/IdeaDock/ 를 엽니다. 체험 모드는 설정 없이 동작합니다. Google Drive 연결에는 `.env.local`의 `NEXT_PUBLIC_GOOGLE_CLIENT_ID`가 필요하며, 만드는 방법은 [Pages와 OAuth 안내](docs/PAGES.md)에 있습니다. Windows PowerShell에서 `npm`이 차단되면 `npm.cmd`를 쓰세요.

<details>
<summary><b>검사와 도구 명령</b></summary>

| 명령                                    | 내용                                      |
| --------------------------------------- | ----------------------------------------- |
| `npm run typecheck`                     | 타입 검사                                 |
| `npm test`                              | 단위·데이터베이스 정책 테스트             |
| `npm run build`                         | 정적 사이트 생성과 결과 검증              |
| `npx playwright install chromium`       | 화면 테스트용 브라우저 설치(처음 한 번)   |
| `npm run test:e2e`                      | 데스크톱·모바일 화면 테스트와 접근성 검사 |
| `npm run test:e2e:drive`                | 모의 Google Drive로 저장·충돌·재시도 검사 |
| `npm run bench`                         | 로딩 성능 측정                            |
| `node scripts/generate-screenshots.mjs` | 이 문서의 그림과 공유용 그림 다시 만들기  |

모의 Drive 테스트는 실제 Google 계정이나 실제 두 기기에서의 확인을 대신하지 않습니다.

</details>

## 구조

```text
src/app/          페이지, 메타데이터, 디자인 토큰과 스타일
src/components/   dock(전체 화면·상세) explorer(폴더·목록) editor(본문) dialogs(대화상자·알림)
src/lib/          use-ideas·use-folders(자동 저장·충돌) drive(Google API) local-db(기기 초안)
                  search(검색) model(데이터 형식) migration·discovery·word-import(가져오기)
auth-worker/      선택 사항: 로그인 유지용 Cloudflare Worker
supabase/         이전 저장 방식의 데이터베이스 정책(되돌리기용 보존)
tests/            단위 테스트와 e2e/ 화면 테스트
```

본문은 HTML이 아닌 Tiptap JSON으로 저장합니다. 링크는 HTTP·HTTPS만, 이미지는 PNG·JPEG·WebP·GIF만 받습니다(아이디어당 12장, 장당 5MB, 체험 모드는 1MB).

설정, 데이터 이전, 성능과 검증 기록은 **[문서 목록](docs/README.md)** 에 정리했습니다.

## 아직 없는 것

- 오프라인 상태로 앱을 처음 여는 기능과 여러 기기의 변경 자동 병합
- 삭제한 첨부 파일의 자동 정리. 데이터 보호를 위해 Drive 원본을 자동으로 지우지 않습니다.

<div align="center">
<sub>글꼴은 SIL Open Font License의 <a href="https://github.com/orioncactus/pretendard">Pretendard</a>, 아이콘은 <a href="https://lucide.dev">Lucide</a>를 사용합니다.</sub>
</div>
