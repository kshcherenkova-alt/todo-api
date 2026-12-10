const paths = {
  logo: "M12 2v5m0 10v5M2 12h5m10 0h5M5 5l3.5 3.5m7 7L19 19m0-14-3.5 3.5m-7 7L5 19",
  today: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-9 4v3m-1.5-1.5h3",
  calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  check: "m5 12 4 4L19 6",
  history: "M12 8v4l3 2M3 11a9 9 0 1 1 2.7 7.4M3 5v6h6",
  folder: "M3 20V5h7l3 3h8v12z",
  tag: "M3 4v7l9 9 8-8-9-8zM7 8h.01",
  plus: "M12 5v14M5 12h14",
  search: "M21 21l-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  close: "m6 6 12 12M18 6 6 18",
  edit: "m4 16 12-12 4 4L8 20H4v-4ZM14 6l4 4",
  trash: "M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3M10 10v7m4-7v7",
  repeat: "M4 10a4 4 0 0 1 4-4h12m-3-3 3 3-3 3M20 14a4 4 0 0 1-4 4H4m3-3-3 3 3 3",
  chevron: "m9 5 7 7-7 7",
  down: "m6 9 6 6 6-6",
  flag: "M5 21V4m0 1c5-5 9 5 14 0v10c-5 5-9-5-14 0",
  logout: "M10 4H4v16h6m-1-8h11m-4-4 4 4-4 4",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  left: "m15 5-7 7 7 7",
  clock: "M12 8v4l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  focus: "M8 3H4v4m12-4h4v4M4 17v4h4m12-4v4h-4M13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z",
};

export function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
