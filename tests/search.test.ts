import { describe, expect, it } from "vitest";
import { makeIdea, selectIdeas } from "../src/lib/model";
import {
  searchTerms,
  snippet,
  splitMatches,
  tagColor,
} from "../src/lib/search";

const idea = {
  ...makeIdea("독서 기록 앱", "me"),
  plain_text: "Next.js로 만드는 책장",
  tags: ["교육"],
  links: [
    {
      id: "l",
      type: "github" as const,
      label: "저장소",
      url: "https://github.com/me/books",
    },
  ],
  improvements: [
    {
      id: "n",
      text: "바코드 스캔",
      is_done: false,
      created_at: "",
      updated_at: "",
      completed_at: null,
    },
  ],
};
const found = (query: string) =>
  selectIdeas([idea], "all", "", query, "updated").length === 1;

describe("search", () => {
  it("finds title, body, tag, link and improvement text", () => {
    for (const query of ["독서", "NEXT.JS", "교육", "me/books", "바코드"])
      expect(found(query), query).toBe(true);
  });
  it("needs every word, in any order and in any field", () => {
    expect(found("책장 독서")).toBe(true);
    expect(found("독서 없는단어")).toBe(false);
  });
  it("matches decomposed Hangul, as typed file names on macOS produce", () => {
    expect(found("독서".normalize("NFD"))).toBe(true);
  });
  it("marks matches literally and shows distant ones in the preview", () => {
    expect(splitMatches("a.b A.B axb", searchTerms("a.b"))).toEqual([
      "",
      "a.b",
      " ",
      "A.B",
      " axb",
    ]);
    const text = `${"가".repeat(200)}찾는말`;
    expect(snippet(text, ["찾는말"])).toBe(`…${"가".repeat(20)}찾는말`);
    expect(snippet(text, [])).toBe(text);
  });
  it("gives a tag the same color everywhere", () => {
    expect(tagColor("교육")).toBe(tagColor("교육"));
    expect(tagColor("교육")).toMatch(/^color-[0-5]$/);
  });
});
