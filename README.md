<div align="center">

<a href="https://oyueo-mm.github.io/IdeaDock/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.png">
    <img src="docs/images/hero-light.png" width="100%" alt="IdeaDock. 떠오른 생각을 한 줄로 기록하고, 차근차근 완성하세요.">
  </picture>
</a>

<br><br>

**[지금 써 보기](https://oyueo-mm.github.io/IdeaDock/)** &nbsp;·&nbsp; [직접 실행하기](docs/DEVELOPMENT.md) &nbsp;·&nbsp; [문서](docs/README.md)

<sub>설치도 가입도 필요 없습니다. <b>체험 모드 열기</b>를 누르면 바로 쓸 수 있습니다.</sub>

[![CI](https://github.com/oyueo-mm/IdeaDock/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/oyueo-mm/IdeaDock/actions/workflows/ci.yml)

</div>

## 한 줄이면 시작됩니다

제목만 적고 <kbd>Enter</kbd>. 생각이 자라면 체크리스트와 이미지를 붙이고, 다 만들었으면 완료로 표시합니다.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/demo-dark.gif">
  <img src="docs/images/demo-light.gif" width="100%" alt="아이디어를 한 줄로 추가하고, 체크리스트를 적고, 검색해서 완료로 표시하는 과정">
</picture>

## 쌓여도 찾을 수 있습니다

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/search-dark.png">
        <img src="docs/images/search-light.png" alt="검색어와 일치한 글자가 강조된 목록">
      </picture>
      <h3>기억나는 단어 하나로 검색</h3>
      제목, 본문, 태그, 링크, 개선 사항을 한 번에 찾습니다. <kbd>/</kbd>를 누르면 검색창이 열립니다.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/cards-dark.png">
        <img src="docs/images/cards-light.png" alt="그림이 있는 카드 보기">
      </picture>
      <h3>그림으로 훑어보는 카드</h3>
      스케치와 캡처를 붙여 두면 카드의 표지가 됩니다. 글이 많을 때는 목록으로 바꿔 보세요.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/improve-dark.png">
        <img src="docs/images/improve-light.png" alt="아이디어의 남은 개선 사항 목록">
      </picture>
      <h3>다음에 고칠 것을 잊지 않게</h3>
      개선할 점을 아이디어 안에 모읍니다. 버전을 남겨 두면 예전 내용과 비교하고 되돌릴 수 있습니다.
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/organize-dark.png">
        <img src="docs/images/organize-light.png" alt="폴더와 태그, 여러 항목을 선택한 목록">
      </picture>
      <h3>폴더와 태그로 정리</h3>
      여러 개를 골라 한꺼번에 끌어 옮깁니다. 실수로 버려도 되돌리기를 누르면 돌아옵니다.
    </td>
  </tr>
</table>

## 기록은 내 Google Drive에 남습니다

IdeaDock은 아이디어를 보관하는 자체 서버를 두지 않습니다. 문서와 이미지는 내 Drive의 IdeaDock 폴더에 저장되고, 앱은 자신이 만든 파일에만 접근합니다.

```mermaid
flowchart LR
  A([입력]) --> B[이 기기에 바로 보관]
  B -->|0.7초 뒤| C[(내 Google Drive)]
  C <-->|15초마다| D[내 다른 기기]
```

- **연결이 끊겨도** 쓰던 내용은 기기에 남아 있다가, 다시 연결하면 저장됩니다.
- **두 기기에서 동시에 고쳐도** 몰래 덮어쓰지 않습니다. 어느 쪽을 쓸지 묻고, 둘 다 남길 수도 있습니다.
- **언제든 가지고 나갈 수 있습니다.** 이미지까지 담긴 JSON으로 백업하고, Word 문서와 JSON을 미리 본 뒤 가져옵니다.

> [!NOTE]
> 체험 모드의 내용은 지금 쓰는 브라우저에만 저장되며, 로그인해도 자동으로 옮겨지지 않습니다.

<details>
<summary><b>키보드로 쓰기</b></summary>
<br>

| 키                                                | 동작                       |
| ------------------------------------------------- | -------------------------- |
| <kbd>/</kbd>                                      | 검색                       |
| <kbd>↑</kbd> <kbd>↓</kbd>, <kbd>Enter</kbd>       | 목록에서 이동, 열기        |
| <kbd>Ctrl</kbd> 또는 <kbd>Shift</kbd> + 클릭      | 여러 항목 선택             |
| <kbd>Ctrl</kbd> + <kbd>A</kbd>, <kbd>Delete</kbd> | 목록 전체 선택, 휴지통으로 |
| <kbd>F2</kbd>                                     | 폴더 이름 변경             |
| <kbd>Esc</kbd>                                    | 선택 해제, 창 닫기         |

</details>

<details>
<summary><b>아직 없는 것</b></summary>
<br>

- 인터넷이 끊긴 상태에서 앱을 새로 여는 기능
- 여러 기기에서 고친 내용을 자동으로 합치는 기능
- 지운 첨부 파일의 자동 정리. 데이터를 보호하려고 Drive 원본을 자동으로 지우지 않습니다.

</details>

---

<sub>Next.js · React · TypeScript · Tiptap으로 만들었습니다. 글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)(SIL OFL), 아이콘은 [Lucide](https://lucide.dev)입니다.</sub>
