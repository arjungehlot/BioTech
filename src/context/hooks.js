import { useSyncExternalStore, useMemo } from 'react';
import { dataService as ds } from '../services/dataService';
import { authService } from '../services/authService';
export const useDb = () => useSyncExternalStore(ds.subscribe, ds.getVersion);
export const useList = (name) => { const v = useDb(); return useMemo(() => ds.list(name), [name, v]); };
export const useUser = () => { useDb(); return authService.currentUser(); };
export const usePerm = () => { useDb(); return (g, a = 'view') => authService.can(g, a); };
