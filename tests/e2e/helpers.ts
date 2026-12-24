import { expect, type Page } from "@playwright/test";

export async function openNav(page: Page) {
  if (
    !(await page
      .getByRole("button", { name: "새 아이디어", exact: true })
      .isVisible())
  )
    await page
      .getByRole("button", { name: "탐색 패널 열기", exact: true })
      .click();
}
export async function createIdea(page: Page, title: string) {
  await openNav(page);
  await page.getByRole("button", { name: "새 아이디어", exact: true }).click();
  const input = page.getByRole("textbox", {
    name: "아이디어 제목 편집",
    exact: true,
  });
  await expect(input).toBeFocused();
  await input.fill(title);
}
export async function openData(page: Page) {
  await openNav(page);
  const toggle = page.getByRole("button", { name: "데이터 관리", exact: true });
  if ((await toggle.getAttribute("aria-expanded")) !== "true")
    await toggle.click();
}
/** Fills and confirms the in-app text dialog opened by the previous step. */
export async function answer(page: Page, text: string) {
  const dialog = page.locator(".ask-dialog");
  await dialog.getByRole("textbox").fill(text);
  await dialog.locator("button[type=submit]").click();
  await expect(dialog).toHaveCount(0);
}
/** Waits for color fades to end, so contrast is measured on final colors. */
export async function settled(page: Page) {
  await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    );
  });
}
