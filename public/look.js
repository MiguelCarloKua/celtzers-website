// Runs before the page is drawn, so a dark page never flashes white. src/lib/prefs.ts keeps these up to date afterwards.
(function () {
  var s = {};
  try {
    s = JSON.parse(localStorage.getItem("lawlite.settings.v1")) || {};
  } catch {}
  var d = document.documentElement.dataset;
  var pick = function (v, ok) { return ok.indexOf(v) > -1 ? v : ok[0]; };
  var theme = pick(s.theme, ["device", "light", "dark"]);
  d.theme = theme === "device" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;
  d.size = pick(s.size, ["normal", "large", "larger"]);
  d.font = pick(s.font, ["mixed", "serif", "sans"]);
  d.motion = pick(s.motion, ["device", "less"]);
})();
