/**
 * Terminal loading indicator (braille spinner).
 *
 * Design follows the residue-free model used by full TUI apps:
 * - Every frame erases the whole line (`\x1b[2K`) and redraws it completely,
 *   never relying on new content overwriting old content.
 * - Stopping erases the frame in place and leaves the cursor at a clean line
 *   start, so the caller's completion message replaces the spinner line.
 * - Frames and log output share a single write channel: any logger/external
 *   write first interrupts (erases) the current frame, and the next tick
 *   redraws it below the new output.
 * - Frames are only drawn after a short delay so instant phases never flash.
 */

const FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const FRAME_INTERVAL_MS = 80;
/** Only draw frames when a phase lasts longer than this (avoids flicker). */
const SHOW_DELAY_MS = 300;

const HIDE_CURSOR = "\x1b[?25l";
const SHOW_CURSOR = "\x1b[?25h";
const ERASE_LINE = "\r\x1b[2K";

const ORANGE = "\x1b[38;5;208m";
const DIM = "\x1b[38;5;245m";
const RESET = "\x1b[0m";

export interface LoadingHandle {
  /** True while the animation is running (frames may not be drawn yet during the show delay). */
  readonly active: boolean;
  /** Update the label text; takes effect on the next frame. */
  setLabel(label: string): void;
  /** Stop the animation and erase the current frame. Safe to call multiple times. */
  stop(): void;
}

interface LoadingState {
  label: string;
  frameIndex: number;
  delayTimer: ReturnType<typeof setTimeout> | null;
  frameTimer: ReturnType<typeof setInterval> | null;
  /** A frame line is currently on screen and must be erased before other output. */
  drawn: boolean;
  cursorHidden: boolean;
}

let current: LoadingState | null = null;

let writeStdout: (text: string) => void = (text) => {
  process.stdout.write(text, "utf8");
};

/**
 * Point frame output at the logger's raw write channel. Called by
 * Logger.setRawWrites so frames bypass any stdout wrapper (e.g. the CLI's
 * line-prefixing stream, which buffers frame writes that lack a newline).
 */
export function setLoadingStdoutWrite(write: ((text: string) => void) | null): void {
  writeStdout = write ?? ((text) => {
    process.stdout.write(text, "utf8");
  });
}

function isLoadingEnabled(): boolean {
  if (!process.stdout.isTTY) return false;
  if (process.env.CI) return false;
  if (process.env.ADDFOX_VERBOSE === "1") return false;
  return true;
}

let exitHookRegistered = false;
function ensureExitHook(): void {
  if (exitHookRegistered) return;
  exitHookRegistered = true;
  process.once("exit", () => {
    if (current?.cursorHidden) process.stdout.write(SHOW_CURSOR, "utf8");
  });
}

function renderFrame(state: LoadingState): void {
  const frame = FRAMES[state.frameIndex % FRAMES.length] ?? FRAMES[0];
  let line = `${ORANGE}${frame}${RESET} ${DIM}${state.label}${RESET}`;
  // A frame must never wrap to a second row: ERASE_LINE only clears one row,
  // so a wrapped frame would leave residue. Truncate to the terminal width.
  const maxLen = Math.max(1, (process.stdout.columns || 80) - 1);
  const plain = `${frame} ${state.label}`;
  if (plain.length > maxLen) {
    line = `${ORANGE}${frame}${RESET} ${DIM}${plain.slice(2, maxLen - 1)}…${RESET}`;
  }
  writeStdout(ERASE_LINE + line);
  state.drawn = true;
}

function drawTick(state: LoadingState): void {
  state.frameIndex = (state.frameIndex + 1) % FRAMES.length;
  renderFrame(state);
}

function stopState(state: LoadingState): void {
  if (state.delayTimer !== null) {
    clearTimeout(state.delayTimer);
    state.delayTimer = null;
  }
  if (state.frameTimer !== null) {
    clearInterval(state.frameTimer);
    state.frameTimer = null;
  }
  if (state.drawn) {
    writeStdout(ERASE_LINE);
    state.drawn = false;
  }
  if (state.cursorHidden) {
    writeStdout(SHOW_CURSOR);
    state.cursorHidden = false;
  }
}

/**
 * Erase the current frame (if any) without stopping the animation; the next
 * tick redraws the frame below. Called by the logger and by the CLI's
 * prefix stream before writing, so log lines never interleave with frames.
 */
export function interruptLoading(): void {
  if (current?.drawn) {
    writeStdout(ERASE_LINE);
    current.drawn = false;
  }
}

/**
 * Start a loading animation for a long-running phase.
 *
 * Returns a no-op handle when output is not a TTY, in CI, or in verbose mode
 * (ADDFOX_VERBOSE=1) — callers can use the same code path in all environments.
 */
export function startLoading(label: string): LoadingHandle {
  if (current) {
    stopState(current);
    current = null;
  }
  if (!isLoadingEnabled()) {
    return { active: false, setLabel() {}, stop() {} };
  }

  ensureExitHook();
  const state: LoadingState = {
    label,
    frameIndex: 0,
    delayTimer: null,
    frameTimer: null,
    drawn: false,
    cursorHidden: false,
  };
  current = state;

  state.delayTimer = setTimeout(() => {
    state.delayTimer = null;
    if (current !== state) return;
    writeStdout(HIDE_CURSOR);
    state.cursorHidden = true;
    renderFrame(state);
    state.frameTimer = setInterval(() => drawTick(state), FRAME_INTERVAL_MS);
    if (typeof state.frameTimer.unref === "function") state.frameTimer.unref();
  }, SHOW_DELAY_MS);
  if (typeof state.delayTimer.unref === "function") state.delayTimer.unref();

  return {
    get active() {
      return current === state;
    },
    setLabel(next: string) {
      state.label = next;
    },
    stop() {
      if (current !== state) return;
      stopState(state);
      current = null;
    },
  };
}
