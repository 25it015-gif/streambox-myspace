/* VibeX UI helpers: page fade-in, nav blink, offline screen */
(function () {
  var css = `
  @keyframes vxPageIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  body { animation: vxPageIn .45s ease both; }
  @keyframes vxBlink { 0% { opacity: 0; } 35% { opacity: .55; } 100% { opacity: 0; } }
  #vx-blink { position: fixed; inset: 0; background: #0a0a12; opacity: 0; pointer-events: none; z-index: 99998; }
  #vx-blink.go { animation: vxBlink .38s ease; }
  #vx-offline { position: fixed; inset: 0; z-index: 99999; display: none; flex-direction: column;
    align-items: center; justify-content: center; text-align: center; padding: 24px;
    background: radial-gradient(circle at 50% 30%, #1b1030, #07070d 70%); color: #fff;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  #vx-offline.show { display: flex; }
  #vx-offline .vx-emoji { font-size: 84px; animation: vxFloat 2.4s ease-in-out infinite; }
  @keyframes vxFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
  #vx-offline h2 { margin: 18px 0 6px; font-size: 26px; }
  #vx-offline h2 span { color: #ff2d78; }
  #vx-offline p { margin: 0 0 22px; color: #a9a9bd; max-width: 320px; line-height: 1.5; }
  #vx-offline button { background: #ff2d78; color: #fff; border: 0; border-radius: 999px;
    padding: 12px 28px; font-size: 16px; font-weight: 600; cursor: pointer; }
  #vx-toast { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 99999;
    background: #1f9d55; color: #fff; padding: 10px 20px; border-radius: 999px; font-size: 14px;
    font-family: system-ui, sans-serif; display: none; }
  #vx-toast.show { display: block; }
  `;
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  function ready(fn) {
    if (document.body) fn(); else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    var blink = document.createElement("div");
    blink.id = "vx-blink";
    document.body.appendChild(blink);

    var off = document.createElement("div");
    off.id = "vx-offline";
    off.innerHTML =
      '<div class="vx-emoji">📡😴</div>' +
      '<h2>No internet <span>connection</span></h2>' +
      '<p>Looks like VibeX lost its signal. Check your Wi-Fi or mobile data and try again.</p>' +
      '<button type="button" id="vx-retry">Try again</button>';
    document.body.appendChild(off);

    var toast = document.createElement("div");
    toast.id = "vx-toast";
    toast.textContent = "Back online 🎉";
    document.body.appendChild(toast);

    function showOffline() { off.classList.add("show"); }
    function hideOffline() {
      if (off.classList.contains("show")) {
        off.classList.remove("show");
        toast.classList.add("show");
        setTimeout(function () { toast.classList.remove("show"); }, 2200);
      }
    }
    window.addEventListener("offline", showOffline);
    window.addEventListener("online", hideOffline);
    if (!navigator.onLine) showOffline();

    document.getElementById("vx-retry").addEventListener("click", function () {
      if (navigator.onLine) { hideOffline(); location.reload(); }
      else {
        var b = document.getElementById("vx-retry");
        b.textContent = "Still offline... 😕";
        setTimeout(function () { b.textContent = "Try again"; }, 1500);
      }
    });

    // blink when a nav item is clicked
    document.addEventListener("click", function (e) {
      var el = e.target.closest && e.target.closest("nav button, nav a, .links span");
      if (!el) return;
      blink.classList.remove("go");
      void blink.offsetWidth;
      blink.classList.add("go");
    }, true);
  });
})();
