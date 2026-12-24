"use client";
import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowDownUp,
  ArrowLeft,
  Check,
  CheckCheck,
  Cloud,
  CloudOff,
  Copy,
  ExternalLink,
  FileText,
  FolderClosed,
  GitBranch,
  Hash,
  ImagePlus,
  Inbox,
  LayoutGrid,
  Lightbulb,
  List,
  LoaderCircle,
  LogOut,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelRightClose,
  PanelRightOpen,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useIdeas } from "@/lib/use-ideas";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import {
  Filter,
  Idea,
  IdeaImage,
  IdeaLink,
  normalizeIdeaUrl,
  inferLinkType,
  validateImage,
  removeImageContent,
} from "@/lib/model";
import { supabase } from "@/lib/supabase";
import Editor from "./editor";
import IdeaWorkflow from "./idea-workflow";
import { useFolders } from "@/lib/use-folders";
import { folderPath, folderTrashed } from "@/lib/folders";
import { tagColor } from "@/lib/search";
import Dialogs, { askConfirm, askText } from "./dialogs";
import {
  useExplorer,
  FolderTree,
  ExplorerList,
  ExplorerActions,
  ExplorerBreadcrumb,
} from "./explorer";
import WordImportPanel from "./word-import-panel";
import MigrationPanel, { downloadJson } from "./migration-panel";
import { dataUrl, imageUrl, readImage, uploadDriveImage } from "@/lib/images";
import { prepareBackup } from "@/lib/migration";

type Layout = {
  left: boolean;
  right: boolean;
  leftWidth: number;
  rightWidth: number;
};
const defaultLayout: Layout = {
  left: true,
  right: false,
  leftWidth: 252,
  rightWidth: 460,
};
const nav = [
  { id: "all", label: "전체 아이디어", icon: Inbox },
  { id: "active", label: "미완료", icon: Lightbulb },
  { id: "completed", label: "완료한 아이디어", icon: CheckCheck },
  { id: "pinned", label: "고정한 아이디어", icon: Pin },
  { id: "trash", label: "휴지통", icon: Trash2 },
] as const;
function date(value: string) {
  return new Date(value).toLocaleDateString("ko-KR", {
    month: "short",
    day: "numeric",
  });
}
export default function Dock() {
  const store = useIdeas();
  const { ideas, update } = store;
  const folderStore = useFolders(
    store.demo
      ? "demo"
      : store.backend === "drive"
        ? store.user?.id
        : undefined,
  );
  const [filter, setFilter] = useState<Filter>("all"),
    [tag, setTag] = useState(""),
    [sort, setSort] = useState("updated"),
    [selected, setSelected] = useState<string | null>(null);
  const [layout, setLayout] = useState<Layout>(defaultLayout),
    [loaded, setLoaded] = useState(false),
    [mobileNav, setMobileNav] = useState(false),
    [settings, setSettings] = useState(false),
    [theme, setTheme] = useState("system"),
    [letterSpacing, setLetterSpacing] = useState("normal"),
    [quickTitle, setQuickTitle] = useState("");
  const current = ideas.find((i) => i.id === selected),
    active = ideas.filter(
      (i) => !i.deleted_at && !folderTrashed(folderStore.folders, i.folder_id),
    ),
    tags = Array.from(new Set(active.flatMap((i) => i.tags))).sort();
  const [search, setSearch] = useState("");
  const query = useDeferredValue(search.trim());
  const searchRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<"list" | "grid">("list");
  const [allTags, setAllTags] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [focusTitle, setFocusTitle] = useState<string | null>(null);
  const [demoNotice, setDemoNotice] = useState(false);
  const explorer = useExplorer({
    ideas,
    folderStore,
    owner: store.demo
      ? "demo"
      : store.backend === "drive"
        ? store.user?.id
        : undefined,
    filter,
    tag,
    sort,
    query,
    onOpen: open,
    onClear: clearDetail,
    onError: store.setError,
    onSelection: () => setLayout((prev) => ({ ...prev, right: true })),
    onNavigate: () => {
      setFilter("all");
      setTag("");
      setMobileNav(false);
    },
    onNewIdea: add,
  });
  explorer.updateRef.current = update;
  const settingsRef = useRef<HTMLElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  useDialogFocus(settingsRef, settings);
  useDialogFocus(zoomRef, !!zoom);
  useEffect(() => {
    const check = () => setOffline(!navigator.onLine);
    check();
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => {
      window.removeEventListener("online", check);
      window.removeEventListener("offline", check);
    };
  }, []);
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("ideadock:layout") || "null",
      );
      if (saved)
        setLayout({
          ...defaultLayout,
          ...saved,
          leftWidth: Math.min(
            280,
            Math.max(200, Number(saved.leftWidth) || defaultLayout.leftWidth),
          ),
          rightWidth: Math.min(
            680,
            Math.max(340, Number(saved.rightWidth) || 420),
          ),
        });
      setTheme(localStorage.getItem("ideadock:theme") || "system");
      if (localStorage.getItem("ideadock:view") === "grid") setView("grid");
      setLetterSpacing(
        localStorage.getItem("ideadock:letter-spacing") || "normal",
      );
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem("ideadock:layout", JSON.stringify(layout));
      } catch {}
    }
  }, [layout, loaded]);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("ideadock:theme", theme);
    } catch {}
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      (document.documentElement.dataset.theme =
        theme === "system" ? (media.matches ? "dark" : "light") : theme);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme, loaded]);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("ideadock:letter-spacing", letterSpacing);
    } catch {}
  }, [letterSpacing, loaded]);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("ideadock:view", view);
    } catch {}
  }, [view, loaded]);
  useEffect(() => {
    // "/" is free in every browser; Ctrl+K and Ctrl+N stay with the browser.
    const slash = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        e.key !== "/" ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        target.isContentEditable ||
        target.closest("input,textarea,select") ||
        document.querySelector('[role="dialog"]') ||
        !searchRef.current
      )
        return;
      e.preventDefault();
      searchRef.current.focus();
      searchRef.current.select();
    };
    window.addEventListener("keydown", slash);
    return () => window.removeEventListener("keydown", slash);
  }, []);
  useEffect(() => {
    const pop = () => {
      const id = new URLSearchParams(location.hash.slice(1)).get("idea");
      setSelected(id);
    };
    pop();
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.isContentEditable ||
        target.closest("input,textarea,select,[contenteditable=true]")
      )
        return;
      if (
        !settings &&
        !zoom &&
        !mobileNav &&
        !target.closest(
          ".explorer-list,.folder-tree,.explorer-context,.explorer-actions",
        )
      )
        return;
      if (e.key === "Escape") {
        if (zoom) {
          setZoom(null);
          return;
        }
        if (settings) {
          setSettings(false);
          return;
        }
        if (mobileNav) {
          setMobileNav(false);
          return;
        }
        setSelected(null);
        history.replaceState(null, "", location.pathname);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [settings, zoom, mobileNav]);
  function open(idea: Idea) {
    setSelected(idea.id);
    setLayout((prev) => ({ ...prev, right: true }));
    history.pushState(null, "", `#idea=${idea.id}`);
  }
  function clearDetail() {
    setSelected(null);
    setLayout((prev) => (prev.right ? { ...prev, right: false } : prev));
    history.replaceState(null, "", location.pathname);
  }
  function close() {
    explorer.clear();
  }
  function add() {
    const idea = store.create("제목 없는 아이디어");
    if (idea) {
      setSearch("");
      setTag("");
      setFilter("all");
      if (explorer.folderId) update({ ...idea, folder_id: explorer.folderId });
      explorer.selectCreated(idea);
      setFocusTitle(idea.id);
      setMobileNav(false);
    }
  }
  function resize(side: "left" | "right", start: number, initial: number) {
    const move = (e: PointerEvent) =>
      setLayout((prev) => ({
        ...prev,
        [`${side}Width`]: Math.max(
          side === "left" ? 180 : 340,
          Math.min(
            side === "left" ? 320 : 680,
            initial + (side === "left" ? e.clientX - start : start - e.clientX),
          ),
        ),
      }));
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      document.body.style.cursor = "";
    };
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
  }
  function separator(side: "left" | "right") {
    return (
      <div
        className={`resize-handle ${side}`}
        role="separator"
        aria-label={side === "left" ? "탐색 패널 너비" : "상세 패널 너비"}
        aria-orientation="vertical"
        aria-valuemin={side === "left" ? 180 : 340}
        aria-valuemax={side === "left" ? 320 : 680}
        aria-valuenow={side === "left" ? layout.leftWidth : layout.rightWidth}
        tabIndex={0}
        onPointerDown={(e) => {
          e.preventDefault();
          resize(
            side,
            e.clientX,
            side === "left" ? layout.leftWidth : layout.rightWidth,
          );
        }}
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            setLayout((prev) => ({
              ...prev,
              [`${side}Width`]: Math.max(
                side === "left" ? 180 : 340,
                Math.min(
                  side === "left" ? 320 : 680,
                  (side === "left" ? prev.leftWidth : prev.rightWidth) +
                    (e.key === "ArrowRight" ? 1 : -1) *
                      (side === "left" ? 20 : -20),
                ),
              ),
            }));
          }
        }}
      />
    );
  }
  async function login(switchAccount = false) {
    try {
      if (store.backend === "drive")
        await store.login(
          !store.demo && folderStore.pendingCount > 0,
          switchAccount,
        );
      else await store.login();
    } catch (error) {
      store.setError(error instanceof Error ? error.message : String(error));
    }
  }
  async function backup() {
    try {
      if (!folderStore.ready) throw new Error("폴더를 불러온 후 백업하세요.");
      if (!ideas.length && !folderStore.folders.length) {
        downloadJson({ ideas: [] }, "ideadock-empty-backup.json");
        return;
      }
      const owner = store.demo ? "demo" : `${store.backend}:${store.user?.id}`;
      const result = await prepareBackup(
        [
          {
            id: owner,
            label: "현재 작업 공간",
            ideas,
            ...(folderStore.folders.length
              ? { folders: folderStore.folders }
              : {}),
          },
        ],
        readImage,
        dataUrl,
        null,
      );
      downloadJson(result, `ideadock-recovery-${result.id.slice(0, 12)}.json`);
    } catch (error) {
      store.setError(error instanceof Error ? error.message : String(error));
      throw error;
    }
  }
  async function discardDraft(id: string) {
    if (
      await askConfirm({
        title: "내 변경을 버릴까요?",
        body: "이 기기에서 작성한 내용이 사라지고 되돌릴 수 없습니다. 보존하려면 취소한 뒤 복사본을 만드세요.",
        confirmLabel: "내 변경 버리기",
        danger: true,
      })
    )
      await store.resolve(id, false);
  }
  const authenticated = !!store.user || store.demo;
  const reconnect =
    store.backend === "drive" &&
    !!store.user &&
    !store.demo &&
    !store.connected;
  const bulkSelection =
    explorer.selected.size > 1 ||
    (explorer.mobileMulti && explorer.selected.size > 0);
  const hasDetailSelection =
    !!current ||
    (!bulkSelection &&
      explorer.selected.size === 1 &&
      explorer.selectedFolders.length === 1);
  const showDetail = hasDetailSelection && layout.right;
  const waiting =
    store.pendingCount + (store.demo ? 0 : folderStore.pendingCount);
  const saveState = store.demo
    ? {
        tone: "local",
        icon: Monitor,
        label: "체험 모드",
        title: "이 브라우저에만 저장됩니다.",
      }
    : offline
      ? {
          tone: "warn",
          icon: CloudOff,
          label: "오프라인",
          title: "변경 내용은 이 기기에 보관됩니다.",
        }
      : reconnect
        ? {
            tone: "warn",
            icon: CloudOff,
            label: "연결 필요",
            title: "변경 내용은 이 기기에 보관됩니다.",
          }
        : store.error ||
            folderStore.error ||
            store.conflicts.length ||
            folderStore.conflicts.length
          ? {
              tone: "warn",
              icon: CloudOff,
              label: "확인 필요",
              title: "저장되지 않은 변경이 있습니다.",
            }
          : waiting
            ? {
                tone: "busy",
                icon: LoaderCircle,
                label: "저장 중",
                title: "Google Drive에 저장하고 있습니다.",
              }
            : {
                tone: "ok",
                icon: Cloud,
                label: "저장됨",
                title: "모든 변경이 Google Drive에 있습니다.",
              };
  const listTitle = explorer.folderId
    ? (folderStore.folders.find((f) => f.id === explorer.folderId)?.name ??
      "폴더")
    : explorer.folderId === null
      ? "내 아이디어"
      : tag
        ? `# ${tag}`
        : filter === "all"
          ? "아이디어"
          : nav.find((i) => i.id === filter)?.label;
  const shownTags = allTags ? tags : tags.filter((t, i) => i < 10 || t === tag);
  return (
    <div
      className={`app-shell${showDetail ? " detail-open" : ""}`}
      style={
        {
          "--left-width": `${layout.leftWidth}px`,
          "--right-width": `${layout.rightWidth}px`,
          "--user-letter-spacing":
            letterSpacing === "normal" ? "normal" : `${letterSpacing}px`,
        } as React.CSSProperties
      }
    >
      <a className="skip-link" href="#idea-list">
        아이디어 목록으로 건너뛰기
      </a>
      <aside
        hidden={!layout.left && !mobileNav}
        className={`sidebar ${mobileNav ? "mobile-open" : ""}`}
        aria-label="탐색"
      >
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 512 512" aria-hidden="true">
            <rect width="512" height="512" rx="128" />
            <path d="M256 104Q268 190 352 202Q268 214 256 300Q244 214 160 202Q244 190 256 104Z" />
            <rect
              className="dock-bar"
              x="140"
              y="340"
              width="232"
              height="40"
              rx="20"
            />
          </svg>
          <span>IdeaDock</span>
          <button
            className="icon-button sidebar-collapse"
            aria-label="왼쪽 패널 접기"
            onClick={() => {
              setLayout((prev) => ({ ...prev, left: false }));
              setMobileNav(false);
            }}
          >
            <PanelLeftClose size={17} />
          </button>
        </div>
        <button
          className="new-idea"
          disabled={!authenticated || !store.ready || !folderStore.ready}
          onClick={add}
          title={
            !authenticated
              ? "Google 로그인 또는 체험 모드에서 사용할 수 있습니다."
              : undefined
          }
        >
          <Plus size={17} />새 아이디어
        </button>
        <div className="nav-caption">라이브러리</div>
        <nav>
          {nav.map((item) => (
            <button
              key={item.id}
              className={
                filter === item.id && !tag && explorer.folderId === undefined
                  ? "nav-item selected"
                  : "nav-item"
              }
              onClick={() => {
                setFilter(item.id);
                explorer.navigate(undefined);
                setTag("");
                setMobileNav(false);
              }}
            >
              <item.icon size={17} />
              <span>{item.label}</span>
              {authenticated && (
                <small>
                  {item.id === "trash"
                    ? ideas.filter(
                        (i) =>
                          i.deleted_at ||
                          folderTrashed(folderStore.folders, i.folder_id),
                      ).length +
                      folderStore.folders.filter((f) =>
                        folderTrashed(folderStore.folders, f.id),
                      ).length
                    : item.id === "all"
                      ? active.length
                      : item.id === "active"
                        ? active.filter((i) => !i.is_completed).length
                        : item.id === "completed"
                          ? active.filter((i) => i.is_completed).length
                          : active.filter((i) => i.is_pinned).length}
                </small>
              )}
            </button>
          ))}
        </nav>
        {authenticated && <FolderTree e={explorer} />}
        {authenticated && tags.length > 0 && (
          <>
            <div className="nav-caption tags-heading">
              태그 <Hash size={13} />
            </div>
            <div className="sidebar-tags">
              {shownTags.map((t) => (
                <button
                  key={t}
                  className={`nav-item ${tag === t ? "selected" : ""}`}
                  onClick={() => {
                    setTag(t === tag ? "" : t);
                    setFilter("all");
                    explorer.navigate(undefined);
                    setMobileNav(false);
                  }}
                >
                  <span className={`tag-dot ${tagColor(t)}`} />
                  <span>{t}</span>
                  <small>
                    {active.filter((i) => i.tags.includes(t)).length}
                  </small>
                </button>
              ))}
              {tags.length > 10 && (
                <button
                  className="nav-item more-tags"
                  aria-expanded={allTags}
                  onClick={() => setAllTags(!allTags)}
                >
                  {allTags ? "태그 접기" : `태그 ${tags.length}개 모두 보기`}
                </button>
              )}
            </div>
          </>
        )}
        <div className="sidebar-bottom">
          <MigrationPanel
            account={store.backend === "drive" ? store.user?.id : undefined}
            demo={store.demo}
            existing={ideas}
            pending={
              store.pendingCount + (!store.demo ? folderStore.pendingCount : 0)
            }
            onRefresh={async () => {
              await folderStore.refresh();
              await (store.backend === "drive"
                ? store.refresh()
                : store.flush());
            }}
            onBackup={backup}
            wordImport={
              <WordImportPanel
                account={store.backend === "drive" ? store.user?.id : undefined}
                ideas={ideas}
                folders={folderStore.folders}
                pending={store.pendingCount + folderStore.pendingCount}
                onRefresh={async () => {
                  await folderStore.refresh();
                  if (store.backend === "drive") await store.refresh();
                }}
              />
            }
          />
          <button
            className="account"
            aria-label="작업 공간 설정"
            onClick={() => setSettings(true)}
          >
            <Settings2 size={16} />
            계정 및 설정
          </button>
        </div>
      </aside>
      {layout.left && separator("left")}
      {mobileNav && (
        <button
          className="nav-scrim"
          aria-label="탐색 닫기"
          onClick={() => setMobileNav(false)}
        />
      )}
      <main className="main-panel" id="idea-list">
        <header className="topbar">
          <button
            className="icon-button menu-toggle"
            aria-label="탐색 패널 열기"
            onClick={() => {
              setLayout((prev) => ({ ...prev, left: true }));
              setMobileNav(true);
            }}
          >
            <Menu size={18} />
          </button>
          {authenticated ? (
            <div className="search-box" role="search">
              <Search size={16} aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                aria-label="아이디어 검색"
                placeholder={
                  filter === "all" && !tag && explorer.folderId === undefined
                    ? "제목, 본문, 태그 검색"
                    : `${listTitle}에서 검색`
                }
                title="단축키 /"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "Escape") {
                    e.preventDefault();
                    if (search) setSearch("");
                    else e.currentTarget.blur();
                  } else if (e.key === "ArrowDown") {
                    e.preventDefault();
                    document
                      .querySelector<HTMLElement>(
                        "[data-item-id] > .idea-summary",
                      )
                      ?.focus();
                  }
                }}
              />
              {search && (
                <button
                  className="icon-button"
                  aria-label="검색어 지우기"
                  onClick={() => {
                    setSearch("");
                    searchRef.current?.focus();
                  }}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          ) : (
            <span />
          )}
          <div className="topbar-actions">
            {authenticated && (
              <span
                className={`save-state ${saveState.tone}`}
                title={saveState.title}
              >
                <saveState.icon
                  size={14}
                  aria-hidden="true"
                  className={saveState.tone === "busy" ? "spin" : undefined}
                />
                <span>{saveState.label}</span>
              </span>
            )}
            {hasDetailSelection && (
              <button
                className="icon-button"
                aria-label="오른쪽 패널 열기 또는 접기"
                onClick={() =>
                  setLayout((prev) => ({ ...prev, right: !prev.right }))
                }
              >
                {showDetail ? (
                  <PanelRightClose size={17} />
                ) : (
                  <PanelRightOpen size={17} />
                )}
              </button>
            )}
          </div>
        </header>
        <div className="main-content">
          {authenticated && (
            <div className="list-header">
              <div className="list-title-row">
                <h1>{listTitle}</h1>
                <span className="list-count">
                  {query
                    ? `검색 결과 ${explorer.order.length}개`
                    : `${explorer.order.length}개`}
                </span>
                <label className="sort-field">
                  <ArrowDownUp size={14} />
                  <select
                    aria-label="아이디어 정렬"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="updated">최근 수정순</option>
                    <option value="created">최근 생성순</option>
                    <option value="oldest">오래된순</option>
                    <option value="title">제목순</option>
                  </select>
                </label>
                <div
                  className="view-toggle"
                  role="group"
                  aria-label="보기 방식"
                >
                  <button
                    aria-label="목록으로 보기"
                    title="목록으로 보기"
                    aria-pressed={view === "list"}
                    onClick={() => setView("list")}
                  >
                    <List size={15} />
                  </button>
                  <button
                    aria-label="카드로 보기"
                    title="카드로 보기"
                    aria-pressed={view === "grid"}
                    onClick={() => setView("grid")}
                  >
                    <LayoutGrid size={15} />
                  </button>
                </div>
              </div>
              {filter !== "trash" && store.ready && folderStore.ready && (
                <form
                  className="quick-create"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const title = quickTitle.trim();
                    if (!title) return;
                    const created = store.create(title);
                    if (!created) return;
                    if (explorer.folderId)
                      update({ ...created, folder_id: explorer.folderId });
                    setFilter("all");
                    setTag("");
                    setSearch("");
                    setQuickTitle("");
                  }}
                >
                  <input
                    aria-label="아이디어 빠른 추가"
                    placeholder="떠오른 아이디어를 바로 적어보세요…"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    maxLength={300}
                  />
                  <button
                    className="primary"
                    type="submit"
                    disabled={!quickTitle.trim()}
                  >
                    <Plus size={15} /> 추가
                  </button>
                </form>
              )}
              <div className="list-path-row">
                <ExplorerBreadcrumb e={explorer} />
                <div className="explorer-toolbar">
                  <button onClick={() => explorer.createFolder()}>
                    새 폴더
                  </button>
                  <button
                    onClick={() => {
                      explorer.setMobileMulti(!explorer.mobileMulti);
                    }}
                    aria-pressed={explorer.mobileMulti}
                  >
                    다중 선택
                  </button>
                  {explorer.lingering.size > 0 && (
                    <button
                      onClick={() => explorer.releaseOrder()}
                      title="방금 완료 상태를 바꾼 항목을 이 목록의 조건에 맞게 정리합니다."
                    >
                      목록 정리 ({explorer.lingering.size})
                    </button>
                  )}
                  {explorer.selected.size > 0 && (
                    <span role="status">{explorer.selected.size}개 선택됨</span>
                  )}
                </div>
              </div>
            </div>
          )}
          {!authenticated && store.ready && (
            <section className="welcome">
              <svg
                className="brand-mark"
                viewBox="0 0 512 512"
                aria-hidden="true"
              >
                <rect width="512" height="512" rx="128" />
                <path d="M256 104Q268 190 352 202Q268 214 256 300Q244 214 160 202Q244 190 256 104Z" />
                <rect
                  className="dock-bar"
                  x="140"
                  y="340"
                  width="232"
                  height="40"
                  rx="20"
                />
              </svg>
              <h1>떠오른 생각을 놓치지 않고, 끝까지 완성하세요</h1>
              <p>Google Drive에 연결하여 아이디어를 동기화하세요.</p>
              <div className="welcome-actions">
                <button className="primary" onClick={() => login()}>
                  Google로 시작하기
                </button>
                <button
                  className="secondary"
                  title="체험 데이터는 이 브라우저에만 보관되며 Google Drive에 동기화되지 않습니다."
                  onClick={() => {
                    store.startDemo();
                    setDemoNotice(true);
                  }}
                >
                  체험 모드 열기
                </button>
              </div>
              <ul className="welcome-points">
                <li>
                  <Lightbulb size={18} aria-hidden="true" />
                  <strong>한 줄로 기록</strong>
                  <span>제목만 적고 Enter. 내용은 나중에 채워도 됩니다.</span>
                </li>
                <li>
                  <FolderClosed size={18} aria-hidden="true" />
                  <strong>폴더와 태그로 정리</strong>
                  <span>이미지와 링크까지 한곳에 모아 검색합니다.</span>
                </li>
                <li>
                  <Check size={18} aria-hidden="true" />
                  <strong>개선하며 완성</strong>
                  <span>
                    할 일과 버전을 남기고, 구현하면 완료로 표시합니다.
                  </span>
                </li>
              </ul>
            </section>
          )}
          <div className="sync-alerts">
            {store.demo && demoNotice && (
              <div className="sync-notice demo-notice" role="status">
                <span>
                  체험 데이터는 이 브라우저에만 보관되며 Google Drive에
                  동기화되지 않습니다.
                </span>
                <button
                  className="icon-button"
                  aria-label="체험 데이터 안내 닫기"
                  onClick={() => setDemoNotice(false)}
                >
                  <X size={15} />
                </button>
              </div>
            )}
            {offline && (
              <div className="sync-notice" role="status">
                오프라인입니다. 연결이 복구되면 동기화를 재시도합니다.
              </div>
            )}
            {reconnect && (
              <div className="sync-notice reconnect-notice" role="status">
                <span>
                  Google Drive 연결이 필요합니다. 변경 내용은 이 기기에
                  보관됩니다.
                </span>
                <button onClick={() => login()}>Drive 다시 연결</button>
              </div>
            )}
            {authenticated && !store.demo && store.pendingCount > 0 && (
              <div className="sync-notice" role="status">
                Drive에 저장되지 않은 변경 사항 {store.pendingCount}개
              </div>
            )}
            {/확인 필요|재시도|대기 중/.test(store.status) &&
              !store.error &&
              !reconnect && (
                <div className="sync-notice" role="status">
                  {store.status}
                </div>
              )}
            {store.error && (
              <div className="error-banner" role="alert">
                <span>{store.error}</span>
                <button onClick={() => void store.flush()}>저장 재시도</button>
                <button
                  aria-label="오류 알림 닫기"
                  onClick={() => store.setError("")}
                >
                  <X size={15} />
                </button>
              </div>
            )}
            {store.conflicts.map((id) => (
              <div className="conflict" key={id} role="alert">
                <strong>
                  {ideas.find((i) => i.id === id)?.title} · 동시 편집 충돌
                </strong>
                <p>
                  서버의 변경 내용과 내 초안을 모두 보존하려면 복사본을
                  만드세요.
                </p>
                <button onClick={() => void store.resolve(id, true)}>
                  내 초안을 복사하고 서버 버전 불러오기
                </button>
                <button onClick={() => void discardDraft(id)}>
                  서버 버전 사용 · 내 변경 버리기
                </button>
              </div>
            ))}
          </div>
          {authenticated && (
            <>
              {folderStore.error && (
                <div className="error-banner" role="alert">
                  {folderStore.error}
                  <button onClick={() => void folderStore.flush()}>
                    폴더 저장 재시도
                  </button>
                </div>
              )}
              {!store.demo && folderStore.pendingCount > 0 && (
                <p role="status">
                  미저장 폴더 변경 {folderStore.pendingCount}개
                </p>
              )}
              {folderStore.conflicts.map((id) => (
                <div className="conflict" key={id} role="alert">
                  폴더 충돌 ·{" "}
                  {folderStore.folders.find((f) => f.id === id)?.name ?? id}
                  <button
                    onClick={() =>
                      void folderStore
                        .resolve(id)
                        .catch((e) => store.setError(String(e)))
                    }
                  >
                    폴더 버전을 보존하고 루트로 복구
                  </button>
                </div>
              ))}
              {!store.ready || !folderStore.ready ? (
                <div className="empty">작업 공간을 불러오는 중…</div>
              ) : (
                <>
                  <ExplorerList
                    e={explorer}
                    update={update}
                    view={view}
                    onSearchAll={() => {
                      setFilter("all");
                      setTag("");
                      explorer.navigate(undefined);
                    }}
                  />
                  {(explorer.selected.size > 1 ||
                    explorer.selectedFolders.length > 0 ||
                    (explorer.mobileMulti && explorer.selected.size > 0)) && (
                    <div className="mobile-selection-actions">
                      <ExplorerActions e={explorer} />
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </main>
      {showDetail && separator("right")}
      {showDetail && (
        <aside
          className={`detail-panel ${current || explorer.selected.size ? "has-selection" : ""}`}
          aria-label="아이디어 상세"
        >
          <header className="detail-header">
            <button
              className="icon-button mobile-back"
              aria-label="목록으로 돌아가기"
              onClick={close}
            >
              <ArrowLeft size={18} />
            </button>
            <span>
              {current ? <FolderClosed size={14} /> : <FileText size={14} />}
              <span className="detail-path">
                {current
                  ? [
                      "내 아이디어",
                      ...folderPath(
                        folderStore.folders,
                        current.folder_id ?? null,
                      ).map((f) => f.name),
                    ].join(" / ")
                  : "선택 항목"}
              </span>
            </span>
            <button
              className="icon-button"
              aria-label="상세 패널 닫기"
              onClick={() => {
                close();
                setLayout((prev) => ({ ...prev, right: false }));
              }}
            >
              <X size={18} />
            </button>
          </header>
          {explorer.selected.size > 1 ||
          (explorer.selected.size > 0 && !current) ? (
            <ExplorerActions e={explorer} />
          ) : current ? (
            <Detail
              key={current.id}
              idea={current}
              onChange={update}
              demo={store.demo}
              drive={store.backend === "drive" && !store.demo}
              onError={store.setError}
              onZoom={setZoom}
              focusTitle={focusTitle === current.id}
              inheritedTrash={folderTrashed(
                folderStore.folders,
                current.folder_id,
              )}
              onRestore={() =>
                explorer.bulk("restore", new Set([`i:${current.id}`]), true)
              }
            />
          ) : authenticated ? (
            <div className="detail-placeholder">
              <h2>선택한 아이디어 없음</h2>
            </div>
          ) : null}
        </aside>
      )}
      {settings && (
        <div className="modal-backdrop" onClick={() => setSettings(false)}>
          <section
            ref={settingsRef}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-title">
              <h2 id="settings-title">작업 공간 설정</h2>
              <button aria-label="설정 닫기" onClick={() => setSettings(false)}>
                <X size={19} />
              </button>
            </div>
            <p>화면 테마</p>
            <div className="theme-options">
              {[
                { id: "light", label: "라이트", icon: Sun },
                { id: "dark", label: "다크", icon: Moon },
                { id: "system", label: "시스템", icon: Monitor },
              ].map((t) => (
                <button
                  key={t.id}
                  className={theme === t.id ? "selected" : ""}
                  onClick={() => setTheme(t.id)}
                >
                  <t.icon size={18} />
                  {t.label}
                </button>
              ))}
            </div>
            <p>글자 간격</p>
            <div className="theme-options spacing-options">
              {[
                { id: "-0.3", label: "좁게" },
                { id: "normal", label: "기본" },
                { id: "0.5", label: "넓게" },
              ].map((option) => (
                <button
                  key={option.id}
                  className={letterSpacing === option.id ? "selected" : ""}
                  onClick={() => setLetterSpacing(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p>단축키</p>
            <dl className="shortcuts">
              <div>
                <dt>
                  <kbd>/</kbd>
                </dt>
                <dd>검색</dd>
              </div>
              <div>
                <dt>
                  <kbd>↑</kbd> <kbd>↓</kbd>
                </dt>
                <dd>
                  목록 이동, <kbd>Enter</kbd>로 열기
                </dd>
              </div>
              <div>
                <dt>
                  <kbd>Ctrl</kbd> <kbd>A</kbd>
                </dt>
                <dd>목록 전체 선택</dd>
              </div>
              <div>
                <dt>
                  <kbd>Delete</kbd>
                </dt>
                <dd>선택 항목을 휴지통으로</dd>
              </div>
              <div>
                <dt>
                  <kbd>Esc</kbd>
                </dt>
                <dd>선택 해제, 창 닫기</dd>
              </div>
            </dl>
            <p>계정</p>
            <p className="settings-account">
              {store.user?.email ||
                (store.demo
                  ? "체험 데이터는 이 브라우저에만 보관되며 Google Drive에 동기화되지 않습니다."
                  : "로그인되지 않음")}
            </p>
            {!store.user && (
              <button className="primary" onClick={() => login()}>
                Google 로그인
              </button>
            )}
            {store.user && store.backend === "drive" && (
              <>
                <button className="settings-button" onClick={() => login()}>
                  Google Drive 다시 연결
                </button>
                <button className="settings-button" onClick={() => login(true)}>
                  다른 Google 계정으로 전환
                </button>
              </>
            )}
            {store.backend === "drive" && supabase && (
              <button
                className="settings-button"
                onClick={async () => {
                  const result = await supabase?.auth.signInWithOAuth({
                    provider: "google",
                    options: {
                      redirectTo: `${location.origin}${location.pathname}`,
                    },
                  });
                  if (result?.error) store.setError(result.error.message);
                }}
              >
                이전 Supabase 계정 연결 · 데이터 조사용
              </button>
            )}
            <button
              className="settings-button"
              onClick={() => setLayout(defaultLayout)}
            >
              패널 레이아웃 초기화
            </button>
            {authenticated && (
              <button
                className="settings-button"
                onClick={() => {
                  if (!store.demo && folderStore.pendingCount) {
                    store.setError(
                      "미저장 폴더 변경이 있습니다. 다시 연결하여 동기화하거나 백업한 후 로그아웃하세요.",
                    );
                    return;
                  }
                  void store.signOut();
                  setSettings(false);
                }}
              >
                <LogOut size={15} />
                {store.demo ? "체험 모드 나가기" : "로그아웃"}
              </button>
            )}
          </section>
        </div>
      )}
      {zoom && (
        <div
          ref={zoomRef}
          className="image-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="이미지 확대"
          onClick={() => setZoom(null)}
        >
          <button aria-label="이미지 확대 닫기" onClick={() => setZoom(null)}>
            <X />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="첨부 이미지 확대" />
        </div>
      )}
      <Dialogs />
    </div>
  );
}

function Detail({
  idea,
  onChange,
  demo,
  drive,
  onError,
  onZoom,
  focusTitle,
  inheritedTrash,
  onRestore,
}: {
  idea: Idea;
  onChange: (idea: Idea) => void;
  demo: boolean;
  drive: boolean;
  onError: (text: string) => void;
  onZoom: (url: string) => void;
  focusTitle: boolean;
  inheritedTrash: boolean;
  onRestore: () => void;
}) {
  const titleRef = useRef<HTMLTextAreaElement>(null);
  // The title is one line high when it is short and grows with its text, also
  // when the panel is resized and the text wraps differently.
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    if (el.parentElement) observer.observe(el.parentElement);
    return () => observer.disconnect();
  }, [idea.title]);
  useEffect(() => {
    if (focusTitle) {
      titleRef.current?.focus();
      titleRef.current?.select();
    }
  }, [focusTitle]);
  const latest = useRef(idea);
  latest.current = idea;
  const [mode, setMode] = useState<
    "body" | "improvements" | "versions" | "links"
  >("body");
  const [quickLink, setQuickLink] = useState("");
  const quickLinkRef = useRef<HTMLInputElement>(null);
  const [tagText, setTagText] = useState(""),
    [tagOpen, setTagOpen] = useState(false),
    [linkOpen, setLinkOpen] = useState(false),
    [link, setLink] = useState<IdeaLink>({
      id: "",
      label: "",
      url: "",
      type: "website",
    }),
    [uploading, setUploading] = useState(false),
    [urls, setUrls] = useState<Record<string, string>>({});
  const fileInput = useRef<HTMLInputElement>(null);
  const tagCancel = useRef(false);
  function patch(changes: Partial<Idea>) {
    const next = { ...latest.current, ...changes };
    latest.current = next;
    onChange(next);
  }
  useEffect(() => {
    let live = true;
    const allocated: string[] = [];
    async function load() {
      const next: Record<string, string> = {};
      for (const image of idea.images) {
        if (demo) {
          next[image.id] = image.storage_path;
          continue;
        }
        try {
          const url = await imageUrl(image.storage_path);
          allocated.push(url);
          if (live) next[image.id] = url;
          else URL.revokeObjectURL(url);
        } catch (error) {
          if (live)
            onError(error instanceof Error ? error.message : String(error));
        }
      }
      if (live) setUrls(next);
    }
    void load();
    const interval = setInterval(() => void load(), 3000000);
    return () => {
      live = false;
      clearInterval(interval);
      allocated.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [idea.images, demo, onError]);
  async function files(files: File[]) {
    if (uploading) return [];
    setUploading(true);
    const attached: IdeaImage[] = [];
    try {
      for (const file of files) {
        validateImage(file);
        if (latest.current.images.length >= 12)
          throw new Error(
            "아이디어 하나에 이미지는 최대 12장까지 첨부할 수 있습니다.",
          );
        const id = crypto.randomUUID();
        let path: string;
        if (demo) {
          if (file.size > 1024 * 1024)
            throw new Error(
              "체험 모드의 이미지는 1MB까지 지원합니다. 실제 계정에서는 5MB까지 가능합니다.",
            );
          path = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () =>
              reject(new Error("이미지를 읽지 못했습니다."));
            reader.readAsDataURL(file);
          });
        } else if (drive) {
          path = await uploadDriveImage(file);
        } else {
          if (!supabase) throw new Error("클라우드 연결이 필요합니다.");
          path = `${idea.user_id}/${idea.id}/${id}`;
          const result = await supabase.storage
            .from("idea-images")
            .upload(path, file, { contentType: file.type, upsert: false });
          if (result.error) throw result.error;
        }
        const image: IdeaImage = {
          id,
          storage_path: path,
          original_filename: file.name,
        };
        const next = {
          ...latest.current,
          images: [...latest.current.images, image],
        };
        latest.current = next;
        onChange(next);
        attached.push(image);
      }
    } catch (error) {
      onError(
        error instanceof Error
          ? error.message
          : "이미지 업로드에 실패했습니다.",
      );
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
    return attached;
  }
  function addTag() {
    const name = tagText.trim().replace(/^#/, "").trim();
    if (name && !latest.current.tags.includes(name)) {
      if (name.length > 50) {
        onError("태그는 50자 이하로 입력해 주세요.");
        return;
      }
      patch({ tags: [...latest.current.tags, name] });
    }
    setTagText("");
  }
  async function renameTag(old: string) {
    const name = await askText({
      title: "태그 이름 변경",
      label: "태그 이름",
      value: old,
      confirmLabel: "변경",
    });
    if (!name || name === old) return;
    if (name.length > 50) {
      onError("태그는 50자 이하로 입력해 주세요.");
      return;
    }
    patch({
      tags: Array.from(
        new Set(latest.current.tags.map((t) => (t === old ? name : t))),
      ),
    });
  }
  function saveQuickLink() {
    const url = normalizeIdeaUrl(quickLink);
    if (!url) {
      onError("올바른 웹사이트 주소를 입력해 주세요.");
      return;
    }
    if (latest.current.links.some((item) => item.url === url)) {
      onError("이미 등록된 링크입니다.");
      return;
    }
    const type = inferLinkType(url);
    const host = new URL(url).hostname;
    const label =
      type === "github"
        ? "GitHub"
        : host.endsWith(".github.io")
          ? "GitHub Pages"
          : host.replace(/^www\./, "");
    patch({
      links: [
        ...latest.current.links,
        { id: crypto.randomUUID(), url, label, type },
      ],
    });
    setQuickLink("");
    quickLinkRef.current?.focus();
  }
  function saveLink() {
    const url = normalizeIdeaUrl(link.url);
    if (!url) {
      onError("올바른 HTTP 또는 HTTPS 주소를 입력해 주세요.");
      return;
    }
    const value = {
      ...link,
      url,
      id: link.id || crypto.randomUUID(),
      label:
        link.label.trim() || (link.type === "github" ? "GitHub" : "웹사이트"),
    };
    patch({
      links: latest.current.links.some((l) => l.id === value.id)
        ? latest.current.links.map((l) => (l.id === value.id ? value : l))
        : [...latest.current.links, value],
    });
    setLinkOpen(false);
  }
  return (
    <div className="detail-scroll">
      <div className="detail-top-meta">
        <label className={`completion-pill ${idea.is_completed ? "done" : ""}`}>
          <input
            type="checkbox"
            aria-label="상세 아이디어 완료"
            checked={idea.is_completed}
            onChange={(e) => patch({ is_completed: e.target.checked })}
          />
          {idea.is_completed ? "구현 완료" : "아이디어 단계"}
        </label>
        <div>
          <button
            className={`icon-button ${idea.is_pinned ? "pinned" : ""}`}
            aria-label="현재 아이디어 고정"
            onClick={() => patch({ is_pinned: !idea.is_pinned })}
          >
            <Pin size={16} />
          </button>
          <button
            className="icon-button"
            aria-label={
              idea.deleted_at || inheritedTrash
                ? "현재 아이디어 복원"
                : "현재 아이디어 휴지통으로 이동"
            }
            onClick={() => {
              if (idea.deleted_at || inheritedTrash) onRestore();
              else patch({ deleted_at: new Date().toISOString() });
            }}
          >
            {idea.deleted_at || inheritedTrash ? (
              <RotateCcw size={16} />
            ) : (
              <Trash2 size={16} />
            )}
          </button>
        </div>
      </div>
      <nav className="detail-tabs" aria-label="아이디어 작업 전환">
        {[
          { id: "body", label: "본문" },
          {
            id: "improvements",
            label: "개선",
            count: (idea.improvements ?? []).filter((n) => !n.is_done).length,
          },
          {
            id: "versions",
            label: "버전",
            count: idea.checkpoints?.length ?? 0,
          },
          { id: "links", label: "링크", count: idea.links.length },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={mode === item.id ? "page" : undefined}
            className={mode === item.id ? "active" : ""}
            onClick={() => setMode(item.id as typeof mode)}
          >
            {item.label}
            {!!item.count && <small>{item.count}</small>}
          </button>
        ))}
      </nav>
      <textarea
        ref={titleRef}
        className="detail-title"
        aria-label="아이디어 제목 편집"
        value={idea.title}
        rows={1}
        onChange={(e) => patch({ title: e.target.value })}
        onBlur={() => {
          if (!latest.current.title.trim())
            patch({ title: "제목 없는 아이디어" });
        }}
      />
      <section
        className="memo-section"
        aria-label="아이디어 본문"
        hidden={mode !== "body"}
      >
        <Editor
          content={idea.content}
          onChange={(content, plain_text) => patch({ content, plain_text })}
          onFiles={files}
          onZoom={onZoom}
          onError={onError}
        />
      </section>
      {(mode === "improvements" || mode === "versions") && (
        <IdeaWorkflow idea={idea} mode={mode} onChange={patch} />
      )}
      <section className="detail-section" hidden={mode !== "body"}>
        <div className="section-label">
          <Hash size={14} />
          태그
        </div>
        <div className="editable-tags">
          {idea.tags.map((t) => (
            <span className={`tag-chip ${tagColor(t)}`} key={t}>
              <button
                title="태그 이름 변경"
                aria-label={`${t} 태그 이름 변경`}
                onClick={() => void renameTag(t)}
              >
                {t}
              </button>
              <button
                aria-label={`${t} 태그 삭제`}
                onClick={() =>
                  patch({ tags: idea.tags.filter((tag) => tag !== t) })
                }
              >
                <X size={11} />
              </button>
            </span>
          ))}
          {tagOpen ? (
            <input
              autoFocus
              aria-label="태그 추가"
              value={tagText}
              placeholder="태그 이름"
              onChange={(e) => setTagText(e.target.value)}
              onBlur={() => {
                if (!tagCancel.current) addTag();
                tagCancel.current = false;
                setTagOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  tagCancel.current = true;
                  setTagText("");
                  e.currentTarget.blur();
                }
              }}
            />
          ) : (
            <button
              className="tag-add"
              aria-label="태그 추가"
              onClick={() => setTagOpen(true)}
            >
              <Plus size={12} />
              태그 추가
            </button>
          )}
        </div>
      </section>
      <section
        className="detail-section"
        hidden={mode !== "body" && mode !== "links"}
      >
        <div className="section-label">
          <ExternalLink size={14} />
          <button
            className="link-heading-button"
            onClick={() => quickLinkRef.current?.focus()}
          >
            관련 링크
          </button>
          <button
            aria-label="관련 링크 추가"
            onClick={() => {
              setLink({ id: "", label: "", url: "", type: "website" });
              setLinkOpen(true);
            }}
          >
            <Plus size={15} />
          </button>
        </div>
        {(mode === "body" || mode === "links") && (
          <form
            className="workflow-input"
            onSubmit={(e) => {
              e.preventDefault();
              saveQuickLink();
            }}
          >
            <input
              autoFocus={mode === "links"}
              ref={quickLinkRef}
              aria-label="관련 링크 빠른 추가"
              placeholder="주소를 붙여넣으세요…"
              value={quickLink}
              onChange={(e) => setQuickLink(e.target.value)}
            />
            <button
              className="primary"
              type="submit"
              disabled={!quickLink.trim()}
              aria-label="링크 빠른 저장"
            >
              <Plus size={16} />
            </button>
          </form>
        )}
        {idea.links.map((l) => (
          <div className="link-row" key={l.id}>
            {l.type === "github" ? (
              <GitBranch size={17} />
            ) : (
              <ExternalLink size={17} />
            )}
            <a href={l.url} target="_blank" rel="noopener noreferrer">
              <strong>{l.label}</strong>
              <small>{l.url}</small>
            </a>
            <button
              aria-label={`${l.label} URL 복사`}
              onClick={() =>
                navigator.clipboard
                  .writeText(l.url)
                  .catch(() =>
                    onError(
                      "URL을 복사하지 못했습니다. 주소를 직접 복사해 주세요.",
                    ),
                  )
              }
            >
              <Copy size={13} />
            </button>
            <button
              aria-label={`${l.label} 링크 편집`}
              onClick={() => {
                setLink(l);
                setLinkOpen(true);
              }}
            >
              <Settings2 size={13} />
            </button>
            <button
              aria-label={`${l.label} 링크 삭제`}
              onClick={() =>
                patch({ links: idea.links.filter((x) => x.id !== l.id) })
              }
            >
              <X size={13} />
            </button>
          </div>
        ))}
        {linkOpen && (
          <form
            className="link-form"
            onSubmit={(e) => {
              e.preventDefault();
              saveLink();
            }}
          >
            <select
              aria-label="링크 종류"
              value={link.type}
              onChange={(e) =>
                setLink({ ...link, type: e.target.value as IdeaLink["type"] })
              }
            >
              <option value="website">웹사이트</option>
              <option value="github">GitHub</option>
            </select>
            <input
              autoFocus
              aria-label="링크 이름"
              placeholder="링크 이름"
              value={link.label}
              onChange={(e) => setLink({ ...link, label: e.target.value })}
            />
            <input
              aria-label="링크 URL"
              placeholder="https://"
              value={link.url}
              onChange={(e) => setLink({ ...link, url: e.target.value })}
            />
            <div>
              <button className="primary" type="submit">
                링크 저장
              </button>
              <button type="button" onClick={() => setLinkOpen(false)}>
                취소
              </button>
            </div>
          </form>
        )}
      </section>
      <div className="detail-dates" aria-label="생성·수정 날짜">
        <span>만든 날 {date(idea.created_at)}</span>
        <span>수정 {date(idea.updated_at)}</span>
        {idea.plain_text.trim() && (
          <span>{idea.plain_text.trim().length.toLocaleString("ko-KR")}자</span>
        )}
      </div>
      <section className="detail-section" hidden={mode !== "body"}>
        <div className="section-label">
          <ImagePlus size={14} />
          참고 이미지 <small>{idea.images.length}/12</small>
          <button
            aria-label="이미지 첨부"
            disabled={uploading}
            onClick={() => fileInput.current?.click()}
          >
            {uploading ? (
              <LoaderCircle className="spin" size={15} />
            ) : (
              <Plus size={15} />
            )}
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => void files(Array.from(e.target.files || []))}
        />
        <div className="image-grid">
          {idea.images.map((image) => (
            <div key={image.id}>
              {urls[image.id] ? (
                <button onClick={() => onZoom(urls[image.id])}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={urls[image.id]} alt={image.original_filename} />
                </button>
              ) : (
                <span>이미지 준비 중</span>
              )}
              <button
                className="image-remove"
                aria-label={`${image.original_filename} 이미지 삭제`}
                onClick={() =>
                  patch({
                    images: idea.images.filter((i) => i.id !== image.id),
                    content: removeImageContent(idea.content, image.id),
                  })
                }
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
        <button
          className="upload-area"
          disabled={uploading}
          onClick={() => fileInput.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void files(Array.from(e.dataTransfer.files));
          }}
        >
          <ImagePlus size={21} />
          <span>
            {uploading
              ? "이미지 업로드 중…"
              : "이미지를 끌어 놓거나 클릭해 첨부"}
          </span>
          <small>본문에 붙여넣기도 가능 · 최대 5MB</small>
        </button>
      </section>
    </div>
  );
}
