/** Bosh rasm o'rnida chiziladigan ravoq va yodgorlik (ranglar theme.css va glass.css dagi .ha-* dan: kunduzi naqsh, tunda granit) */
export default function HeroArt() {
  return (
    <svg viewBox="0 0 300 290" className="h-full w-auto max-w-full" role="img" aria-label="Ravoq ichida yodgorlik tosh">
      <path className="ha-fill ha-frame" d="M30 290V120Q30 50 150 14Q270 50 270 120v170" strokeWidth="3" />
      <path className="ha-frame2" d="M46 290V124Q46 66 150 32Q254 66 254 124v166" fill="none" strokeWidth="1.5" strokeDasharray="2 5" />
      <path className="ha-doppi" d="M154.3 36C154.1 36.3 153.4 37.1 152.9 37.8C152.5 38.5 152 39.2 151.6 40.1C151.1 40.9 150.7 42.1 150.4 43.1C150.2 44.1 150 45.3 150.1 46.2C150.1 47.1 150.3 47.9 150.7 48.7C151 49.5 151.7 50.3 152.2 51.2C152.8 52 153.5 52.8 153.9 53.7C154.3 54.5 154.6 55.6 154.8 56.5C154.9 57.3 154.9 58 154.7 58.7C154.5 59.4 154.1 60.1 153.7 60.7C153.2 61.2 152.5 61.6 151.9 61.9C151.2 62.1 150.5 62.1 149.8 62C149.2 61.9 148.4 61.6 147.8 61.1C147.2 60.6 146.6 59.8 146.2 58.9C145.8 58.1 145.6 57 145.4 55.8C145.2 54.7 145.1 53.3 145.2 52.1C145.2 50.9 145.4 49.8 145.7 48.7C145.9 47.6 146.3 46.4 146.9 45.3C147.5 44.1 148.2 43 149.1 41.9C149.9 40.7 151 39.4 151.9 38.4C152.7 37.5 153.9 36.4 154.3 36Z" />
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
