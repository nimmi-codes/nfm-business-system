import { useLocation } from 'react-router-dom';

// One photo behind every page. It is darker and calmer inside the portals.
export default function Background() {
  const { pathname } = useLocation();
  const calm = /^\/(app|admin)(\/|$)/.test(pathname);
  return <div className={`background${calm ? ' background-calm' : ''}`} aria-hidden="true" />;
}
