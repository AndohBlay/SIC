const PATHS = {
  ledger: (
    <>
      <path d="M4 3h11a1 1 0 0 1 1 1v12H5.5A1.5 1.5 0 0 0 4 17.5V3z" />
      <path d="M4 17.5A1.5 1.5 0 0 0 5.5 19H16" />
      <path d="M8 7h5M8 10h5" />
    </>
  ),
  users: (
    <>
      <circle cx="8" cy="7" r="3" />
      <path d="M2 17c0-3 2.5-5 6-5s6 2 6 5" />
      <circle cx="15" cy="8" r="2" />
      <path d="M15 12c2.2 0 4 1.4 4 4" />
    </>
  ),
  audit: (
    <>
      <rect x="4" y="3" width="12" height="15" rx="2" />
      <path d="M7 8h6M7 11h6M7 14h4" />
    </>
  ),
  key: (
    <>
      <circle cx="7" cy="11" r="3" />
      <path d="M10 11h8M15 11v3M18 11v2" />
    </>
  ),
  out: (
    <>
      <rect x="3" y="9" width="14" height="9" rx="2" />
      <path d="M3 13h14M10 6V1.5M7.5 4L10 1.5 12.5 4" />
    </>
  ),
  menu: <path d="M3 6h14M3 10h14M3 14h14" />,
};

export default function Icon({ name }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
