(function () {
  const ns = (window.Space666 = window.Space666 || {});

  const MENUS = [
    { id: "prompts", label: "프롬프트 보관소", icon: "♡" },
    { id: "html", label: "HTML 스튜디오", icon: "◇" },
    { id: "style", label: "제작 스튜디오", icon: "✦" },
    { id: "settings", label: "설정 및 백업", icon: "☆" },
  ];

  const PROFILE_MESSAGE_KEY = "space666:profileStatusMessage";

  function profileMessage() {
    return localStorage.getItem(PROFILE_MESSAGE_KEY) || "Today's Atelier";
  }

  function updateProfileMessageText() {
    ns.Utils.qsa("[data-profile-message]").forEach((node) => {
      node.textContent = profileMessage();
      node.title = profileMessage();
    });
  }

  function openProfileMessageEditor() {
    if (!ns.Lock.require("프로필 한 줄 메시지를 수정")) return;
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `
      <section class="modal-box" role="dialog" aria-modal="true" aria-labelledby="profileMessageTitle">
        <h2 id="profileMessageTitle">프로필 한 줄 메시지</h2>
        <p>최대 40자까지 한 줄로 저장됩니다.</p>
        <label>메시지
          <input id="profileMessageInput" maxlength="40" placeholder="오늘도 천천히 만드는 중" />
        </label>
        <div class="tag" style="margin-top:10px;"><span id="profileMessageCount">0</span>/40</div>
        <div class="button-row" style="margin-top:14px;">
          <button class="btn primary" data-profile-save type="button">저장</button>
          <button class="btn ghost" data-profile-default type="button">기본 문구</button>
          <button class="btn ghost" data-profile-cancel type="button">취소</button>
        </div>
      </section>
    `;
    document.body.appendChild(backdrop);
    const input = ns.Utils.qs("#profileMessageInput", backdrop);
    const count = ns.Utils.qs("#profileMessageCount", backdrop);
    input.value = profileMessage();
    const refreshCount = () => {
      input.value = input.value.replace(/\r?\n/g, " ").slice(0, 40);
      count.textContent = String(input.value.length);
    };
    const close = () => backdrop.remove();
    const save = (value) => {
      const clean = String(value || "").replace(/\s+/g, " ").trim() || "Today's Atelier";
      localStorage.setItem(PROFILE_MESSAGE_KEY, clean.slice(0, 40));
      updateProfileMessageText();
      ns.Utils.toast("프로필 메시지를 저장했어요");
      close();
    };
    input.addEventListener("input", refreshCount);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        save(input.value);
      }
      if (event.key === "Escape") close();
    });
    ns.Utils.qs("[data-profile-save]", backdrop).addEventListener("click", () => save(input.value));
    ns.Utils.qs("[data-profile-default]", backdrop).addEventListener("click", () => save("Today's Atelier"));
    ns.Utils.qs("[data-profile-cancel]", backdrop).addEventListener("click", close);
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) close();
    });
    refreshCount();
    setTimeout(() => input.focus(), 0);
  }

  const Router = {
    currentMenu: "prompts",

    async start() {
      const last = localStorage.getItem("space666:lastScreen") || "cover";
      if (last === "diary") {
        await Router.showDiary(localStorage.getItem("space666:currentMenu") || "prompts");
      } else {
        await Router.showCover();
      }
    },

    async showCover() {
      localStorage.setItem("space666:lastScreen", "cover");
      await ns.Cover.render();
    },

    async showDiary(menuId = "prompts") {
      Router.currentMenu = MENUS.some((menu) => menu.id === menuId) ? menuId : "prompts";
      localStorage.setItem("space666:lastScreen", "diary");
      localStorage.setItem("space666:currentMenu", Router.currentMenu);

      const app = document.getElementById("app");
      app.innerHTML = `
        <main class="diary-shell">
          <header class="topbar">
            <div class="brand-lockup">
              <div class="brand-mark">666</div>
              <div class="brand-copy">
                <strong>666's Space</strong>
                <span>666의 저장소 · i LoVe Y♥U</span>
              </div>
            </div>
            <div class="button-row">
              <span class="lock-pill" data-lock-state>보기 모드</span>
              <button class="btn ghost tiny" data-cover-button type="button">커버</button>
              <button class="btn primary tiny" data-lock-toggle type="button">잠금 해제</button>
            </div>
          </header>

          <section class="diary-book" aria-label="다이어리 작업 화면">
            <aside class="diary-page left-page">
              <div class="left-profile">
                <div class="polaroid">
                  <img id="sidebarCoverImage" src="assets/default-main.svg" alt="대표 캐릭터" />
                  <div class="caption profile-caption">
                    <span data-profile-message title="${ns.Utils.escapeHtml(profileMessage())}">${ns.Utils.escapeHtml(profileMessage())}</span>
                    <button class="profile-message-edit" data-profile-message-edit data-edit-only type="button" aria-label="프로필 한 줄 메시지 수정">✎</button>
                  </div>
                </div>
                <nav class="diary-tabs" aria-label="메뉴">
                  ${MENUS.map(
                    (menu) => `
                      <button class="diary-tab" data-menu="${menu.id}" type="button">
                        <span>${menu.icon}</span>
                        <span>${menu.label}</span>
                      </button>
                    `
                  ).join("")}
                </nav>
                <section class="soft-card">
                  <div class="panel-title"><h3>최근 작업</h3></div>
                  <div id="recentList" class="quick-list"></div>
                </section>
                <section class="soft-card">
                  <div class="panel-title"><h3>즐겨찾기</h3></div>
                  <div id="favoriteList" class="quick-list"></div>
                </section>
              </div>
            </aside>
            <div class="ring-binder" aria-hidden="true"></div>
            <section class="diary-page right-page">
              <div id="workspace" class="work-area"></div>
            </section>
          </section>
        </main>
      `;

      ns.Utils.qsa("[data-menu]").forEach((button) => {
        button.addEventListener("click", () => Router.setMenu(button.dataset.menu));
      });
      ns.Utils.qs("[data-cover-button]").addEventListener("click", async () => {
        if (Router.currentMenu === "prompts" && ns.PromptLibrary?.canLeave && !(await ns.PromptLibrary.canLeave())) return;
        await Router.showCover();
      });
      ns.Utils.qs("[data-profile-message-edit]").addEventListener("click", openProfileMessageEditor);
      ns.Lock.bind(app);
      await Router.refreshSidebar();
      await Router.renderCurrent();
    },

    async setMenu(menuId) {
      if (Router.currentMenu === "prompts" && menuId !== "prompts" && ns.PromptLibrary?.canLeave) {
        if (!(await ns.PromptLibrary.canLeave())) return;
      }
      Router.currentMenu = menuId;
      localStorage.setItem("space666:currentMenu", menuId);
      await Router.renderCurrent();
    },

    async renderCurrent() {
      ns.Utils.qsa("[data-menu]").forEach((button) => {
        button.classList.toggle("active", button.dataset.menu === Router.currentMenu);
      });
      const workspace = ns.Utils.qs("#workspace");
      if (!workspace) return;
      if (Router.currentMenu === "prompts") await ns.PromptLibrary.render(workspace);
      if (Router.currentMenu === "html") await ns.HtmlStudio.render(workspace);
      if (Router.currentMenu === "style") await ns.StyleStudio.render(workspace);
      if (Router.currentMenu === "settings") await ns.Backup.render(workspace);
      ns.Lock.applyGate(document);
    },

    async refreshSidebar() {
      const image = ns.Utils.qs("#sidebarCoverImage");
      if (image) image.src = await ns.Storage.imageUrl("cover-main", "main");
      updateProfileMessageText();

      const prompts = (await ns.Storage.getAll("prompts")).sort((a, b) =>
        String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || ""))
      );
      const recent = prompts.slice(0, 4);
      const favorites = prompts.filter((item) => item.favorite).slice(0, 4);
      const recentList = ns.Utils.qs("#recentList");
      const favoriteList = ns.Utils.qs("#favoriteList");
      if (recentList) {
        recentList.innerHTML = recent.length
          ? recent.map((item) => `<div class="quick-item"><strong>${ns.Utils.escapeHtml(item.title)}</strong><span>${ns.Utils.escapeHtml(item.category || "분류 없음")}</span></div>`).join("")
          : `<div class="empty-state">최근 저장한 프롬프트가 여기에 보여요.</div>`;
      }
      if (favoriteList) {
        favoriteList.innerHTML = favorites.length
          ? favorites.map((item) => `<div class="quick-item"><strong>♥ ${ns.Utils.escapeHtml(item.title)}</strong><span>${ns.Utils.escapeHtml((item.tags || []).slice(0, 3).join(", "))}</span></div>`).join("")
          : `<div class="empty-state">즐겨찾기한 카드가 생기면 붙여둘게요.</div>`;
      }
    },
  };

  ns.Router = Router;
})();
