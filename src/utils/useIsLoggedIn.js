import { useSyncExternalStore } from 'react';
import { isLoggedIn, subscribeAuth } from './storage.js';

export function useIsLoggedIn() {
  return useSyncExternalStore(subscribeAuth, isLoggedIn);
}
