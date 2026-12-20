type Listener = (open: boolean) => void;

let open = false;
const listeners = new Set<Listener>();

export function subscribeLoggedOutPrompt(listener: Listener) {
  listeners.add(listener);
  listener(open);
  return () => {
    listeners.delete(listener);
  };
}

export function showLoggedOutPrompt() {
  if (open) return;
  open = true;
  listeners.forEach((listener) => listener(open));
}

export function hideLoggedOutPrompt() {
  if (!open) return;
  open = false;
  listeners.forEach((listener) => listener(open));
}

export function isLoggedOutPromptOpen() {
  return open;
}
