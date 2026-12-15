export function Chain() {
  return (
    <svg className="chain" viewBox="0 0 110 110" aria-hidden="true">
      {[-1, 1].map(side => (
        <g key={side} className={side === 1 ? "chain-right" : "chain-left"}>
          {[-25, 25].map(angle => (
            <g key={angle} transform={`translate(55 55) rotate(${angle}) scale(${side} 1)`}>
              {Array.from({ length: 7 }, (_, i) => (
                <g key={i} transform={`translate(${11 + i * 9} 0)`} fill="none">
                  <rect x="-6" y="-3.4" width="12" height="6.8" rx="3.4" stroke="#08131f" strokeWidth="4" />
                  <rect x="-6" y="-3.4" width="12" height="6.8" rx="3.4" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M3 0h5" stroke="#fff1c9" strokeWidth="1.8" strokeLinecap="round" />
                </g>
              ))}
            </g>
          ))}
        </g>
      ))}
      <g className="lock-seal" stroke="currentColor">
        <path d="M55 29 81 55 55 81 29 55Z" fill="#091422" strokeWidth="2" />
        <path d="M55 34 76 55 55 76 34 55Z" fill="none" opacity=".5" />
        <path d="M49 53v-5a6 6 0 0 1 12 0v5" strokeWidth="3" fill="none" />
        <rect x="46" y="52" width="18" height="14" rx="3" fill="currentColor" />
        <path d="M55 58v4" stroke="#091422" strokeLinecap="round" strokeWidth="3" />
      </g>
    </svg>
  );
}
