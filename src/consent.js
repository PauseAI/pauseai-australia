// Cookie consent for analytics.
//
// Google Analytics is only loaded after the visitor clicks "Accept". Until
// then, and after "Decline", no analytics script is requested and no analytics
// cookie is set. The choice is kept in localStorage and can be changed from
// "Cookie settings" in the footer.
//
// The Google Analytics 4 measurement ID comes from src/_data/site.json
// (gaMeasurementId), passed in as data-ga-id on this script's <script> tag.
// GA is loaded directly with gtag.js, not through pauseai.info's Google Tag
// Manager container (that container also holds Google Ads tags, and its GA tag
// only fires on pauseai.info). Analytics only: advertising storage, ad
// personalisation and Google signals stay off.
//
// Without JavaScript nothing is loaded.
(function (root) {
  var STORAGE_KEY = "pauseai-au-analytics-consent";
  // Only the live site reports; deploy previews and localhost don't.
  var PRODUCTION_HOSTS = ["pauseai.org.au", "www.pauseai.org.au"];

  function init(win, doc) {
    var tag = doc.querySelector("script[data-ga-id]");
    var gaId = tag ? tag.getAttribute("data-ga-id") : "";
    var banner = null;
    var returnFocusTo = null;

    function readChoice() {
      try {
        var v = win.localStorage.getItem(STORAGE_KEY);
        return v === "granted" || v === "denied" ? v : null;
      } catch (e) {
        return null; // storage blocked: ask again on each page
      }
    }

    function saveChoice(v) {
      try {
        win.localStorage.setItem(STORAGE_KEY, v);
      } catch (e) {
        /* storage blocked: the choice applies to this page only */
      }
    }

    function gtag() {
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push(arguments);
    }

    function loadAnalytics() {
      if (win.__pauseaiAnalyticsLoaded) return;
      if (!/^G-[A-Z0-9]+$/.test(gaId)) return; // no (valid) ID configured
      if (PRODUCTION_HOSTS.indexOf(win.location.hostname) === -1) return;
      win.__pauseaiAnalyticsLoaded = true;
      win.gtag = gtag;
      gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      gtag("js", new Date());
      gtag("config", gaId, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      var s = doc.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + gaId;
      doc.head.appendChild(s);
    }

    // Remove Google Analytics cookies set on this site.
    function clearAnalyticsCookies() {
      var names = String(doc.cookie || "")
        .split(";")
        .map(function (c) {
          return c.split("=")[0].trim();
        })
        .filter(function (n) {
          return n === "_ga" || n.indexOf("_ga_") === 0 || n === "_gid" || n.indexOf("_gat") === 0;
        });
      var host = win.location.hostname;
      var domains = ["", host, "." + host.replace(/^www\./, "")];
      names.forEach(function (n) {
        domains.forEach(function (d) {
          doc.cookie = n + "=; path=/; max-age=0" + (d ? "; domain=" + d : "");
        });
      });
    }

    function closeBanner() {
      if (!banner) return;
      banner.remove();
      banner = null;
      doc.body.style.paddingBottom = "";
      if (returnFocusTo && returnFocusTo.focus) returnFocusTo.focus();
      returnFocusTo = null;
    }

    function accept() {
      saveChoice("granted");
      closeBanner();
      loadAnalytics();
    }

    function decline() {
      var wasLoaded = !!win.__pauseaiAnalyticsLoaded;
      saveChoice("denied");
      closeBanner();
      if (wasLoaded) {
        // Stop the running tag writing cookies again before the page goes.
        gtag("consent", "update", { analytics_storage: "denied" });
      }
      clearAnalyticsCookies();
      // gtag can't be unloaded from a running page: reload so it stops.
      if (wasLoaded) win.location.reload();
    }

    function button(label, onClick, primary) {
      var b = doc.createElement("button");
      b.type = "button";
      b.className = primary ? "consent-btn consent-btn-primary" : "consent-btn";
      b.textContent = label;
      b.onclick = onClick;
      return b;
    }

    function openBanner(opener) {
      if (banner) return;
      var current = readChoice();
      banner = doc.createElement("div");
      banner.className = "consent-banner";
      banner.setAttribute("role", "region");
      banner.setAttribute("aria-label", "Cookie consent");
      var text = doc.createElement("p");
      text.textContent =
        "May we use Google Analytics cookies to see how people find this site? " +
        "Nothing is tracked unless you accept." +
        (current === "granted" ? " (You have accepted.)" : current === "denied" ? " (You have declined.)" : "");
      var actions = doc.createElement("div");
      actions.className = "consent-actions";
      var acceptBtn = button("Accept", accept, true);
      actions.appendChild(acceptBtn);
      actions.appendChild(button("Decline", decline, false));
      banner.appendChild(text);
      banner.appendChild(actions);
      doc.body.appendChild(banner);
      // Keep the end of the page (footer, Privacy link) reachable above the banner.
      if (banner.offsetHeight) doc.body.style.paddingBottom = banner.offsetHeight + "px";
      if (opener) {
        // Opened from Cookie settings: move focus in, and back out on close.
        returnFocusTo = opener;
        if (acceptBtn.focus) acceptBtn.focus();
      }
    }

    // Footer "Cookie settings" buttons: shown only when this script runs.
    var openers = doc.querySelectorAll("[data-consent-open]");
    for (var i = 0; i < openers.length; i++) {
      (function (el) {
        el.hidden = false;
        el.onclick = function (e) {
          if (e && e.preventDefault) e.preventDefault();
          openBanner(el);
        };
      })(openers[i]);
    }

    var choice = readChoice();
    if (choice === "granted") loadAnalytics();
    else if (choice === "denied") clearAnalyticsCookies();
    else openBanner(null);

    var api = {
      accept: accept,
      decline: decline,
      open: openBanner,
      choice: readChoice,
    };
    win.pauseaiConsent = api;
    return api;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { init: init, STORAGE_KEY: STORAGE_KEY };
  } else {
    init(root, root.document);
  }
})(this);
