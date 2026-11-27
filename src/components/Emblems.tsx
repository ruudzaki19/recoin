interface EmblemProps {
  className?: string;
  size?: number;
}

// 1. EMBLEM KALENG ALUMINIUM (SODA/BEVERAGE CAN WITH PULL TAB)
export function CanEmblem({ className = "", size = 28 }: EmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Top rim & pull tab */}
      <path d="M8 3h8l1 2.5v13L15.5 21h-7L7 18.5v-13L8 3z" />
      <path d="M7 6h10" />
      <path d="M7 18h10" />
      {/* Pull tab */}
      <path d="M11 3V1.8a.8.8 0 0 1 .8-.8h1.4" />
      {/* Beverage stripe / droplet */}
      <path d="M10 10.5l2-1.5 2 1.5" />
      <path d="M10 14l2 1.5 2-1.5" />
    </svg>
  );
}

// 2. EMBLEM KEMASAN MAKANAN / SNACK (CRIMPED SNACK POUCH)
export function SnackEmblem({ className = "", size = 28 }: EmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Crimped top & bottom pouch */}
      <path d="M6 3l2 1.5L10 3l2 1.5L14 3l2 1.5L18 3v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3z" />
      {/* Seal lines */}
      <path d="M6 6.5h12" />
      <path d="M6 17.5h12" />
      {/* Center snack emblem */}
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

// 3. EMBLEM KERTAS & KARDUS (CORRUGATED BOX + PAPER SHEET)
export function PaperEmblem({ className = "", size = 28 }: EmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Folded cardboard box + paper stack */}
      <path d="M4 8h16v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8z" />
      <path d="M4 8l2.5-4h11L20 8" />
      <path d="M12 4v4" />
      {/* Box label / lines */}
      <path d="M9 13h6" />
      <path d="M9 16.5h4" />
    </svg>
  );
}

// 4. EMBLEM TIMBANGAN SENSOR (SCALE)
export function ScaleEmblem({ className = "", size = 24 }: EmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="M7 21h10" />
      <path d="M12 3v18" />
      <path d="M3 7h18" />
    </svg>
  );
}

// 5. EMBLEM RECOIN (COIN)
export function CoinEmblem({ className = "", size = 24 }: EmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M14.5 9a2.5 2.5 0 0 0-5 0c0 3 5 2 5 5a2.5 2.5 0 0 1-5 0" />
      <path d="M12 5v2" />
      <path d="M12 17v2" />
    </svg>
  );
}

// 6. EMBLEM CAIRKAN SALDO (PAYOUT / WALLET)
export function WalletPayoutEmblem({ className = "", size = 24 }: EmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a8 8 0 0 1-8 5H6a2 2 0 0 1-2-2V7" />
      <circle cx="18" cy="14" r="1" fill="currentColor" />
    </svg>
  );
}
