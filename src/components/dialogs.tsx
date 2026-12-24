"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import { useDialogFocus } from "@/lib/use-dialog-focus";

// In-app replacements for window.prompt/confirm plus short notices with undo.
// Any module may call these; <Dialogs /> is mounted once by the workspace.
type Ask = {
  id: number;
  title: string;
  body?: string;
  confirmLabel: string;
  danger?: boolean;
  /** Present for a text question; absent for a yes/no question. */
  field?: {
    label: string;
    value: string;
    placeholder?: string;
    optional?: boolean;
  };
  done: (value: string | null) => void;
};
type Toast = {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
};
type State = { ask: Ask | null; toasts: Toast[] };
const initial: State = { ask: null, toasts: [] };
let state = initial;
let nextId = 0;
const listeners = new Set<() => void>();
function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}
function open(ask: Omit<Ask, "id" | "done">) {
  state.ask?.done(null); // a newer question cancels an unanswered one
  return new Promise<string | null>((resolve) =>
    set({
      ask: {
        ...ask,
        id: ++nextId,
        done: (value) => {
          set({ ask: null });
          resolve(value);
        },
      },
    }),
  );
}
/** Resolves to the trimmed text, or null when cancelled. */
export function askText(options: {
  title: string;
  label: string;
  value?: string;
  placeholder?: string;
  confirmLabel?: string;
  body?: string;
  /** Allows confirming an empty answer, for example to remove a link. */
  optional?: boolean;
}) {
  return open({
    title: options.title,
    body: options.body,
    confirmLabel: options.confirmLabel ?? "확인",
    field: {
      label: options.label,
      value: options.value ?? "",
      placeholder: options.placeholder,
      optional: options.optional,
    },
  });
}
export async function askConfirm(options: {
  title: string;
  body?: string;
  confirmLabel: string;
  danger?: boolean;
}) {
  return (await open(options)) !== null;
}
export function toast(message: string, action?: Toast["action"]) {
  const id = ++nextId;
  set({ toasts: [...state.toasts.slice(-2), { id, message, action }] });
  setTimeout(() => dismiss(id), action ? 7000 : 3500);
}
function dismiss(id: number) {
  if (state.toasts.some((t) => t.id === id))
    set({ toasts: state.toasts.filter((t) => t.id !== id) });
}

export default function Dialogs() {
  const { ask, toasts } = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => state,
    () => initial,
  );
  return (
    <>
      {ask && <AskDialog key={ask.id} ask={ask} />}
      <div className="toasts" role="status">
        {toasts.map((t) => (
          <div className="toast" key={t.id}>
            <Check size={15} aria-hidden="true" />
            <span>{t.message}</span>
            {t.action && (
              <button
                className="toast-action"
                onClick={() => {
                  dismiss(t.id);
                  t.action!.run();
                }}
              >
                {t.action.label}
              </button>
            )}
            <button aria-label="알림 닫기" onClick={() => dismiss(t.id)}>
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

function AskDialog({ ask }: { ask: Ask }) {
  const ref = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(ask.field?.value ?? "");
  useDialogFocus(ref, true);
  useEffect(() => {
    input.current?.select();
    // Capture phase: Escape closes only this dialog, not what is behind it.
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      ask.done(null);
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [ask]);
  const blocked = !!ask.field && !ask.field.optional && !value.trim();
  return createPortal(
    <div
      className="modal-backdrop ask-backdrop"
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) ask.done(null);
      }}
    >
      <form
        ref={ref}
        className="modal ask-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-title"
        onKeyDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!blocked) ask.done(value.trim());
        }}
      >
        <h2 id="ask-title">{ask.title}</h2>
        {ask.body && <p>{ask.body}</p>}
        {ask.field && (
          <label>
            {ask.field.label}
            <input
              ref={input}
              value={value}
              placeholder={ask.field.placeholder}
              onChange={(event) => setValue(event.target.value)}
            />
          </label>
        )}
        <div className="ask-actions">
          <button
            className="secondary"
            type="button"
            onClick={() => ask.done(null)}
          >
            취소
          </button>
          <button
            className={ask.danger ? "primary danger" : "primary"}
            type="submit"
            disabled={blocked}
          >
            {ask.confirmLabel}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
