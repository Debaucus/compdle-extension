export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export type ButtonVariant =
  | "primary"
  | "hit"
  | "secondary"
  | "ghost"
  | "danger";

export type ButtonSize = "md" | "sm";

const BUTTON_VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "btn-primary",
  hit: "btn-hit",
  secondary: "btn-secondary",
  ghost: "btn-ghost",
  danger: "btn-danger",
};

export function buttonClass(options?: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
}): string {
  const {
    variant = "secondary",
    size = "md",
    block = false,
    className,
  } = options ?? {};
  return cx(
    "btn",
    BUTTON_VARIANT_CLASS[variant],
    size === "sm" && "btn-sm",
    block && "btn-block",
    className,
  );
}

export type CardVariant = "raised" | "flat" | "inset";

const CARD_VARIANT_CLASS: Record<CardVariant, string> = {
  raised: "card",
  flat: "card-flat",
  inset: "inset",
};

export function cardClass(options?: {
  variant?: CardVariant;
  className?: string;
}): string {
  const { variant = "raised", className } = options ?? {};
  return cx(CARD_VARIANT_CLASS[variant], className);
}

export type BadgeVariant =
  | "neutral"
  | "good"
  | "warn"
  | "bad"
  | "brand"
  | "accent"
  | "gold"
  | "silver"
  | "bronze";

const BADGE_VARIANT_CLASS: Record<BadgeVariant, string> = {
  neutral: "",
  good: "badge-good",
  warn: "badge-warn",
  bad: "badge-bad",
  brand: "badge-brand",
  accent: "badge-accent",
  gold: "badge-gold",
  silver: "badge-silver",
  bronze: "badge-bronze",
};

export function badgeClass(options?: {
  variant?: BadgeVariant;
  mono?: boolean;
  className?: string;
}): string {
  const { variant = "neutral", mono = false, className } = options ?? {};
  return cx(
    "badge",
    BADGE_VARIANT_CLASS[variant],
    mono && "font-mono-num",
    className,
  );
}

export type AlertTone = "good" | "warn" | "bad";

const ALERT_TONE_CLASS: Record<AlertTone, string> = {
  good: "alert-good",
  warn: "alert-warn",
  bad: "alert-bad",
};

export function alertClass(options: {
  tone: AlertTone;
  className?: string;
}): string {
  return cx("alert", ALERT_TONE_CLASS[options.tone], options.className);
}

export const segmentedTrackClass =
  "inline-flex items-center rounded-ctl border border-line bg-sunken p-0.5";

export function segmentedOptionClass(
  active: boolean,
  className?: string,
): string {
  return cx(
    "inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition",
    active ? "bg-surface text-ink shadow-xs" : "text-dim hover:text-ink",
    className,
  );
}
