import { useCallback, useEffect, useState } from 'react';

interface Result<T> {
  load: () => Promise<T>;
  data?: T;
  error?: unknown;
}

/**
 * Loads data and tracks loading and error states. `load` must be memoised: a new function means
 * new data. `reload` refreshes in place, keeping what is on screen until the answer arrives.
 */
export function useResource<T>(load: () => Promise<T>) {
  const [result, setResult] = useState<Result<T>>();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setResult({ load, data }),
      (error: unknown) => active && setResult({ load, error }),
    );
    return () => {
      active = false;
    };
  }, [load, version]);

  const reload = useCallback(() => {
    // After a failure there is nothing worth keeping, so show the loading state again
    setResult((previous) => (previous?.error ? undefined : previous));
    setVersion((current) => current + 1);
  }, []);

  const current = result?.load === load ? result : undefined;
  return { data: current?.data, error: current?.error, loading: !current, reload };
}
