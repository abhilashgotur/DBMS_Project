import { API_BASE } from "./config.js";
import { showToast } from "./ui.js";

async function http(method, path, body) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body !== undefined && body !== null) {
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${API_BASE}${path}`, opts);
  let data = null;
  try { data = await res.json(); } catch (_) { /* ignore */ }
  if (!res.ok) {
    showToast((data && (data.error || data.message)) || `Error ${res.status}`);
    throw new Error(`HTTP ${res.status}`);
  }
  return data;
}

const get = (path) => http("GET", path);
const post = (path, body) => http("POST", path, body);
const put = (path, body) => http("PUT", path, body);
const del = (path) => http("DELETE", path);

export { get, post, put, del };





