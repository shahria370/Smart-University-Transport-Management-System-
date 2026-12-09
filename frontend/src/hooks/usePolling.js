import { useEffect, useRef } from 'react';

// Calls fn now and then every `ms` milliseconds while the tab is visible. Used for live tracking + alerts (REST polling).
export default function usePolling(fn, ms, deps = []) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    let alive = true;
    const run = () => {
      if (alive && !document.hidden) Promise.resolve(ref.current()).catch(() => {});
    };
    run();
    const id = setInterval(run, ms);
    return () => {
      alive = false;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, ...deps]);
}
