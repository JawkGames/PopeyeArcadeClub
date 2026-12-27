export function read(k, f) {
  try {
    return localStorage.getItem('golf.' + k) ?? f;
  } catch {
    return f;
  }
}
export function save(k, v) {
  try {
    localStorage.setItem('golf.' + k, v);
  } catch {}
}
