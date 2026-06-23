(function () {
  const ns = (window.Space666 = window.Space666 || {});

  function applyTheme() {
    const theme = localStorage.getItem("space666:theme") || "strawberry";
    document.body.dataset.theme = theme;
  }

  async function boot() {
    try {
      applyTheme();
      await ns.Storage.ready();
      await ns.Router.start();
      document.addEventListener("space666:themechange", applyTheme);
      if ("serviceWorker" in navigator && location.protocol !== "file:") {
        navigator.serviceWorker.register("service-worker.js").catch((error) => console.info("service worker skipped", error));
      }
    } catch (error) {
      console.error(error);
      document.getElementById("app").innerHTML = `
        <main class="cover-shell">
          <section class="soft-card">
            <h1>666's Space</h1>
            <p>앱을 여는 중 문제가 생겼어요. 브라우저 콘솔을 확인해 주세요.</p>
          </section>
        </main>
      `;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
