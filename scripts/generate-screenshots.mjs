// Renders the README pictures and the social preview from invented sample data
// in throwaway browser contexts. Build and start the app first:
//   npm run build && npm run start
//   node scripts/generate-screenshots.mjs [http://127.0.0.1:3000/IdeaDock/]
// The animated demo also needs ffmpeg: on PATH, or its path in FFMPEG.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.argv[2] ?? "http://127.0.0.1:3000/IdeaDock/";
const out = "docs/images";
const now = Date.now();
const T = (h) => new Date(now - h * 36e5).toISOString();
const art = (a, b, s) =>
  "data:image/svg+xml;base64," +
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300"><rect width="480" height="300" fill="${a}"/>${s.replace(/B/g, b)}</svg>`,
  ).toString("base64");
const imgs = {
  book: art(
    "#dfe9f5",
    "#3c6494",
    '<g fill="B"><rect x="130" y="70" width="34" height="160" rx="5"/><rect x="172" y="90" width="28" height="140" rx="5" opacity=".7"/><rect x="208" y="60" width="42" height="170" rx="5" opacity=".85"/><rect x="258" y="100" width="26" height="130" rx="5" opacity=".55"/><rect x="296" y="78" width="36" height="154" rx="5" transform="rotate(-12 314 230)"/><rect x="100" y="232" width="280" height="9" rx="4"/></g>',
  ),
  map: art(
    "#e1f3ec",
    "#2f8466",
    '<path d="M0 210Q120 130 220 190T480 120" fill="none" stroke="#fff" stroke-width="30"/><path d="M60 0Q150 120 130 300" fill="none" stroke="#fff" stroke-width="18"/><path d="M40 196Q140 140 230 188T330 160" fill="none" stroke="B" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round"/><path d="M330 158c-30-40-32-52-32-62a32 32 0 0 1 64 0c0 10-2 22-32 62z" fill="B"/><circle cx="330" cy="96" r="12" fill="#fff"/>',
  ),
  timer: art(
    "#fbf0db",
    "#c08a35",
    '<circle cx="240" cy="160" r="86" fill="#fff"/><circle cx="240" cy="160" r="86" fill="none" stroke="B" stroke-width="12"/><path d="M240 160V74A86 86 0 0 1 320 190Z" fill="B" opacity=".45"/><rect x="222" y="42" width="36" height="20" rx="6" fill="B"/>',
  ),
};
const doc = (...c) => ({ type: "doc", content: c });
const p = (t) => ({ type: "paragraph", content: [{ type: "text", text: t }] });
const h = (t) => ({
  type: "heading",
  attrs: { level: 2 },
  content: [{ type: "text", text: t }],
});
const todo = (...xs) => ({
  type: "taskList",
  content: xs.map(([t, c]) => ({
    type: "taskItem",
    attrs: { checked: c },
    content: [p(t)],
  })),
});
let n = 0;
const mk = (title, plain, o = {}) => ({
  id: `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
  user_id: "demo",
  title,
  content: o.content || doc(p(plain)),
  plain_text: plain,
  is_completed: !!o.done,
  is_pinned: !!o.pin,
  created_at: T(n * 30 + 40),
  updated_at: T(n * 3),
  deleted_at: null,
  completed_at: o.done ? T(5) : null,
  version: 1,
  tags: o.tags || [],
  links: (o.links || []).map(([l, u, t], i) => ({
    id: `l${n}${i}`,
    label: l,
    url: u,
    type: t || "website",
  })),
  images: o.img
    ? [
        {
          id: `i${n}`,
          original_filename: "sketch.png",
          storage_path: "IMG:" + o.img,
        },
      ]
    : [],
  improvements: (o.notes || []).map(([t, d], i) => ({
    id: `n${n}${i}`,
    text: t,
    is_done: d,
    created_at: T(20),
    updated_at: T(20),
    completed_at: d ? T(9) : null,
  })),
  checkpoints: [],
});
const ideas = [
  mk(
    "독서 기록 앱",
    "읽은 책과 문장을 한 줄로 남기고, 달마다 책장으로 모아 보는 앱.",
    {
      pin: 1,
      img: "book",
      tags: ["앱", "교육"],
      links: [
        ["GitHub 저장소", "https://github.com/example/bookshelf", "github"],
        ["참고한 디자인", "https://example.com/"],
      ],
      notes: [
        ["바코드로 책 추가", true],
        ["월간 책장 이미지로 저장", false],
        ["글귀 검색", false],
      ],
      content: doc(
        p("읽은 책과 문장을 한 줄로 남기고, 달마다 책장으로 모아 보는 앱."),
        h("첫 버전에 넣을 것"),
        todo(
          ["책 제목과 한 줄 감상", true],
          ["표지 이미지 붙여넣기", true],
          ["월별 책장 보기", false],
        ),
        h("왜 만드나"),
        p(
          "책은 읽었는데 무엇이 좋았는지 기억나지 않을 때가 많다. 기록이 쉬워야 계속 쓴다.",
        ),
      ),
    },
  ),
  mk("동네 산책 지도", "걷기 좋은 길을 저장하고 계절마다 사진을 남긴다.", {
    img: "map",
    tags: ["생활", "지도"],
    notes: [["비 오는 날 코스", false]],
  }),
  mk(
    "요리 타이머 세 개 동시에",
    "국, 밥, 반찬 시간을 한 화면에서 보고 손이 젖어도 크게 눌러 멈춘다.",
    { img: "timer", tags: ["앱", "생활"] },
  ),
  mk("회의록 세 줄 요약 양식", "결정한 것, 할 일, 다음 질문만 남기는 회의록.", {
    tags: ["업무"],
  }),
  mk(
    "이웃과 공구 나눠 쓰기",
    "드릴이나 사다리처럼 일 년에 한 번 쓰는 물건을 빌려주는 게시판.",
    { tags: ["생활", "서비스"] },
  ),
  mk("코드 리뷰 체크리스트", "자주 놓치는 항목을 모아 리뷰 전에 훑어본다.", {
    tags: ["업무", "개발"],
    links: [["저장소", "https://github.com/example/review", "github"]],
  }),
  mk("주말 목공 선반 도면", "거실 창가에 놓을 3단 선반. 폭 90cm.", {
    tags: ["생활"],
  }),
  mk(
    "개인 홈페이지 새로 만들기",
    "작업물 세 개만 크게 보여 주는 한 장짜리 페이지.",
    { done: 1, tags: ["개발"] },
  ),
];

await mkdir(out, { recursive: true });
const browser = await chromium.launch();
try {
  // The app stores PNG, so the drawings are rendered once.
  const canvas = await browser.newPage({
    viewport: { width: 480, height: 300 },
  });
  for (const key in imgs) {
    await canvas.setContent(
      `<style>body{margin:0}img{display:block}</style><img src="${imgs[key]}">`,
    );
    await canvas.locator("img").evaluate((img) => img.decode());
    imgs[key] =
      `data:image/png;base64,${(await canvas.screenshot()).toString("base64")}`;
  }
  await canvas.close();
  for (const idea of ideas)
    for (const image of idea.images)
      image.storage_path = imgs[image.storage_path.slice(4)];

  const settle = async (page) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(260);
  };
  async function open(theme, { width, height, mobile = false, scale = 2 }) {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: scale,
      isMobile: mobile,
      hasTouch: mobile,
      locale: "ko-KR",
      timezoneId: "Asia/Seoul",
    });
    await context.addInitScript(
      ([data, value]) => {
        localStorage.setItem("ideadock:data:demo", data);
        localStorage.setItem("ideadock:theme", value);
      },
      [JSON.stringify({ ideas, pending: {}, heads: {} }), theme],
    );
    const page = await context.newPage();
    await page.goto(url);
    await page.getByRole("button", { name: "체험 모드 열기" }).click();
    await page.getByRole("button", { name: "체험 데이터 안내 닫기" }).click();
    await settle(page);
    return page;
  }
  const uri = (buffer) => `data:image/png;base64,${buffer.toString("base64")}`;
  const font = (
    await readFile(
      "node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
    )
  ).toString("base64");
  const mark = await readFile("public/icons/icon.svg", "utf8");
  /** Renders a composed picture with the app's own typeface. */
  async function compose(path, width, height, html, scale = 2) {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: scale,
    });
    const page = await context.newPage();
    await page.setContent(
      `<style>@font-face{font-family:P;src:url(data:font/woff2;base64,${font});font-weight:45 920}*{box-sizing:border-box}body{margin:0;width:${width}px;height:${height}px;position:relative;overflow:hidden;font-family:P}</style>${html}`,
    );
    await page.evaluate(() =>
      Promise.all([
        document.fonts.ready,
        ...[...document.images].map((img) => img.decode()),
      ]),
    );
    await page.screenshot({ path, omitBackground: true });
    await context.close();
  }

  async function pictures(theme) {
    const dark = theme === "dark";
    const c = dark
      ? { bg: "#1b2736", ink: "#eef2f8", soft: "#a9b8cc", edge: "#33445a" }
      : { bg: "#dfe9f5", ink: "#1a2230", soft: "#46536a", edge: "#c3d2e4" };

    const desk = await open(theme, { width: 1360, height: 850 });
    await desk.locator(".idea-summary").first().click();
    await desk.mouse.move(0, 0);
    await settle(desk);
    const workspace = uri(await desk.screenshot());
    await desk.context().close();
    const phone = await open(theme, { width: 390, height: 800, mobile: true });
    await phone.getByRole("button", { name: "카드로 보기" }).click();
    await settle(phone);
    const mobile = uri(await phone.screenshot());
    await phone.context().close();

    await compose(
      `${out}/hero-${theme}.png`,
      1280,
      784, // 24 of them empty, as space before the links
      `<style>
        main{position:absolute;inset:0 0 24px;background:${c.bg};border-radius:24px;overflow:hidden;color:${c.ink}}
        header{position:absolute;left:64px;top:52px;display:flex;align-items:center;gap:22px}
        header svg{width:78px;height:78px}
        h1{margin:0;font-size:60px;letter-spacing:-.035em;line-height:1}
        p{position:absolute;right:64px;top:56px;margin:0;text-align:right;font-size:26px;line-height:1.45;font-weight:560;color:${c.soft}}
        .d{position:absolute;left:64px;top:180px;width:1010px;border-radius:14px;box-shadow:0 0 0 1px ${c.edge},0 30px 70px #0d182a40}
        .m{position:absolute;right:64px;top:228px;width:266px;border-radius:30px;border:7px solid ${dark ? "#3b495b" : "#1a2230"};box-shadow:0 26px 60px #0d182a66}
      </style><main><header>${mark}<h1>IdeaDock</h1></header><p>떠오른 생각을 한 줄로 기록하고,<br>차근차근 완성하세요.</p><img class="d" src="${workspace}"><img class="m" src="${mobile}"></main>`,
    );

    // Feature pictures: real screens, cropped until the text stays readable
    // at half the README width.
    const tile = async (name, size, act, clip) => {
      const page = await open(theme, size);
      await act(page);
      await settle(page);
      const crop = uri(await page.screenshot({ clip }));
      await page.context().close();
      await compose(
        `${out}/${name}-${theme}.png`,
        600,
        400,
        `<style>main{position:absolute;inset:0;background:${c.bg};border-radius:18px;overflow:hidden}
        img{position:absolute;left:${Math.max(34, (600 - clip.width) / 2)}px;top:34px;width:${clip.width}px;border-radius:12px;box-shadow:0 0 0 1px ${c.edge},0 16px 40px #0d182a33}</style><main><img src="${crop}"></main>`,
      );
    };
    const narrow = { width: 640, height: 700 };
    const box = { x: 0, y: 0, width: 640, height: 460 };
    await tile(
      "search",
      narrow,
      (page) => page.getByRole("searchbox").fill("앱"),
      box,
    );
    await tile(
      "cards",
      { width: 700, height: 700 },
      (page) => page.getByRole("button", { name: "카드로 보기" }).click(),
      { x: 0, y: 52, width: 700, height: 460 },
    );
    const side = { width: 1360, height: 850 };
    const panel = async (page, tab) => {
      await page.locator(".idea-summary").first().click();
      await page.getByRole("button", { name: tab }).click();
      await page.evaluate(() => document.activeElement?.blur());
    };
    const right = { x: 902, y: 52, width: 458, height: 460 };
    await tile("improve", side, (page) => panel(page, /^개선/), right);
    await tile(
      "organize",
      side,
      async (page) => {
        for (const name of ["앱", "생활", "업무"]) {
          await page
            .getByRole("button", { name: "새 폴더", exact: true })
            .click();
          await page.locator(".ask-dialog input").fill(name);
          await page.locator(".ask-dialog button[type=submit]").click();
        }
        const rows = page.locator(
          ".idea-row:not(.folder-list-row) .idea-summary",
        );
        await rows.nth(0).click();
        await rows.nth(1).click({ modifiers: ["Control"] });
        await page.mouse.move(0, 0);
      },
      { x: 0, y: 330, width: 760, height: 460 },
    );
    return workspace;
  }

  /** Types, writes and searches like a person, one frame per visible change. */
  async function demo(theme) {
    const page = await open(theme, { width: 1080, height: 660, scale: 1 });
    const dir = await mkdtemp(join(tmpdir(), "ideadock-demo-"));
    const list = [];
    const frame = async (ms) => {
      const file = join(dir, `${list.length / 2}.png`);
      await page.screenshot({ path: file });
      list.push(`file '${file}'`, `duration ${ms / 1000}`);
    };
    const type = async (text, ms) => {
      for (const char of text) {
        await page.keyboard.insertText(char);
        await frame(ms);
      }
    };
    await frame(900);
    await page.locator(".quick-create input").click();
    await type("계절마다 바꾸는 요리책", 85);
    await frame(350);
    await page.keyboard.press("Enter");
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    await frame(1100);
    await page
      .locator(".idea-summary")
      .filter({ hasText: "계절마다 바꾸는" })
      .click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    await frame(600);
    await page.locator(".tiptap").click();
    await page.getByRole("button", { name: "체크리스트", exact: true }).click();
    await page.mouse.move(0, 0);
    await type("봄나물 다섯 가지", 65);
    await page.keyboard.press("Enter");
    await type("여름 국수 고르기", 65);
    await frame(500);
    await page.locator(".tiptap input[type=checkbox]").first().click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(200);
    await frame(1100);
    await page.getByRole("searchbox").click();
    await type("요리", 200);
    await page.waitForTimeout(250);
    await frame(1700);
    await page.locator(".completion-check").first().click();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(250);
    await frame(1800);
    list.push(list.at(-2)); // the concat format ignores the last duration
    await writeFile(join(dir, "list.txt"), list.join("\n"));
    execFileSync(process.env.FFMPEG ?? "ffmpeg", [
      ...["-y", "-loglevel", "error", "-f", "concat", "-safe", "0"],
      ...["-i", join(dir, "list.txt"), "-fps_mode", "vfr", "-filter_complex"],
      "split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
      ...["-loop", "0", `${out}/demo-${theme}.gif`],
    ]);
    await rm(dir, { recursive: true });
    await page.context().close();
  }

  const [workspace] = await Promise.all([
    pictures("light"),
    pictures("dark"),
    demo("light"),
    demo("dark"),
  ]);

  // Social preview: name and promise beside a crop of the real workspace.
  await compose(
    "public/og.png",
    1280,
    640,
    `<style>
      body{background:#e8eff8;color:#1a2230}
      div{position:absolute;left:72px;top:176px;width:430px}
      svg{width:76px;height:76px;display:block}
      h1{margin:26px 0 14px;font-size:64px;letter-spacing:-.03em;line-height:1}
      p{margin:0;font-size:27px;line-height:1.5;color:#46536a;word-break:keep-all}
      img{position:absolute;left:560px;top:72px;width:1040px;border-radius:16px;box-shadow:0 24px 70px #1a223033}
    </style><div>${mark}<h1>IdeaDock</h1><p>떠오른 생각을 한 줄로 기록하고, 차근차근 완성하세요.</p></div>
    <img src="${workspace}">`,
    1,
  );
} finally {
  await browser.close();
}
