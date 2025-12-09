import { writable } from 'svelte/store';
import pb from '../api/pb';

const initialUser = pb.authStore.isValid ? pb.authStore.model : null;

export const auth = writable(initialUser);

pb.authStore.onChange(() => {
  auth.set(pb.authStore.isValid ? pb.authStore.model : null);
});

export async function login(email, password) {
  try {
    await pb.collection('users').authWithPassword(email, password);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err };
  }
}

export function logout() {
  pb.authStore.clear();
  auth.set(null);
}

export async function register({ email, password, passwordConfirm, name }) {
  try {
    const data = { email, password, passwordConfirm, name };
    const record = await pb.collection('users').create(data);
    // After successful creation, attempt to authenticate automatically
    try {
      await pb.collection('users').authWithPassword(email, password);
      return { ok: true, record };
    } catch (authErr) {
      // if auto-login fails, still return created record with a warning
      return { ok: true, record, warning: authErr };
    }
  } catch (err) {
    return { ok: false, error: err };
  }
}
