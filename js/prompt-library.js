(function () {
  const ns = (window.Space666 = window.Space666 || {});
  let state = {
    root: null,
    prompts: [],
    view: "list",
    editingId: null,
    draft: null,
    originalDraftJson: "",
    highlightId: "",
    filters: { search: "", category: "", tag: "", favorite: false, sort: "updated", viewMode: "card" },
    lastHash: "",
    revertingHash: false,
  };

  function newPrompt() {
    const now = new Date().toISOString();
    return {
      id: ns.Utils.uid("prompt"),
      title: "",
      imageId: "",
      category: "",
      tags: [],
      basePrompt: "",
      additions: [],
      note: "",
      favorite: false,
      createdAt: now,
      updatedAt: now,
    };
  }

  function clonePrompt(record) {
    return {
      ...record,
      tags: [...(record.tags || [])],
      additions: (record.additions || []).map((item) => ({ ...item })),
    };
  }

  async function loadPrompts() {
    state.prompts = await ns.Storage.getAll("prompts");
  }

  function parseRoute() {
    const hash = window.location.hash || "";
    if (hash.startsWith("#prompt-new")) return { view: "new", id: null };
    if (hash.startsWith("#prompt-edit")) {
      const query = hash.split("?")[1] || "";
      return { view: "edit", id: new URLSearchParams(query).get("id") };
    }
    return { view: "list", id: null };
  }

  function setRoute(view, id) {
    if (view === "new") window.location.hash = "prompt-new";
    else if (view === "edit" && id) window.location.hash = `prompt-edit?id=${encodeURIComponent(id)}`;
    else window.location.hash = "prompt-library";
  }

  function filteredPrompts() {
    const search = state.filters.search.trim().toLowerCase();
    const tag = state.filters.tag.trim().toLowerCase();
    let list = [...state.prompts];
    if (search) {
      list = list.filter((item) =>
        [item.title, item.category, item.basePrompt, item.note, ...(item.tags || [])].join(" ").toLowerCase().includes(search)
      );
    }
    if (state.filters.category) list = list.filter((item) => item.category === state.filters.category);
    if (tag) list = list.filter((item) => (item.tags || []).some((one) => one.toLowerCase().includes(tag)));
    if (state.filters.favorite) list = list.filter((item) => item.favorite);
    if (state.filters.sort === "title") {
      list.sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "ko"));
    } else {
      list.sort((a, b) => String(b.updatedAt || a.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")));
    }
    return list;
  }

  function promptFullText(record, mode = "all") {
    if (!record) return "";
    if (mode === "base") return record.basePrompt || "";
    return ns.Utils.joinPromptParts([record.basePrompt, ...(record.additions || []).map((item) => item.text)]);
  }

  function selectedAdditionTexts() {
    return ns.Utils.qsa("[data-addition-select]:checked").map((box) => {
      const item = (state.draft.additions || []).find((addition) => addition.id === box.dataset.additionSelect);
      return item ? item.text : "";
    });
  }

  function readForm() {
    const additions = ns.Utils.qsa("[data-addition-item]").map((node) => ({
      id: node.dataset.additionItem,
      title: ns.Utils.qs("[data-addition-title]", node).value.trim(),
      text: ns.Utils.qs("[data-addition-text]", node).value.trim(),
    }));
    const now = new Date().toISOString();
    return {
      ...state.draft,
      title: ns.Utils.qs("#promptTitle").value.trim() || "이름 없는 프롬프트",
      category: ns.Utils.qs("#promptCategory").value.trim(),
      tags: ns.Utils.parseTags(ns.Utils.qs("#promptTags").value),
      basePrompt: ns.Utils.qs("#promptBase").value.trim(),
      note: ns.Utils.qs("#promptNote").value.trim(),
      favorite: ns.Utils.qs("#promptFavorite").checked,
      additions,
      updatedAt: now,
      createdAt: state.draft.createdAt || now,
    };
  }

  function currentFormJson() {
    if (!state.draft || !ns.Utils.qs("#promptTitle")) return state.originalDraftJson;
    const record = readForm();
    return JSON.stringify({
      title: record.title,
      imageId: record.imageId,
      category: record.category,
      tags: record.tags,
      basePrompt: record.basePrompt,
      additions: record.additions,
      note: record.note,
      favorite: record.favorite,
    });
  }

  async function confirmLeaveIfDirty() {
    if ((state.view === "new" || state.view === "edit") && state.originalDraftJson && currentFormJson() !== state.originalDraftJson) {
      return ns.Utils.confirmDialog("변경사항이 남아 있어요", "저장하지 않은 변경사항을 버리고 이동할까요?", "이동");
    }
    return true;
  }

  async function refresh() {
    if (!state.root) return;
    await loadPrompts();
    const route = parseRoute();
    state.view = route.view;
    state.editingId = route.id;
    if (state.view === "new") renderForm(null);
    else if (state.view === "edit") {
      const record = state.prompts.find((item) => item.id === state.editingId);
      if (record) renderForm(record);
      else renderList();
    } else {
      renderList();
    }
    ns.Lock.applyGate(state.root);
  }

  async function renderFilters() {
    const categories = [...new Set(state.prompts.map((item) => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
    const select = ns.Utils.qs("#promptCategoryFilter");
    if (!select) return;
    select.innerHTML = `<option value="">모든 카테고리</option>${categories
      .map((cat) => `<option value="${ns.Utils.escapeHtml(cat)}">${ns.Utils.escapeHtml(cat)}</option>`)
      .join("")}`;
    select.value = state.filters.category;
  }

  async function imageFor(record) {
    return ns.Storage.imageUrl(record.imageId, "main");
  }

  async function renderCards() {
    const target = ns.Utils.qs("#promptCards");
    if (!target) return;
    const list = filteredPrompts();
    target.classList.toggle("prompt-list-view", state.filters.viewMode === "list");
    target.classList.toggle("prompt-card-view", state.filters.viewMode === "card");
    if (!list.length) {
      target.innerHTML = `<div class="empty-state">조건에 맞는 프롬프트가 없어요.<br />잠금 해제 후 새 프롬프트를 등록할 수 있어요.</div>`;
      return;
    }
    target.innerHTML = list
      .map((item) => {
        const preview = ns.Utils.escapeHtml(ns.Utils.normalizePromptPart(item.basePrompt || "").slice(0, 140));
        const tags = (item.tags || []).slice(0, 6).map((tag) => `<span class="tag">#${ns.Utils.escapeHtml(tag)}</span>`).join("");
        const highlight = item.id === state.highlightId ? " highlight-card" : "";
        if (state.filters.viewMode === "list") {
          return `
            <article class="sticker-card prompt-list-row${highlight}" data-card="${item.id}">
              <img data-card-image="${item.id}" src="assets/default-main.svg" alt="${ns.Utils.escapeHtml(item.title || "프롬프트 이미지")}" />
              <div class="prompt-row-main">
                <strong>${item.favorite ? "♥ " : ""}${ns.Utils.escapeHtml(item.title || "이름 없는 프롬프트")}</strong>
                <span>${ns.Utils.escapeHtml(item.category || "분류 없음")} · ${ns.Utils.formatDate(item.updatedAt || item.createdAt)}</span>
              </div>
              <div class="button-row">
                <button class="btn tiny ghost" data-toggle-favorite="${item.id}" data-edit-only type="button">${item.favorite ? "즐겨찾기 해제" : "즐겨찾기"}</button>
                <button class="btn tiny" data-copy-all="${item.id}" type="button">복사</button>
                <button class="btn tiny ghost" data-edit-prompt="${item.id}" type="button">수정</button>
              </div>
            </article>
          `;
        }
        return `
          <article class="sticker-card prompt-card${highlight}" data-card="${item.id}">
            <img data-card-image="${item.id}" src="assets/default-main.svg" alt="${ns.Utils.escapeHtml(item.title || "프롬프트 이미지")}" />
            <div>
              <h3>${item.favorite ? "♥ " : ""}${ns.Utils.escapeHtml(item.title || "이름 없는 프롬프트")}</h3>
              <p>${ns.Utils.escapeHtml(item.category || "분류 없음")}</p>
            </div>
            <div class="tag-row">${tags || `<span class="tag">태그 없음</span>`}</div>
            <p class="prompt-preview">${preview || "베이스 프롬프트 미리보기가 비어 있어요."}</p>
            <div class="button-row">
              <button class="btn tiny ghost" data-toggle-favorite="${item.id}" data-edit-only type="button">${item.favorite ? "즐겨찾기 해제" : "즐겨찾기"}</button>
              <button class="btn tiny" data-copy-all="${item.id}" type="button">전체 복사</button>
              <button class="btn tiny ghost" data-edit-prompt="${item.id}" type="button">수정</button>
              <button class="btn tiny ghost" data-clone-prompt="${item.id}" data-edit-only type="button">복제</button>
              <button class="btn tiny ghost" data-delete-prompt="${item.id}" data-edit-only type="button">삭제</button>
            </div>
          </article>
        `;
      })
      .join("");
    for (const item of list) {
      const image = ns.Utils.qs(`[data-card-image="${CSS.escape(item.id)}"]`);
      if (image) image.src = await imageFor(item);
    }
    ns.Lock.applyGate(target);
  }

  async function renderList() {
    state.draft = null;
    state.originalDraftJson = "";
    state.root.innerHTML = `
      <section class="work-area">
        <div class="panel-title">
          <div>
            <h2>프롬프트 보관소</h2>
            <span class="tag">저장된 프롬프트 ${state.prompts.length}개</span>
          </div>
          <button id="newPrompt" class="btn primary" data-edit-only type="button">새 프롬프트 등록</button>
        </div>

        <section class="soft-card">
          <div class="stack">
            <div class="field-grid">
              <label>검색
                <input id="promptSearch" value="${ns.Utils.escapeHtml(state.filters.search)}" placeholder="제목, 태그, 프롬프트 검색" />
              </label>
              <label>태그 필터
                <input id="promptTagFilter" value="${ns.Utils.escapeHtml(state.filters.tag)}" placeholder="예: cute, 배경" />
              </label>
            </div>
            <div class="field-grid">
              <label>카테고리
                <select id="promptCategoryFilter"></select>
              </label>
              <label>정렬
                <select id="promptSort">
                  <option value="updated">최근 수정순</option>
                  <option value="title">제목순</option>
                </select>
              </label>
            </div>
            <div class="button-row">
              <label class="tag"><input id="favoriteOnly" type="checkbox" ${state.filters.favorite ? "checked" : ""} /> 즐겨찾기만 보기</label>
              <button class="btn tiny ${state.filters.viewMode === "card" ? "primary" : "ghost"}" data-view-mode="card" type="button">카드형</button>
              <button class="btn tiny ${state.filters.viewMode === "list" ? "primary" : "ghost"}" data-view-mode="list" type="button">목록형</button>
            </div>
          </div>
        </section>

        <section>
          <div id="promptCards" class="card-grid prompt-card-view"></div>
        </section>
      </section>
    `;
    await renderFilters();
    ns.Utils.qs("#promptSort").value = state.filters.sort;
    bindList();
    await renderCards();
  }

  async function setDraft(record) {
    state.draft = record ? clonePrompt(record) : newPrompt();
    ns.Utils.qs("#promptTitle").value = state.draft.title || "";
    ns.Utils.qs("#promptCategory").value = state.draft.category || "";
    ns.Utils.qs("#promptTags").value = ns.Utils.tagsToText(state.draft.tags);
    ns.Utils.qs("#promptBase").value = state.draft.basePrompt || "";
    ns.Utils.qs("#promptNote").value = state.draft.note || "";
    ns.Utils.qs("#promptFavorite").checked = Boolean(state.draft.favorite);
    ns.Utils.qs("#promptImagePreview").src = await ns.Storage.imageUrl(state.draft.imageId, "main");
    renderAdditions();
    state.originalDraftJson = currentFormJson();
    ns.Lock.applyGate(state.root);
  }

  function renderForm(record) {
    const isEdit = Boolean(record);
    state.root.innerHTML = `
      <section class="work-area">
        <div class="panel-title">
          <div>
            <button class="btn tiny ghost" data-back-list type="button">← 목록으로</button>
            <h2>${isEdit ? "프롬프트 수정" : "새 프롬프트 등록"}</h2>
          </div>
          <div class="button-row">
            ${isEdit ? `<button id="deletePrompt" class="btn ghost" data-edit-only type="button">삭제</button>` : ""}
            <button id="cancelPrompt" class="btn ghost" type="button">취소</button>
            <button id="savePrompt" class="btn primary" data-edit-only type="button">저장</button>
          </div>
        </div>

        <section class="soft-card prompt-editor-wide">
          <div class="html-grid">
            <div class="stack">
              <div class="polaroid">
                <img id="promptImagePreview" src="assets/default-main.svg" alt="프롬프트 대표 이미지" />
                <div class="caption">Prompt Image</div>
              </div>
              <button id="changePromptImage" class="btn tiny" data-edit-only type="button">대표 이미지 변경</button>
            </div>
            <div class="stack">
              <div class="field-grid">
                <label>제목
                  <input id="promptTitle" data-edit-only placeholder="예: 딸기빛 캐릭터 프롬프트" />
                </label>
                <label>카테고리
                  <input id="promptCategory" data-edit-only placeholder="예: NovelAI" />
                </label>
              </div>
              <label>사용자 태그
                <input id="promptTags" data-edit-only placeholder="쉼표나 공백으로 구분" />
              </label>
              <label class="tag">
                <input id="promptFavorite" data-edit-only type="checkbox" />
                즐겨찾기
              </label>
              <label>베이스 프롬프트
                <textarea id="promptBase" data-edit-only placeholder="프롬프트를 통째로 붙여 넣으세요"></textarea>
              </label>
              <div class="button-row">
                <button id="copyBaseCurrent" class="btn tiny" type="button">베이스만 복사</button>
                <button id="copySelectedCurrent" class="btn tiny" type="button">선택 추가만 복사</button>
                <button id="copyBaseSelectedCurrent" class="btn tiny" type="button">베이스+선택 복사</button>
                <button id="copyAllCurrent" class="btn tiny" type="button">베이스+전체 복사</button>
              </div>
            </div>
          </div>
          <hr class="divider" />
          <div class="panel-title">
            <h3>추가 프롬프트</h3>
            <button id="addAddition" class="btn tiny" data-edit-only type="button">추가 프롬프트 추가</button>
          </div>
          <div id="additionList" class="stack"></div>
          <label>개인 메모
            <textarea id="promptNote" data-edit-only placeholder="개인용 메모"></textarea>
          </label>
        </section>
      </section>
    `;
    setDraft(record);
    bindForm();
  }

  function renderAdditions() {
    const target = ns.Utils.qs("#additionList");
    if (!target) return;
    const additions = state.draft.additions || [];
    target.innerHTML = additions.length
      ? additions
          .map(
            (item, index) => `
              <section class="addition-item" data-addition-item="${item.id}">
                <div class="button-row">
                  <label class="tag"><input type="checkbox" data-addition-select="${item.id}" /> 복사 선택</label>
                  <button class="btn tiny ghost" data-copy-addition="${item.id}" type="button">개별 복사</button>
                  <button class="btn tiny ghost" data-move-addition="${item.id}" data-dir="-1" data-edit-only type="button" ${index === 0 ? "disabled" : ""}>위로</button>
                  <button class="btn tiny ghost" data-move-addition="${item.id}" data-dir="1" data-edit-only type="button" ${index === additions.length - 1 ? "disabled" : ""}>아래로</button>
                  <button class="btn tiny ghost" data-delete-addition="${item.id}" data-edit-only type="button">삭제</button>
                </div>
                <label>추가 프롬프트 제목
                  <input data-addition-title data-edit-only value="${ns.Utils.escapeHtml(item.title || "")}" placeholder="예: 표정 보정" />
                </label>
                <label>추가 프롬프트
                  <textarea data-addition-text data-edit-only placeholder="추가로 붙일 프롬프트를 입력하세요">${ns.Utils.escapeHtml(item.text || "")}</textarea>
                </label>
              </section>
            `
          )
          .join("")
      : `<div class="empty-state">추가 프롬프트는 필요한 만큼 붙일 수 있어요.</div>`;
  }

  async function saveDraft() {
    if (!ns.Lock.require("저장")) return;
    const record = readForm();
    await ns.Storage.put("prompts", record);
    state.draft = record;
    state.originalDraftJson = currentFormJson();
    state.highlightId = record.id;
    await ns.Router.refreshSidebar();
    ns.Utils.toast("프롬프트를 저장했어요 ✦");
    setRoute("list");
  }

  async function deletePrompt(id) {
    if (!ns.Lock.require("삭제")) return;
    const record = state.prompts.find((item) => item.id === id) || state.draft;
    if (!record) return;
    if (!(await ns.Utils.confirmDialog("프롬프트 삭제", `"${record.title || "이름 없는 프롬프트"}" 카드를 삭제할까요?`, "삭제"))) return;
    await ns.Storage.delete("prompts", record.id);
    state.originalDraftJson = "";
    ns.Utils.toast("프롬프트를 삭제했어요");
    if (state.view === "edit") setRoute("list");
    else await refresh();
    await ns.Router.refreshSidebar();
  }

  async function clonePromptRecord(id) {
    if (!ns.Lock.require("복제")) return;
    const record = state.prompts.find((item) => item.id === id);
    if (!record) return;
    const now = new Date().toISOString();
    const copy = {
      ...clonePrompt(record),
      id: ns.Utils.uid("prompt"),
      title: `${record.title || "이름 없는 프롬프트"} 복사본`,
      createdAt: now,
      updatedAt: now,
    };
    await ns.Storage.put("prompts", copy);
    state.highlightId = copy.id;
    ns.Utils.toast("프롬프트를 복제했어요");
    await refresh();
  }

  async function toggleFavorite(id) {
    if (!ns.Lock.require("즐겨찾기를 변경")) return;
    const record = state.prompts.find((item) => item.id === id);
    if (!record) return;
    await ns.Storage.put("prompts", { ...record, favorite: !record.favorite, updatedAt: new Date().toISOString() });
    await refresh();
    await ns.Router.refreshSidebar();
  }

  async function changeImage() {
    if (!ns.Lock.require("이미지를 변경")) return;
    const file = await ns.Utils.pickImage();
    if (!file) return;
    const dataUrl = await ns.Utils.readFileAsDataURL(file);
    const imageId = `prompt-image-${state.draft.id}`;
    await ns.Storage.saveImage(imageId, file, dataUrl);
    state.draft.imageId = imageId;
    ns.Utils.qs("#promptImagePreview").src = dataUrl;
    ns.Utils.toast("프롬프트 이미지가 준비됐어요. 저장을 눌러 확정해 주세요.");
  }

  function addAddition() {
    if (!ns.Lock.require("추가")) return;
    state.draft = readForm();
    state.draft.additions.push({ id: ns.Utils.uid("addition"), title: "", text: "" });
    renderAdditions();
    ns.Lock.applyGate(state.root);
  }

  function deleteAddition(id) {
    if (!ns.Lock.require("삭제")) return;
    state.draft = readForm();
    state.draft.additions = state.draft.additions.filter((item) => item.id !== id);
    renderAdditions();
    ns.Lock.applyGate(state.root);
  }

  function moveAddition(id, dir) {
    if (!ns.Lock.require("순서 변경")) return;
    state.draft = readForm();
    const index = state.draft.additions.findIndex((item) => item.id === id);
    const next = index + Number(dir);
    if (index < 0 || next < 0 || next >= state.draft.additions.length) return;
    const [item] = state.draft.additions.splice(index, 1);
    state.draft.additions.splice(next, 0, item);
    renderAdditions();
    ns.Lock.applyGate(state.root);
  }

  function bindList() {
    ns.Utils.qs("#newPrompt").addEventListener("click", () => setRoute("new"));
    ns.Utils.qs("#promptSearch").addEventListener("input", ns.Utils.debounce(async (event) => {
      state.filters.search = event.target.value;
      await renderCards();
    }));
    ns.Utils.qs("#promptCategoryFilter").addEventListener("change", async (event) => {
      state.filters.category = event.target.value;
      await renderCards();
    });
    ns.Utils.qs("#promptTagFilter").addEventListener("input", ns.Utils.debounce(async (event) => {
      state.filters.tag = event.target.value;
      await renderCards();
    }));
    ns.Utils.qs("#favoriteOnly").addEventListener("change", async (event) => {
      state.filters.favorite = event.target.checked;
      await renderCards();
    });
    ns.Utils.qs("#promptSort").addEventListener("change", async (event) => {
      state.filters.sort = event.target.value;
      await renderCards();
    });
    ns.Utils.qsa("[data-view-mode]").forEach((button) => {
      button.addEventListener("click", async () => {
        state.filters.viewMode = button.dataset.viewMode;
        await renderList();
      });
    });
  }

  function bindForm() {
    ns.Utils.qs("[data-back-list]").addEventListener("click", async () => {
      if (await confirmLeaveIfDirty()) setRoute("list");
    });
    ns.Utils.qs("#cancelPrompt").addEventListener("click", async () => {
      if (await confirmLeaveIfDirty()) setRoute("list");
    });
    ns.Utils.qs("#savePrompt").addEventListener("click", saveDraft);
    const deleteButton = ns.Utils.qs("#deletePrompt");
    if (deleteButton) deleteButton.addEventListener("click", () => deletePrompt(state.draft.id));
    ns.Utils.qs("#changePromptImage").addEventListener("click", changeImage);
    ns.Utils.qs("#addAddition").addEventListener("click", addAddition);
    ns.Utils.qs("#copyBaseCurrent").addEventListener("click", () => ns.Utils.copyText(ns.Utils.qs("#promptBase").value, "프롬프트를 복사했어요 ✦"));
    ns.Utils.qs("#copySelectedCurrent").addEventListener("click", () => ns.Utils.copyText(ns.Utils.joinPromptParts(selectedAdditionTexts()), "프롬프트를 복사했어요 ✦"));
    ns.Utils.qs("#copyBaseSelectedCurrent").addEventListener("click", () => ns.Utils.copyText(ns.Utils.joinPromptParts([ns.Utils.qs("#promptBase").value, ...selectedAdditionTexts()]), "프롬프트를 복사했어요 ✦"));
    ns.Utils.qs("#copyAllCurrent").addEventListener("click", () => {
      state.draft = readForm();
      ns.Utils.copyText(promptFullText(state.draft), "프롬프트를 복사했어요 ✦");
    });
  }

  function bindRoot(root) {
    root.addEventListener("click", async (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.editPrompt) setRoute("edit", button.dataset.editPrompt);
      if (button.dataset.copyAll) {
        const record = state.prompts.find((item) => item.id === button.dataset.copyAll);
        ns.Utils.copyText(promptFullText(record), "프롬프트를 복사했어요 ✦");
      }
      if (button.dataset.deletePrompt) await deletePrompt(button.dataset.deletePrompt);
      if (button.dataset.clonePrompt) await clonePromptRecord(button.dataset.clonePrompt);
      if (button.dataset.toggleFavorite) await toggleFavorite(button.dataset.toggleFavorite);
      if (button.dataset.copyAddition) {
        const item = readForm().additions.find((addition) => addition.id === button.dataset.copyAddition);
        if (item) ns.Utils.copyText(item.text, "프롬프트를 복사했어요 ✦");
      }
      if (button.dataset.deleteAddition) deleteAddition(button.dataset.deleteAddition);
      if (button.dataset.moveAddition) moveAddition(button.dataset.moveAddition, button.dataset.dir);
    });
  }

  async function onHashChange() {
    if (!state.root) return;
    if (state.revertingHash) {
      state.revertingHash = false;
      return;
    }
    if (!(await confirmLeaveIfDirty())) {
      state.revertingHash = true;
      window.location.hash = state.lastHash || "prompt-library";
      return;
    }
    await refresh();
    state.lastHash = window.location.hash || "prompt-library";
  }

  const PromptLibrary = {
    async render(root) {
      state.root = root;
      window.removeEventListener("hashchange", onHashChange);
      window.addEventListener("hashchange", onHashChange);
      bindRoot(root);
      const route = parseRoute();
      if (!window.location.hash.startsWith("#prompt-")) {
        state.view = "list";
      } else {
        state.view = route.view;
        state.editingId = route.id;
      }
      state.lastHash = window.location.hash || "prompt-library";
      await refresh();
    },

    async canLeave() {
      return confirmLeaveIfDirty();
    },
  };

  ns.PromptLibrary = PromptLibrary;
})();
