import { show } from "./ui.js";

let guard = null;

function setRouteGuard(fn) {
  guard = fn;
}

function resolveTarget(raw) {
  let target = raw || "students";
  if (guard) {
    const next = guard(target);
    if (next !== target) {
      if (next) {
        window.location.hash = `#${next}`;
      }
      target = next;
    }
  }
  return target;
}

function handleHashChange() {
  const hash = location.hash?.replace("#", "") || "students";
  const target = resolveTarget(hash);
  if (target) {
    show(target);
  }
}

window.addEventListener("hashchange", handleHashChange);

export { handleHashChange, setRouteGuard };