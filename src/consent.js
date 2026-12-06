// Cookie consent for analytics.
//
// Google Tag Manager (and through it Google Analytics) is only loaded after the
// visitor clicks "Accept". Until then, and after "Decline", no Google script is
// requested and no analytics cookie is set. The choice is kept in localStorage
// and can be changed from the "Cookie settings" link in the footer.
//
// Without JavaScript nothing is loaded (there is deliberately no <noscript>
// GTM iframe: it would track without asking).
(function (root) {
  var GTM_ID = "GTM-MZS328RW";
  var STORAGE_KEY = "pauseai-au-analytics-consent";

  function init(win, doc) {
    var banner = null;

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

    function loadGtm() {
      if (win.__pauseaiGtmLoaded) return;
      win.__pauseaiGtmLoaded = true;
      win.dataLayer = win.dataLayer || [];
      function gtag() {
        win.dataLayer.push(arguments);
      }
      // Consent Mode: analytics only, never advertising.
      gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      win.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
      var s = doc.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
      doc.head.appendChild(s);
    }

    // Remove Google Analytics cookies (_ga, _ga_<id>) set on this site.
    function clearAnalyticsCookies() {
      var names = String(doc.cookie || "")
        .split(";")
        .map(function (c) {
          return c.split("=")[0].trim();
        })
        .filter(function (n) {
          return n === "_ga" || n.indexOf("_ga_") === 0;
        });
      var host = win.location.hostname;
      var domains = ["", host, "." + host.replace(/^www\./, "")];
      names.forEach(function (n) {
        domains.forEach(function (d) {
          doc.cookie =
            n + "=; path=/; max-age=0" + (d ? "; domain=" + d : "");
        });
      });
    }

    function closeBanner() {
      if (banner) {
        banner.remove();
        banner = null;
      }
    }

    function accept() {
      saveChoice("granted");
      closeBanner();
      loadGtm();
    }

    function decline() {
      var wasLoaded = !!win.__pauseaiGtmLoaded;
      saveChoice("denied");
      closeBanner();
      clearAnalyticsCookies();
      // GTM can't be unloaded from a running page: reload so it stops.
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

    function openBanner() {
      if (banner) return;
      banner = doc.createElement("div");
      banner.className = "consent-banner";
      banner.setAttribute("role", "region");
      banner.setAttribute("aria-label", "Cookie consent");
      var text = doc.createElement("p");
      text.textContent =
        "May we use Google Analytics cookies to see how people find this site? " +
        "Nothing is tracked unless you accept.";
      var actions = doc.createElement("div");
      actions.className = "consent-actions";
      actions.appendChild(button("Accept", accept, true));
      actions.appendChild(button("Decline", decline, false));
      banner.appendChild(text);
      banner.appendChild(actions);
      doc.body.appendChild(banner);
    }

    // Footer "Cookie settings" links reopen the banner.
    var openers = doc.querySelectorAll("[data-consent-open]");
    for (var i = 0; i < openers.length; i++) {
      openers[i].onclick = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        openBanner();
      };
    }

    var choice = readChoice();
    if (choice === "granted") loadGtm();
    else if (choice === null) openBanner();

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
    module.exports = { init: init, GTM_ID: GTM_ID, STORAGE_KEY: STORAGE_KEY };
  } else {
    init(root, root.document);
  }
})(this);
