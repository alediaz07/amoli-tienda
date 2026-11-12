/**
 * Autenticación LOCAL de desarrollo (PIN/contraseña con hash SHA-256 + sal).
 * No es seguridad real: solo protege la vista en el navegador de la dueña.
 * Al migrar, esto se reemplaza por Supabase Auth.
 */
const SESSION_KEY = "amoli-admin-session";

function toHex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function newSalt(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(16)).buffer as ArrayBuffer);
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  return toHex(await crypto.subtle.digest("SHA-256", data));
}

export function isSessionActive(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}
export function startSession() {
  try {
    sessionStorage.setItem(SESSION_KEY, "1");
  } catch {}
}
export function endSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {}
}
