import { writable } from 'svelte/store';

// Simple updates store for dashboard notifications
function createUpdatesStore() {
  const { subscribe, update, set } = writable([]);

  function addUpdate({ title, body, type = 'info', meta = null }) {
    const item = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`,
      title,
      body: body || '',
      type,
      meta,
      date: new Date().toISOString()
    };
    update(arr => {
      const next = [item, ...arr].slice(0, 50); // keep latest 50
      return next;
    });
    return item;
  }

  // Add an item coming from the server (keep provided id/date)
  function addServerUpdate(item) {
    const normalized = {
      id: item.id,
      title: item.title,
      body: item.body || '',
      type: item.type || 'info',
      meta: item.meta || null,
      author: item.author || (item.meta && item.meta.author) || null,
      date: item.created || item.date || new Date().toISOString(),
      _server: true
    };
    update(arr => {
      // avoid duplicates by id
      const filtered = arr.filter(x => x.id !== normalized.id);
      const next = [normalized, ...filtered].slice(0, 50);
      return next;
    });
    return normalized;
  }

  function removeById(id) {
    update(arr => arr.filter(x => x.id !== id));
  }

  function setAll(items) {
    const mapped = (items || []).map(it => ({ id: it.id, title: it.title, body: it.body || '', type: it.type || 'info', meta: it.meta || null, author: it.author || (it.meta && it.meta.author) || null, date: it.created || it.date || new Date().toISOString(), _server: true }));
    set(mapped.slice(0,50));
  }

  function clear() { set([]); }

  return { subscribe, addUpdate, addServerUpdate, removeById, setAll, clear };
}

export const updates = createUpdatesStore();
export const addUpdate = (u) => updates.addUpdate(u);
export const addServerUpdate = (item) => updates.addServerUpdate(item);
export const removeUpdateById = (id) => updates.removeById(id);
export const setAllUpdates = (items) => updates.setAll(items);
