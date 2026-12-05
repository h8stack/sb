import { create } from "zustand";

/// The setup checklist's progress, kept on this computer. "unknown" until the
/// Profiles list first loads: no profiles then means a fresh install
/// ("active"); any profile means the user is past it. Version 2 is the last
/// version to carry the removed welcome/tour fields; a version 1 or 2 record
/// keeps its setup state and drops the rest.
const KEY = "shardx.onboarding";
const VERSION = 2;

export type OnboardingState = "unknown" | "active" | "done";

type Saved = {
  state: OnboardingState;
  proxySkipped: boolean;
};

const DEFAULTS: Saved = { state: "unknown", proxySkipped: false };

/** What is stored, as this version reads it. A broken value decides again. */
function parse(text: string | null): Saved {
  let raw: (Partial<Saved> & { version?: unknown }) | null = null;
  try { raw = JSON.parse(text ?? "null"); } catch { /* broken: decide again */ }
  if (!raw || typeof raw !== "object" || (raw.version !== 1 && raw.version !== VERSION)) return { ...DEFAULTS };
  return {
    state: raw.state === "active" || raw.state === "done" ? raw.state : "unknown",
    proxySkipped: raw.proxySkipped === true,
  };
}

/** Writes the record; false when the storage refuses (blocked, private mode, full). */
function write(r: Saved): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...r }));
    return true;
  } catch {
    return false;
  }
}

/** The stored record, written straight back (a version 1 record leaves as
 *  version 2). `ok` is false when the storage cannot be read or written. */
function load(): Saved & { ok: boolean } {
  let text: string | null;
  try { text = localStorage.getItem(KEY); } catch { return { ...DEFAULTS, ok: false }; }
  const r = parse(text);
  return { ...r, ok: write(r) };
}

const initial = load();

type Actions = {
  /** Only while unknown: the first loaded list decides. */
  decide: (hasProfiles: boolean) => void;
  skipProxy: () => void;
  /** Done, or put away: it never shows again. */
  finish: () => void;
  startProxyStep: () => void;
  /** Ends the proxy step; true when the checklist started it (then go back to it). */
  endProxyStep: () => boolean;
  focusedNext: () => void;
};

export const useOnboarding = create<Saved & Actions & {
  /** Step 1 opened the proxy importer: when it closes, go back to the checklist. In memory only. */
  proxyFromChecklist: boolean;
  /** Put the keyboard on the checklist's next step when it shows. In memory only. */
  focusNext: boolean;
  /** False once a read or a write of the record threw: nothing extra shows then. */
  storageOk: boolean;
}>((set, get) => {
  /** Sets and stores in one go; a write that throws turns `storageOk` off for good. */
  const change = (patch: Partial<Saved>) => {
    const { state, proxySkipped } = { ...get(), ...patch };
    const ok = write({ state, proxySkipped });
    set(ok ? patch : { ...patch, storageOk: false });
  };
  const { ok, ...record } = initial;
  return {
    ...record,
    storageOk: ok,
    proxyFromChecklist: false,
    focusNext: false,
    decide: (hasProfiles) => {
      if (get().state !== "unknown") return;
      change({ state: hasProfiles ? "done" : "active" });
    },
    skipProxy: () => change({ proxySkipped: true }),
    finish: () => change({ state: "done" }),
    startProxyStep: () => set({ proxyFromChecklist: true }),
    endProxyStep: () => {
      const from = get().proxyFromChecklist;
      set({ proxyFromChecklist: false, focusNext: from });
      return from;
    },
    focusedNext: () => set({ focusNext: false }),
  };
});
