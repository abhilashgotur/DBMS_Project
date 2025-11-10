import { show } from "./ui.js";

function handleHashChange() {
  const hash = location.hash?.replace("#", "") || "students";
  show(hash);
}

window.addEventListener("hashchange", handleHashChange);

export { handleHashChange };


