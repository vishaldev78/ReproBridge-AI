// Static server for the ReproBridge preview build (video capture).
import { serve } from "bun";

const ROOT = "/home/z/my-project/reprobridge-forge/static/reprobridge-preview";
const TYPES: Record<string, string> = {
  html: "text/html", js: "text/javascript", css: "text/css",
  svg: "image/svg+xml", png: "image/png", json: "application/json",
  woff2: "font/woff2", ico: "image/x-icon", map: "application/json",
};

serve({
  port: 3080,
  fetch(req) {
    const url = new URL(req.url);
    let path = decodeURIComponent(url.pathname);
    if (path === "/") path = "/index.html";
    const file = Bun.file(ROOT + path);
    if (!file.exists()) {
      // SPA fallback: any unknown path -> index.html (hash router handles the rest)
      return new Response(Bun.file(ROOT + "/index.html"), { headers: { "content-type": "text/html" } });
    }
    const ext = path.split(".").pop() ?? "html";
    return new Response(file, { headers: { "content-type": TYPES[ext] ?? "application/octet-stream" } });
  },
});
console.log("preview-serve on :3080");
