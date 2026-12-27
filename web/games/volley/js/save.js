export function read(k, f) {
  try {
    return localStorage.getItem('volley.' + k) ?? f;
  } catch {
    return f;
  }
}
export function save(k, v) {
  try {
    localStorage.setItem('volley.' + k, v);
  } catch {}
}
