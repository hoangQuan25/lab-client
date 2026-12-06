export interface CurrencyOption {
  code: string;
  name: string;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: "JPY", name: "Yên Nhật" },
  { code: "VND", name: "Đồng Việt Nam" },
  { code: "USD", name: "Đô la Mỹ" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "Bảng Anh" },
  { code: "KRW", name: "Won Hàn Quốc" },
  { code: "SGD", name: "Đô la Singapore" },
  { code: "AUD", name: "Đô la Úc" },
  { code: "CNY", name: "Nhân dân tệ" },
  { code: "THB", name: "Baht Thái" },
  { code: "TWD", name: "Đài tệ" },
  { code: "CAD", name: "Đô la Canada" },
  { code: "CHF", name: "Franc Thụy Sĩ" },
  { code: "HKD", name: "Đô la Hồng Kông" },
];

export function CurrencyFlag({
  code,
  className = "h-4 w-6 shrink-0 rounded-[2px] border border-slate-200/60 dark:border-slate-700/80",
}: {
  code: string;
  className?: string;
}) {
  switch (code) {
    case "JPY":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#ffffff" />
          <circle cx="12" cy="8" r="4.2" fill="#bc002d" />
        </svg>
      );
    case "VND":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#da251d" />
          <polygon
            points="12,3.4 13.1,6.7 16.6,6.7 13.8,8.7 14.8,12 12,10 9.2,12 10.2,8.7 7.4,6.7 10.9,6.7"
            fill="#ffff00"
          />
        </svg>
      );
    case "USD":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#ffffff" />
          <rect y="0" width="24" height="2.3" fill="#b22234" />
          <rect y="4.6" width="24" height="2.3" fill="#b22234" />
          <rect y="9.2" width="24" height="2.3" fill="#b22234" />
          <rect y="13.7" width="24" height="2.3" fill="#b22234" />
          <rect width="10.5" height="8.8" fill="#3c3b6e" />
        </svg>
      );
    case "EUR":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#003399" />
          <circle
            cx="12"
            cy="8"
            r="4.5"
            fill="none"
            stroke="#ffcc00"
            strokeWidth="1.5"
            strokeDasharray="1.2 1.8"
          />
        </svg>
      );
    case "GBP":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#ffffff" strokeWidth="2.6" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#c8102e" strokeWidth="1.2" />
          <path d="M12,0 V16 M0,8 H24" stroke="#ffffff" strokeWidth="4" />
          <path d="M12,0 V16 M0,8 H24" stroke="#c8102e" strokeWidth="2.4" />
        </svg>
      );
    case "KRW":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#ffffff" />
          <path d="M12,4.5 A3.5,3.5 0 0,1 12,11.5 A1.75,1.75 0 0,1 12,8 A1.75,1.75 0 0,0 12,4.5 Z" fill="#cd2e3a" />
          <path d="M12,11.5 A3.5,3.5 0 0,1 12,4.5 A1.75,1.75 0 0,1 12,8 A1.75,1.75 0 0,0 12,11.5 Z" fill="#0047a0" />
          <path d="M4,3 L6.5,5 M17.5,5 L20,3 M4,13 L6.5,11 M17.5,11 L20,13" stroke="#111827" strokeWidth="1.3" />
        </svg>
      );
    case "SGD":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="8" fill="#ef3340" />
          <rect y="8" width="24" height="8" fill="#ffffff" />
          <circle cx="6.2" cy="4" r="2.3" fill="#ffffff" />
          <circle cx="7.2" cy="4" r="2" fill="#ef3340" />
        </svg>
      );
    case "AUD":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#00008b" />
          <rect width="10" height="7" fill="#012169" />
          <path d="M5,0 V7 M0,3.5 H10" stroke="#ffffff" strokeWidth="1.8" />
          <path d="M5,0 V7 M0,3.5 H10" stroke="#c8102e" strokeWidth="1" />
          <circle cx="17" cy="5" r="1" fill="#ffffff" />
          <circle cx="19.5" cy="8.5" r="0.9" fill="#ffffff" />
          <circle cx="16.5" cy="12" r="1" fill="#ffffff" />
        </svg>
      );
    case "CNY":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#de2910" />
          <polygon points="5,2.5 5.7,4.6 7.9,4.6 6.1,5.9 6.8,8 5,6.7 3.2,8 3.9,5.9 2.1,4.6 4.3,4.6" fill="#ffde00" />
        </svg>
      );
    case "THB":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#a51931" />
          <rect y="2.7" width="24" height="10.6" fill="#f4f5f8" />
          <rect y="5.3" width="24" height="5.4" fill="#2d2a4a" />
        </svg>
      );
    case "TWD":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#fe0000" />
          <rect width="11" height="8" fill="#000095" />
          <circle cx="5.5" cy="4" r="2.2" fill="#ffffff" />
        </svg>
      );
    case "CAD":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#ff0000" />
          <rect x="6" width="12" height="16" fill="#ffffff" />
          <polygon points="12,3.5 13.3,6.5 15.5,6.2 14,8.6 15.2,10.2 12.6,10 12.4,12.5 11.6,12.5 11.4,10 8.8,10.2 10,8.6 8.5,6.2 10.7,6.5" fill="#ff0000" />
        </svg>
      );
    case "CHF":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#ff0000" />
          <rect x="10.5" y="3.5" width="3" height="9" fill="#ffffff" />
          <rect x="7.5" y="6.5" width="9" height="3" fill="#ffffff" />
        </svg>
      );
    case "HKD":
      return (
        <svg viewBox="0 0 24 16" className={className} aria-hidden="true">
          <rect width="24" height="16" fill="#de2910" />
          <circle cx="12" cy="8" r="3.4" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="1.8 1.2" />
        </svg>
      );
    default:
      return (
        <span className="inline-flex h-4 w-6 items-center justify-center rounded-[2px] bg-slate-200 text-[9px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
          {code}
        </span>
      );
  }
}
