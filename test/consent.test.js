// Tests for src/consent.js, run with `npm test` (node:test, no dependencies).
// consent.js is a classic browser script, so it is loaded with a fake
// `module` and given a minimal fake window/document.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/consent.js", import.meta.url), "utf8");
const mod = { exports: {} };
new Function("module", source)(mod);
const { init, STORAGE_KEY } = mod.exports;
const GA_ID = "G-TEST123";

function el(tag) {
  return {
    tagName: tag.toUpperCase(),
    children: [],
    attrs: {},
    style: {},
    parent: null,
    focused: 0,
    focus() { this.focused++; },
    appendChild(c) { c.parent = this; this.children.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = v; },
    remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); },
  };
}

function find(node, pred, out = []) {
  if (pred(node)) out.push(node);
  for (const c of node.children) find(c, pred, out);
  return out;
}

function page({ stored = null, cookies = "", storageThrows = false, hostname = "pauseai.org.au", gaId = GA_ID } = {}) {
  const store = new Map(stored ? [[STORAGE_KEY, stored]] : []);
  const cookieWrites = [];
  const settingsLink = el("button");
  settingsLink.hidden = true;
  const doc = {
    head: el("head"),
    body: el("body"),
    createElement: el,
    querySelectorAll: (sel) => (sel === "[data-consent-open]" ? [settingsLink] : []),
    querySelector: (sel) => (sel === "script[data-ga-id]" ? { getAttribute: () => gaId } : null),
    get cookie() { return cookies; },
    set cookie(v) { cookieWrites.push(v); },
  };
  const win = {
    localStorage: {
      getItem: (k) => { if (storageThrows) throw new Error("blocked"); return store.has(k) ? store.get(k) : null; },
      setItem: (k, v) => { if (storageThrows) throw new Error("blocked"); store.set(k, v); },
    },
    location: { hostname, reloaded: 0, reload() { this.reloaded++; } },
  };
  const api = init(win, doc);
  return {
    api, win, doc, store, cookieWrites, settingsLink,
    gaScripts: () => find(doc.head, (n) => n.tagName === "SCRIPT" && String(n.src).startsWith("https://www.googletagmanager.com/")),
    pushed: () => (win.dataLayer || []).map((a) => Array.from(a)),
    banner: () => find(doc.body, (n) => n.className === "consent-banner")[0],
    buttons: () => find(doc.body, (n) => n.tagName === "BUTTON"),
  };
}

test("first visit: shows the banner and loads no Google script", () => {
  const p = page();
  assert.ok(p.banner(), "banner shown");
  assert.equal(p.gaScripts().length, 0);
  assert.equal(p.win.dataLayer, undefined);
});

test("Accept loads GA once, analytics only, and remembers it", () => {
  const p = page();
  p.buttons().find((b) => b.textContent === "Accept").onclick();
  const scripts = p.gaScripts();
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
  assert.equal(p.banner(), undefined, "banner closed");
  assert.equal(p.store.get(STORAGE_KEY), "granted");
  const pushed = p.pushed();
  assert.deepEqual(pushed[0], ["consent", "default", {
    analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
  }]);
  assert.deepEqual(pushed[2], ["config", GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false }]);
  p.api.accept();
  assert.equal(p.gaScripts().length, 1, "not loaded twice");
});

test("no or invalid measurement ID: Accept loads nothing", () => {
  for (const gaId of ["", "{{ site.gaMeasurementId }}", "UA-123"]) {
    const p = page({ gaId });
    p.api.accept();
    assert.equal(p.gaScripts().length, 0, JSON.stringify(gaId));
  }
});

test("off the live site (deploy previews, localhost), Accept loads nothing", () => {
  for (const hostname of ["deploy-preview-5--pauseai-australia.netlify.app", "localhost"]) {
    const p = page({ hostname });
    p.api.accept();
    assert.equal(p.gaScripts().length, 0, hostname);
    assert.equal(p.store.get(STORAGE_KEY), "granted");
  }
});

test("Decline loads nothing and remembers it", () => {
  const p = page();
  p.buttons().find((b) => b.textContent === "Decline").onclick();
  assert.equal(p.gaScripts().length, 0);
  assert.equal(p.banner(), undefined);
  assert.equal(p.store.get(STORAGE_KEY), "denied");
  assert.equal(p.win.location.reloaded, 0);
});

test("returning visitor who accepted: GA loads, no banner", () => {
  const p = page({ stored: "granted" });
  assert.equal(p.gaScripts().length, 1);
  assert.equal(p.banner(), undefined);
});

test("returning visitor who declined: nothing loads, no banner", () => {
  const p = page({ stored: "denied" });
  assert.equal(p.gaScripts().length, 0);
  assert.equal(p.banner(), undefined);
});

test("Cookie settings is shown by the script and reopens the banner with focus", () => {
  const p = page({ stored: "denied" });
  assert.equal(p.settingsLink.hidden, false);
  p.settingsLink.onclick({ preventDefault() {} });
  assert.ok(p.banner(), "banner reopened");
  const accept = p.buttons().find((b) => b.textContent === "Accept");
  assert.equal(accept.focused, 1, "focus moved into the banner");
  accept.onclick();
  assert.equal(p.settingsLink.focused, 1, "focus returned to Cookie settings");
});

test("declining after accepting: consent update, GA cookies cleared, reload", () => {
  const p = page({ stored: "granted", cookies: "_ga=GA1.1.1; _ga_TEST123=GS1; _gid=x; other=1" });
  p.settingsLink.onclick({ preventDefault() {} });
  p.api.decline();
  assert.equal(p.store.get(STORAGE_KEY), "denied");
  assert.deepEqual(p.pushed().at(-1), ["consent", "update", { analytics_storage: "denied" }]);
  assert.equal(p.win.location.reloaded, 1);
  assert.ok(p.cookieWrites.some((c) => c.startsWith("_ga=;") && c.includes("domain=.pauseai.org.au")));
  assert.ok(p.cookieWrites.some((c) => c.startsWith("_ga_TEST123=;")));
  assert.ok(p.cookieWrites.some((c) => c.startsWith("_gid=;")));
  assert.ok(!p.cookieWrites.some((c) => c.startsWith("other=")), "other cookies untouched");
});

test("returning visitor who declined: leftover GA cookies are cleared", () => {
  const p = page({ stored: "denied", cookies: "_ga_TEST123=GS1" });
  assert.ok(p.cookieWrites.some((c) => c.startsWith("_ga_TEST123=;")));
  assert.equal(p.gaScripts().length, 0);
});

test("blocked storage: still asks, and Accept works for the page", () => {
  const p = page({ storageThrows: true });
  assert.ok(p.banner());
  p.api.accept();
  assert.equal(p.gaScripts().length, 1);
});
