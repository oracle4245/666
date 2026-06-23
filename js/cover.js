(function () {
  const ns = (window.Space666 = window.Space666 || {});

  async function updateCoverImages(root) {
    const main = ns.Utils.qs("#coverMainImage", root);
    const side = ns.Utils.qs("#coverSideImage", root);
    if (main) main.src = await ns.Storage.imageUrl("cover-main", "main");
    if (side) side.src = await ns.Storage.imageUrl("cover-side", "side");
  }

  async function chooseCoverImage(id, fallback, root) {
    if (!ns.Lock.require("이미지를 변경")) return;
    const file = await ns.Utils.pickImage();
    if (!file) return;
    const dataUrl = await ns.Utils.readFileAsDataURL(file);
    await ns.Storage.saveImage(id, file, dataUrl);
    await updateCoverImages(root);
    ns.Utils.toast("대표 이미지가 저장됐어요");
  }

  const Cover = {
    async render() {
      const app = document.getElementById("app");
      app.innerHTML = `
        <main class="cover-shell">
          <span class="float-sticker one">memo</span>
          <span class="float-sticker two">lace</span>
          <section class="cover-stage" aria-label="커버 화면">
            <div class="cover-photo-wrap">
              <div class="cover-ribbon">pale archive</div>
              <div class="polaroid">
                <img id="coverMainImage" src="assets/default-main.svg" alt="대표 캐릭터 큰 이미지" />
                <div class="caption">main visual</div>
              </div>
              <div class="cover-photo-actions">
                <button class="btn tiny" data-edit-only data-change-main type="button">이미지 변경</button>
              </div>
            </div>

            <div class="cover-copy">
              <div class="cover-title-block">
                <p class="cover-kicker">faded pastel diary</p>
                <h1 class="cover-title">666’s Space</h1>
                <p class="cover-subtitle">welcome to my atelier</p>
                <span class="cover-caption">666의 저장소 · i LoVe Y♥U</span>
              </div>
              <div class="cover-notes" aria-label="커버 메모">
                <div class="paper-note">
                  <small>dear atelier</small>
                  keep pretty prompts, tiny html pieces, and soft story notes in one quiet scrapbook.
                </div>
                <div class="music-player" aria-label="작은 음악 플레이어 장식">
                  <span class="disc" aria-hidden="true"></span>
                  <span class="track">i LoVe Y♥U / private stationery</span>
                  <span class="controls" aria-hidden="true">prev · play · next</span>
                </div>
              </div>
              <div class="side-character">
                <div class="polaroid">
                  <img id="coverSideImage" src="assets/default-side.svg" alt="작은 캐릭터 이미지" />
                  <div class="caption">side visual</div>
                </div>
                <button class="btn tiny" data-edit-only data-change-side type="button">이미지 변경</button>
              </div>
              <div class="enter-panel">
                <span class="lock-pill" data-lock-state>보기 모드</span>
                <button class="btn ghost" data-lock-toggle type="button">잠금 해제</button>
                <button class="btn primary" data-enter type="button">Enter Atelier</button>
              </div>
            </div>
          </section>
        </main>
      `;

      await updateCoverImages(app);
      ns.Utils.qs("[data-change-main]", app).addEventListener("click", () => chooseCoverImage("cover-main", "main", app));
      ns.Utils.qs("[data-change-side]", app).addEventListener("click", () => chooseCoverImage("cover-side", "side", app));
      ns.Utils.qs("[data-enter]", app).addEventListener("click", () => ns.Router.showDiary("prompts"));
      ns.Lock.bind(app);
    },
  };

  ns.Cover = Cover;
})();
