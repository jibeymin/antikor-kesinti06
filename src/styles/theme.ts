/**
 * Beyza & Antikor Ankara — Merkezi Tasarım Tokenları
 * Kullanıcının belirttiği renk paleti ve buton tokenları burada tek kaynak olarak tanımlıdır.
 */
export const theme = {
  buttons: {
    primary: "#00082D",
    primaryHover: "#0D1C4D",
    primaryActive: "#00105C",

    secondary: "transparent",
    secondaryHover: "#15275A",

    text: "#F2F4FF",
    icon: "#B4B4B4",
    border: "#B4B4B4",

    disabled: "#273963",
    disabledText: "#B4B4B4",

    danger: "#E11D48",
    dangerHover: "#BE123C",

    focusRing: "#B4B4B4",
    radius: "12px",
  },
  surfaces: {
    background: "#04081A",
    surface: "#08102E",
    surfaceElevated: "#0D1740",
    surfaceMuted: "#111E4F",
    textPrimary: "#F2F4FF",
    textMuted: "#B4B4B4",
    borderSubtle: "rgba(180, 180, 180, 0.22)",
    borderStrong: "#B4B4B4",
  },
  status: {
    aktif: "#E11D48",
    planli: "#F59E0B",
    tamamlandi: "#10B981",
    elektrik: "#38BDF8",
    su: "#60A5FA",
  },
} as const;

export type ThemeTokens = typeof theme;
