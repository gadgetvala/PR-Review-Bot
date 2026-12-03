const tty = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (text) => (tty ? `[${code}m${text}[0m` : text);

export const dim = paint("2");
export const bold = paint("1");
export const red = paint("31");
export const green = paint("32");
export const yellow = paint("33");
export const cyan = paint("36");

export const say = (message = "") => process.stdout.write(`${message}\n`);
export const warn = (message) => process.stderr.write(`${yellow("!")} ${message}\n`);
export const fail = (message) => process.stderr.write(`${red("x")} ${message}\n`);

/**
 * A step that reports its own duration. Progress goes to stderr so stdout can
 * be piped somewhere useful without the spinner in it.
 */
export async function step(label, work) {
  const started = Date.now();
  if (tty) {
    process.stderr.write(`${dim("·")} ${label}…`);
  }
  try {
    const value = await work();
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    process.stderr.write(
      `${tty ? "\r[K" : ""}${green("✓")} ${label} ${dim(`${seconds}s`)}\n`
    );
    return value;
  } catch (error) {
    process.stderr.write(`${tty ? "\r[K" : ""}${red("✗")} ${label}\n`);
    throw error;
  }
}

// Same buckets as the published review and Telegram: P0/P1 both block the merge.
const SEVERITY_GROUPS = [
  { label: "critical", keys: ["P0", "P1"], color: red },
  { label: "medium", keys: ["P2"], color: yellow },
  { label: "minor", keys: ["P3"], color: dim },
];

/**
 * One line of counts, e.g. "3 defects found: 1 critical · 2 minor". The
 * details live in the published review (or --json); the terminal stays short.
 * `discarded` counts findings the host dropped (duplicates, already raised,
 * malformed), so a quiet run that threw findings away does not look clean.
 */
export function describeFindings(counts, discarded = 0) {
  const groups = SEVERITY_GROUPS.map(({ label, keys, color }) => ({
    label,
    color,
    count: keys.reduce((sum, key) => sum + (counts?.[key] ?? 0), 0),
  })).filter(({ count }) => count > 0);

  const note = discarded > 0 ? ` ${dim(`(${discarded} discarded)`)}` : "";
  if (groups.length === 0) {
    return `${green("No defects survived verification.")}${note}`;
  }
  const total = groups.reduce((sum, { count }) => sum + count, 0);
  const parts = groups.map(({ label, color, count }) => color(`${count} ${label}`));
  return `${bold(`${total} ${total === 1 ? "defect" : "defects"} found`)}: ${parts.join(dim(" · "))}${note}`;
}

/** Wall time split into the agent's share and everything around it. */
export function describeTiming({ totalMs, reviewMs }) {
  // Clamp: clock adjustments must not print a negative "setup" time.
  const review = Math.max(0, Math.min(reviewMs, totalMs));
  return [
    `${bold("Completed in")} ${formatDuration(totalMs / 1000)}`,
    dim(`  AI review       ${formatDuration(review / 1000)}`),
    dim(`  Setup & GitHub  ${formatDuration((totalMs - review) / 1000)}`),
  ].join("\n");
}

/** 42 -> "42s", 100 -> "1m 40s", 120 -> "2m", 3725 -> "1h 2m 5s". */
export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts = [h && `${h}h`, m && `${m}m`, (s || total === 0) && `${s}s`].filter(Boolean);
  return parts.join(" ");
}
