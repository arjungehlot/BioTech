// Safe localStorage wrapper. All ERP data is persisted under one prefix.
const PREFIX = 'rb_erp_v1:';
export const storageService = {
  get(key) { try { const v = localStorage.getItem(PREFIX + key); return v == null ? undefined : JSON.parse(v); } catch (e) { console.warn('Corrupted storage for', key); return undefined; } },
  set(key, value) { try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch (e) { console.warn('Storage write failed', e); return false; } },
  remove(key) { try { localStorage.removeItem(PREFIX + key); } catch { /* ignore */ } },
  keys() { try { return Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).map((k) => k.slice(PREFIX.length)); } catch { return []; } },
  clearAll() { this.keys().forEach((k) => this.remove(k)); },
};
