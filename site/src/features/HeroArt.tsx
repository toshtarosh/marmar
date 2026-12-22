/** Bosh rasm o'rnida chiziladigan ravoq va yodgorlik (ranglar theme.css va glass.css dagi .ha-* dan: kunduzi naqsh, tunda granit) */
export default function HeroArt() {
  return (
    <svg viewBox="0 0 300 290" className="h-full w-auto max-w-full" role="img" aria-label="Ravoq ichida yodgorlik tosh">
      <path className="ha-fill ha-frame" d="M30 290V120Q30 50 150 14Q270 50 270 120v170" strokeWidth="3" />
      <path className="ha-frame2" d="M46 290V124Q46 66 150 32Q254 66 254 124v166" fill="none" strokeWidth="1.5" strokeDasharray="2 5" />
      <path className="ha-star" d="M150 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
      <rect className="ha-base" x="70" y="268" width="160" height="22" rx="3" />
      <path className="ha-stone" d="M92 268V120q0-34 58-34t58 34v148Z" />
      <path className="ha-line" d="M102 258V124q0-26 48-26t48 26v134Z" fill="none" />
      <path className="ha-moon" d="M156 108a8 8 0 1 0 0 13a6.5 6.5 0 1 1 0-13Z" />
      <rect className="ha-ink" x="116" y="136" width="68" height="5" rx="2.5" />
      <rect className="ha-ink" x="124" y="150" width="52" height="4" rx="2" opacity=".7" />
      <rect className="ha-ink" x="130" y="166" width="40" height="3" rx="1.5" opacity=".55" />
      <rect className="ha-ink" x="120" y="182" width="60" height="3" rx="1.5" opacity=".45" />
    </svg>
  );
}
