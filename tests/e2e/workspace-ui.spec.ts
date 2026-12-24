import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { makeIdea } from "../../src/lib/model";
import { answer, openNav, settled } from "./helpers";

const ideas = [
  {
    ...makeIdea("독서 기록 앱", "demo"),
    plain_text: "책장을 정리합니다.",
    tags: ["교육"],
  },
  {
    ...makeIdea("산책 지도", "demo"),
    plain_text: "동네 산책로를 모읍니다.",
    tags: ["생활"],
  },
  {
    ...makeIdea("요리 타이머", "demo"),
    plain_text: "불 앞에서 쓰는 타이머",
    tags: ["생활"],
  },
];
const rows = (page: Page) => page.locator("article.idea-row");
const search = (page: Page) =>
  page.getByRole("searchbox", { name: "아이디어 검색" });
const axe = async (page: Page) => {
  await settled(page);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    (value) => {
      if (!localStorage.getItem("ideadock:data:demo"))
        localStorage.setItem("ideadock:data:demo", value);
    },
    JSON.stringify({ ideas, pending: {}, heads: {} }),
  );
  await page.goto("./");
  await page.getByRole("button", { name: "체험 모드 열기" }).click();
  await expect(rows(page)).toHaveCount(3);
});

test("search filters, highlights, recovers from no result and clears", async ({
  page,
}) => {
  await page.keyboard.press("/");
  await expect(search(page)).toBeFocused();
  await search(page).fill("산책");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).locator("mark")).toHaveText(["산책", "산책"]);
  await expect(page.getByText("검색 결과 1개", { exact: true })).toBeVisible();
  await axe(page);
  await search(page).press("Escape");
  await expect(rows(page)).toHaveCount(3);
  // A search inside a tag can be widened to everything.
  await openNav(page);
  await page
    .locator(".sidebar-tags")
    .getByRole("button", { name: /교육/ })
    .click();
  await expect(rows(page)).toHaveCount(1);
  await search(page).fill("타이머");
  await expect(rows(page)).toHaveCount(0);
  await page.getByRole("button", { name: "전체 아이디어에서 검색" }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(search(page)).toHaveValue("타이머");
});

test("a search never leaves hidden ideas selected for bulk actions", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Keyboard path");
  await page.getByRole("region", { name: "폴더와 아이디어 목록" }).focus();
  await page.keyboard.press("Control+a");
  await expect(page.getByRole("heading", { name: "3개 선택됨" })).toBeVisible();
  await search(page).fill("독서");
  await expect(page.getByRole("heading", { name: /개 선택됨/ })).toHaveCount(0);
});

test("trashing a selection can be undone", async ({ page }) => {
  await page.getByRole("button", { name: "다중 선택" }).click();
  for (const i of [0, 1])
    await rows(page).nth(i).locator(".idea-summary").click();
  await page
    .getByRole("button", { name: "휴지통으로 이동", exact: true })
    .click();
  await expect(rows(page)).toHaveCount(1);
  await page.getByRole("button", { name: "되돌리기" }).click();
  await expect(rows(page)).toHaveCount(3);
  await expect(page.locator(".toast")).toHaveCount(0);
});

test("card view persists, stays inside the window and passes WCAG checks", async ({
  page,
}) => {
  await page.getByRole("button", { name: "카드로 보기" }).click();
  const [a, b] = await Promise.all(
    [0, 1].map((i) => rows(page).nth(i).boundingBox()),
  );
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
  expect(b!.x).toBeGreaterThan(a!.x + a!.width);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await axe(page);
  await page.reload();
  await page.getByRole("button", { name: "체험 모드 열기" }).click();
  await expect(
    page.getByRole("button", { name: "카드로 보기" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("arrow keys walk the list and Enter opens an idea", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop", "Keyboard path");
  await search(page).focus();
  await page.keyboard.press("ArrowDown");
  await expect(rows(page).nth(0).locator(".idea-summary")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rows(page).nth(1).locator(".idea-summary")).toBeFocused();
  const title = (
    await rows(page).nth(1).locator(".idea-title").innerText()
  ).trim();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("textbox", { name: "아이디어 제목 편집" }),
  ).toHaveValue(title);
});

test("dialogs replace browser prompts: links, tags and Escape", async ({
  page,
}) => {
  await rows(page).filter({ hasText: "독서" }).locator(".idea-summary").click();
  await page.getByRole("button", { name: "본문 링크 삽입" }).click();
  await axe(page);
  await answer(page, "example.com");
  await expect(page.locator(".tiptap a")).toHaveAttribute(
    "href",
    "https://example.com/",
  );
  await page.getByRole("button", { name: "교육 태그 이름 변경" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".ask-dialog")).toHaveCount(0);
  // Escape closed only the dialog, not the idea behind it.
  await page.getByRole("button", { name: "교육 태그 이름 변경" }).click();
  await answer(page, "학습");
  await expect(page.locator(".editable-tags .tag-chip")).toHaveText(["학습"]);
});

test("signed-out page and settings pass WCAG checks in both themes", async ({
  page,
}) => {
  await openNav(page);
  await page.getByRole("button", { name: "작업 공간 설정" }).click();
  for (const theme of ["다크", "라이트"]) {
    await page.getByRole("button", { name: theme, exact: true }).click();
    await axe(page);
  }
  await page.getByRole("button", { name: "체험 모드 나가기" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "떠오른 생각",
  );
  await axe(page);
});
