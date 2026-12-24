// Progressive enhancement: the number and instructions work without JavaScript.
(() => {
  const number = document.getElementById("payid-number");
  const button = document.getElementById("copy-payid");
  const status = document.getElementById("payid-status");
  if (!number || !button || !status) return;
  button.hidden = false;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(number.textContent.trim());
      status.textContent = "PayID copied. Open your banking app to donate.";
    } catch {
      number.focus();
      const selection = window.getSelection?.();
      if (selection && document.createRange) {
        const range = document.createRange();
        range.selectNodeContents(number);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      status.textContent = "Select and copy the PayID number above, then paste it into your banking app.";
    }
  });
})();
