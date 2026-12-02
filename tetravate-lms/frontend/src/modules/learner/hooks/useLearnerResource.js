import { useCallback, useEffect, useRef, useState } from 'react';
import { errorFromResponse } from '../services/learnerApi';

/**
 * Runs a learner API call, exposing explicit loading / error / data states.
 * Pages may either resolve the raw API envelope or pass it through `unwrap`
 * inside the fetcher. Both shapes are accepted so a page never renders a
 * wrapped payload as if it were the resource itself.
 * `fetcher` identity is intentionally read through a ref so pages can pass an
 * inline arrow function without causing an infinite request loop.
 */
export function useLearnerResource(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [reloadToken, setReloadToken] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let active = true;
    setState((previous) => ({ ...previous, loading: true, error: null }));

    (async () => {
      try {
        const response = await fetcherRef.current();
        if (!active) return;
        if (response?.success) {
          setState({ data: response.data, loading: false, error: null });
 } else if (response && typeof response === 'object' && !('success' in response)) {
 setState({ data: response, loading: false, error: null });
        } else {
          setState({ data: null, loading: false, error: errorFromResponse(response) });
        }
      } catch (error) {
        if (!active) return;
        setState({
          data: null,
          loading: false,
          error: { message: error?.message || 'Network request failed', code: 'NETWORK_ERROR' },
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [...deps, reloadToken]);

  const refetch = useCallback(() => setReloadToken((token) => token + 1), []);

  const setData = useCallback((updater) => {
    setState((previous) => ({
      ...previous,
      data: typeof updater === 'function' ? updater(previous.data) : updater,
    }));
  }, []);

  return { ...state, refetch, setData };
}
