const PATHS = {
  close: 'M6 6l12 12M18 6L6 18',
  menu: 'M4 7h16M4 12h16M4 17h16',
  check: 'M5 13l4 4L19 7',
  alert: 'M12 8v5M12 17h.01M12 3l10 18H2z',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  empty: 'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10',
  repair: 'M14.7 6.3a4 4 0 00-5.2 5.2L4 17v3h3l5.5-5.5a4 4 0 005.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z',
  install: 'M12 3v10m0 0l-4-4m4 4l4-4M4 15v5h16v-5',
  service: 'M20 12a8 8 0 01-14.5 4.7M4 12A8 8 0 0118.5 7.3M18 3v5h-5M6 21v-5h5',
};

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
