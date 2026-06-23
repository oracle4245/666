(function () {
  const ns = (window.Space666 = window.Space666 || {});
  let activeTab = "editor";
  let lastSaved = "";
  let activeRule = null;
  let materialEditId = "";
  let lastGenerated = null;

  function sanitizeHtml(code) {
    return ns.HtmlGenerator.sanitizeHtml(code);
  }

  function allIssues(results) {
    if (!results) return [];
    return [...(results.errors || []), ...(results.warnings || []), ...(results.infos || []), ...(results.suggestions || [])];
  }

  function renderResults(results, selector = "#htmlResults") {
    const target = ns.Utils.qs(selector);
    if (!target) return;
    const all = allIssues(results);
    target.innerHTML = all.length
      ? all
          .map(
            (item) => `
              <div class="result-item ${item.level === "suggestion" ? "info" : item.level}">
                <strong>${ns.Utils.severityLabel(item.level)} · ${ns.Utils.escapeHtml(item.title)}</strong><br />
                ${ns.Utils.escapeHtml(item.message)}
              </div>
            `
          )
          .join("")
      : `<div class="empty-state">검사 결과가 여기에 표시됩니다.</div>`;
  }

  function inspectHtml(code, divSpanOnly = false) {
    return ns.HtmlGenerator.inspectHtml(code, { rule: activeRule || ns.HtmlGenerator.DEFAULT_RULE, divSpanOnly });
  }

  async function loadRule() {
    activeRule = await ns.HtmlGenerator.getActiveRule();
  }

  function updatePreview() {
    const input = ns.Utils.qs("#htmlInput");
    if (!input) return;
    const code = input.value;
    const clean = sanitizeHtml(code);
    ns.Utils.qs("#htmlPreview").srcdoc = clean || "<div style='font-family:sans-serif;padding:16px;color:#777;'>미리보기할 HTML을 입력하세요.</div>";
    renderResults(inspectHtml(code, ns.Utils.qs("#divSpanOnly")?.checked), "#htmlResults");
    ns.Utils.qs("#compareBefore").value = lastSaved;
    ns.Utils.qs("#compareAfter").value = code;
  }

  function oneLine(code) {
    return String(code || "").replace(/>\s+</g, "><").replace(/\s+/g, " ").trim();
  }

  function tidyBreaks(code) {
    return String(code || "").replace(/>\s+</g, ">\n<").replace(/\n{3,}/g, "\n\n").trim();
  }

  function indentHtml(code) {
    const lines = tidyBreaks(code).split("\n");
    let depth = 0;
    return lines
      .map((line) => {
        const trimmed = line.trim();
        if (/^<\//.test(trimmed)) depth = Math.max(0, depth - 1);
        const out = `${"  ".repeat(depth)}${trimmed}`;
        if (/^<[^!?/][^>]*[^/]>$/.test(trimmed) && !/^<(br|hr|img|input|meta|link)\b/i.test(trimmed)) depth += 1;
        return out;
      })
      .join("\n");
  }

  function pickJsonFile() {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "application/json,.json";
      input.addEventListener("change", () => resolve(input.files && input.files[0]));
      input.click();
    });
  }

  async function renderRecent() {
    const target = ns.Utils.qs("#htmlRecent");
    if (!target) return;
    const list = (await ns.Storage.getAll("htmlSnippets"))
      .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")))
      .slice(0, 12);
    target.innerHTML = list.length
      ? list
          .map(
            (item) => `
              <div class="saved-item">
                <strong>${ns.Utils.escapeHtml(item.title)}</strong>
                <span>${ns.Utils.formatDate(item.updatedAt)}</span>
                <div class="button-row">
                  <button class="btn tiny ghost" data-load-html="${item.id}" type="button">불러오기</button>
                  <button class="btn tiny ghost" data-copy-html="${item.id}" type="button">복사</button>
                  <button class="btn tiny ghost" data-code-to-material="${item.id}" data-edit-only type="button">재료 등록</button>
                  <button class="btn tiny ghost" data-delete-html="${item.id}" data-edit-only type="button">삭제</button>
                </div>
              </div>
            `
          )
          .join("")
      : `<div class="empty-state">저장한 HTML이 여기에 모입니다.</div>`;
    ns.Lock.applyGate(target);
  }

  async function saveHtml() {
    if (!ns.Lock.require("저장")) return;
    const now = new Date().toISOString();
    const code = ns.Utils.qs("#htmlInput").value;
    const title = ns.Utils.qs("#htmlTitle").value.trim() || `HTML ${new Date().toLocaleString("ko-KR")}`;
    const record = { id: ns.Utils.uid("html"), title, code, createdAt: now, updatedAt: now };
    await ns.Storage.put("htmlSnippets", record);
    lastSaved = code;
    await renderRecent();
    updatePreview();
    ns.Utils.toast("HTML을 저장했어요");
  }

  async function saveCodeAsMaterial(code, title = "") {
    if (!ns.Lock.require("HTML 재료를 등록")) return;
    const name = await ns.Utils.promptDialog("HTML 재료 등록", "이 코드 조각의 이름을 입력해 주세요.", "text", title || "새 HTML 재료");
    if (!name) return;
    const material = ns.HtmlGenerator.makeMaterialFromCode({
      name,
      category: "card",
      code,
      tags: ["user"],
      families: ["사용자 재료"],
      requiredVars: Array.from(new Set((String(code).match(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g) || []).map((token) => token.replace(/[{}]/g, "").trim()))),
    });
    await ns.Storage.put("htmlMaterials", material);
    ns.Utils.toast("HTML 재료실에 등록했어요");
  }

  function bindEditor(root) {
    const input = ns.Utils.qs("#htmlInput");
    input.addEventListener("input", ns.Utils.debounce(updatePreview, 120));
    ns.Utils.qs("#divSpanOnly").addEventListener("change", updatePreview);
    ns.Utils.qs("#copyHtml").addEventListener("click", () => ns.Utils.copyText(input.value, "HTML을 복사했어요"));
    ns.Utils.qs("#tidyBreaks").addEventListener("click", () => {
      input.value = tidyBreaks(input.value);
      updatePreview();
    });
    ns.Utils.qs("#oneLine").addEventListener("click", () => {
      input.value = oneLine(input.value);
      updatePreview();
    });
    ns.Utils.qs("#indentHtml").addEventListener("click", () => {
      input.value = indentHtml(input.value);
      updatePreview();
    });
    ns.Utils.qs("#resetHtml").addEventListener("click", () => {
      if (!ns.Lock.require("초기화")) return;
      input.value = "";
      updatePreview();
    });
    ns.Utils.qs("#saveHtml").addEventListener("click", saveHtml);
    ns.Utils.qs("#saveEditorAsMaterial").addEventListener("click", () => saveCodeAsMaterial(input.value, ns.Utils.qs("#htmlTitle").value.trim()));

    root.addEventListener("click", async (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.loadHtml) {
        const record = await ns.Storage.get("htmlSnippets", button.dataset.loadHtml);
        if (record) {
          ns.Utils.qs("#htmlTitle").value = record.title || "";
          input.value = record.code || "";
          lastSaved = record.code || "";
          updatePreview();
        }
      }
      if (button.dataset.copyHtml) {
        const record = await ns.Storage.get("htmlSnippets", button.dataset.copyHtml);
        if (record) ns.Utils.copyText(record.code, "HTML을 복사했어요");
      }
      if (button.dataset.codeToMaterial) {
        const record = await ns.Storage.get("htmlSnippets", button.dataset.codeToMaterial);
        if (record) await saveCodeAsMaterial(record.code, record.title);
      }
      if (button.dataset.deleteHtml) {
        if (!ns.Lock.require("삭제")) return;
        await ns.Storage.delete("htmlSnippets", button.dataset.deleteHtml);
        await renderRecent();
        ns.Utils.toast("HTML을 삭제했어요");
      }
    });
  }

  function renderEditor(root) {
    root.innerHTML = `
      <div class="html-grid">
        <section class="soft-card">
          <div class="panel-title"><h3>코드 편집</h3></div>
          <div class="stack">
            <label>저장 제목
              <input id="htmlTitle" data-edit-only placeholder="예: 분홍 다이어리 말풍선" />
            </label>
            <label>HTML 입력
              <textarea id="htmlInput" data-edit-only placeholder="<div style=&quot;...&quot;>꾸밈 HTML</div>"></textarea>
            </label>
            <label class="tag">
              <input id="divSpanOnly" type="checkbox" />
              div/span만 허용하는 모드 검사
            </label>
            <div class="button-row">
              <button id="copyHtml" class="btn tiny" type="button">코드 복사</button>
              <button id="tidyBreaks" class="btn tiny ghost" data-edit-only type="button">줄바꿈 정리</button>
              <button id="oneLine" class="btn tiny ghost" data-edit-only type="button">한 줄 코드</button>
              <button id="indentHtml" class="btn tiny ghost" data-edit-only type="button">들여쓰기</button>
              <button id="resetHtml" class="btn tiny ghost" data-edit-only type="button">초기화</button>
              <button id="saveEditorAsMaterial" class="btn tiny ghost" data-edit-only type="button">재료 등록</button>
              <button id="saveHtml" class="btn tiny primary" data-edit-only type="button">저장</button>
            </div>
          </div>
        </section>

        <section class="soft-card iframe-wrap">
          <div class="panel-title"><h3>미리보기와 검사</h3></div>
          <iframe id="htmlPreview" class="preview-frame" sandbox="" title="HTML 미리보기"></iframe>
          <div id="htmlResults" class="result-list" style="margin-top:12px;"></div>
        </section>
      </div>

      <section class="soft-card">
        <div class="panel-title"><h3>최근 HTML 목록</h3></div>
        <div id="htmlRecent" class="saved-list"></div>
      </section>

      <section class="soft-card">
        <div class="panel-title"><h3>수정 전후 비교</h3></div>
        <div class="compare-grid">
          <label>최근 저장본
            <textarea id="compareBefore" readonly></textarea>
          </label>
          <label>현재 편집본
            <textarea id="compareAfter" readonly></textarea>
          </label>
        </div>
      </section>
    `;
    bindEditor(root);
    renderRecent();
    updatePreview();
  }

  async function materialOptions(category) {
    const materials = await ns.Storage.getAll("htmlMaterials");
    return materials
      .filter((item) => item.category === category && item.enabled !== false)
      .sort((a, b) => String(a.name).localeCompare(String(b.name), "ko"))
      .map((item) => `<option value="${ns.Utils.escapeHtml(item.id)}">${ns.Utils.escapeHtml(item.name)}</option>`)
      .join("");
  }

  function paletteOptions() {
    return ns.HtmlGenerator.PALETTES.map((item) => `<option value="${item.id}">${ns.Utils.escapeHtml(item.name)}</option>`).join("");
  }

  function familyOptions() {
    return [`<option value="">자동 선택</option>`, ...ns.HtmlGenerator.DESIGN_FAMILIES.map((item) => `<option value="${ns.Utils.escapeHtml(item)}">${ns.Utils.escapeHtml(item)}</option>`)].join("");
  }

  async function readGeneratorOptions(forceDifferent = false) {
    const manual = {};
    ns.Utils.qsa("[data-manual-material]").forEach((select) => {
      if (select.value) manual[select.dataset.manualMaterial] = select.value;
    });
    return {
      concept: ns.Utils.qs("#htmlConcept").value.trim(),
      title: ns.Utils.qs("#htmlGenTitle").value.trim(),
      content: ns.Utils.qs("#htmlGenContent").value.trim(),
      image: ns.Utils.qs("#htmlGenImage").value.trim(),
      buttonText: ns.Utils.qs("#htmlGenButton").value.trim(),
      designFamily: ns.Utils.qs("#htmlDesignFamily").value,
      diversity: ns.Utils.qs("#htmlDiversity").value,
      paletteMode: ns.Utils.qs("#htmlPaletteMode").value,
      paletteId: ns.Utils.qs("#htmlPaletteId").value,
      background: ns.Utils.qs("#htmlColorBackground").value,
      surface: ns.Utils.qs("#htmlColorSurface").value,
      accent: ns.Utils.qs("#htmlColorAccent").value,
      accent2: ns.Utils.qs("#htmlColorAccent2").value,
      text: ns.Utils.qs("#htmlColorText").value,
      border: ns.Utils.qs("#htmlColorBorder").value,
      forceDifferent,
      manual,
    };
  }

  async function generateHtml(forceDifferent = false) {
    const result = await ns.HtmlGenerator.generate(await readGeneratorOptions(forceDifferent));
    lastGenerated = result;
    ns.Utils.qs("#generatedHtml").value = result.html;
    ns.Utils.qs("#generatedPreview").srcdoc = sanitizeHtml(result.html);
    renderResults(result.results, "#generatedResults");
    const picked = Object.entries(result.picks)
      .filter(([, item]) => item)
      .map(([category, item]) => `<span class="tag">${ns.Utils.escapeHtml(ns.HtmlGenerator.CATEGORY_LABELS[category] || category)}: ${ns.Utils.escapeHtml(item.name)}</span>`)
      .join("");
    ns.Utils.qs("#generatedMeta").innerHTML = `
      <span class="tag">계열: ${ns.Utils.escapeHtml(result.family)}</span>
      <span class="tag">팔레트: ${ns.Utils.escapeHtml(result.palette.name)}</span>
      ${picked}
    `;
  }

  function bindGenerator(root) {
    ns.Utils.qs("#generateHtml").addEventListener("click", () => generateHtml(false));
    ns.Utils.qs("#regenerateHtml").addEventListener("click", () => generateHtml(false));
    ns.Utils.qs("#differentHtml").addEventListener("click", () => generateHtml(true));
    ns.Utils.qs("#copyGeneratedHtml").addEventListener("click", () => ns.Utils.copyText(ns.Utils.qs("#generatedHtml").value, "생성 HTML을 복사했어요"));
    ns.Utils.qs("#insertGeneratedHtml").addEventListener("click", async () => {
      if (!ns.Lock.require("편집기에 넣기")) return;
      const code = ns.Utils.qs("#generatedHtml").value;
      activeTab = "editor";
      await renderBody(root);
      ns.Utils.qs("#htmlInput").value = code;
      updatePreview();
    });
    ns.Utils.qs("#saveGeneratedAsMaterial").addEventListener("click", () => saveCodeAsMaterial(ns.Utils.qs("#generatedHtml").value, lastGenerated?.family || "생성 HTML"));
  }

  async function renderGenerator(root) {
    const manualRows = await Promise.all(
      ["layout", "background", "frame", "header", "body", "button", "imageFrame", "decoration"].map(async (category) => {
        const options = await materialOptions(category);
        return `
          <label>${ns.Utils.escapeHtml(ns.HtmlGenerator.CATEGORY_LABELS[category])}
            <select data-manual-material="${category}">
              <option value="">자동 선택</option>
              ${options}
            </select>
          </label>
        `;
      })
    );
    root.innerHTML = `
      <section class="soft-card">
        <div class="panel-title">
          <h3>HTML 템플릿 생성기</h3>
          <span class="tag">AI 없이 등록 재료와 규칙만 조합</span>
        </div>
        <div class="html-grid">
          <div class="stack">
            <label>원하는 콘셉트
              <input id="htmlConcept" placeholder="예: 병원 차트 느낌의 캐릭터 상태 카드" />
            </label>
            <div class="field-grid">
              <label>제목
                <input id="htmlGenTitle" placeholder="예: Patient File" />
              </label>
              <label>버튼/짧은 문구
                <input id="htmlGenButton" placeholder="예: Open Record" />
              </label>
            </div>
            <label>본문
              <textarea id="htmlGenContent" placeholder="본문 내용이 {{content}} 변수로 들어갑니다."></textarea>
            </label>
            <label>이미지 URL
              <input id="htmlGenImage" placeholder="선택 사항: 이미지 주소" />
            </label>
            <div class="field-grid">
              <label>디자인 계열
                <select id="htmlDesignFamily">${familyOptions()}</select>
              </label>
              <label>다양성
                <select id="htmlDiversity">
                  <option value="stable">안정형</option>
                  <option value="diverse" selected>다양형</option>
                  <option value="wild">실험형</option>
                </select>
              </label>
            </div>
            <div class="field-grid">
              <label>색상 방식
                <select id="htmlPaletteMode">
                  <option value="saved">저장 팔레트</option>
                  <option value="keyword">키워드 기반</option>
                  <option value="random">무작위</option>
                  <option value="analogous">유사색</option>
                  <option value="complementary">보색</option>
                  <option value="triadic">삼색</option>
                  <option value="direct">직접 입력</option>
                </select>
              </label>
              <label>팔레트
                <select id="htmlPaletteId">${paletteOptions()}</select>
              </label>
            </div>
            <div class="field-grid">
              <label>background <input id="htmlColorBackground" type="color" value="#f2eeeb" /></label>
              <label>surface <input id="htmlColorSurface" type="color" value="#fffdfb" /></label>
              <label>accent <input id="htmlColorAccent" type="color" value="#9d7481" /></label>
              <label>accent2 <input id="htmlColorAccent2" type="color" value="#bba7ad" /></label>
              <label>text <input id="htmlColorText" type="color" value="#55484c" /></label>
              <label>border <input id="htmlColorBorder" type="color" value="#d8c8c8" /></label>
            </div>
          </div>
          <div class="stack">
            <div class="panel-title"><h3>수동 조합</h3><span class="tag">비워두면 자동</span></div>
            <div class="field-grid">${manualRows.join("")}</div>
          </div>
        </div>
        <div class="button-row" style="margin-top:12px;">
          <button id="generateHtml" class="btn primary" type="button">생성</button>
          <button id="regenerateHtml" class="btn" type="button">같은 조건으로 다시</button>
          <button id="differentHtml" class="btn ghost" type="button">완전히 다른 디자인</button>
        </div>
      </section>

      <section class="soft-card">
        <div class="panel-title"><h3>생성 결과</h3><div id="generatedMeta" class="tag-row"></div></div>
        <div class="html-grid">
          <div class="stack">
            <textarea id="generatedHtml" placeholder="생성 결과가 여기에 표시됩니다."></textarea>
            <div class="button-row">
              <button id="copyGeneratedHtml" class="btn tiny" type="button">복사</button>
              <button id="insertGeneratedHtml" class="btn tiny ghost" data-edit-only type="button">편집기에 넣기</button>
              <button id="saveGeneratedAsMaterial" class="btn tiny ghost" data-edit-only type="button">재료 등록</button>
            </div>
            <div id="generatedResults" class="result-list"></div>
          </div>
          <iframe id="generatedPreview" class="preview-frame" sandbox="" title="생성 HTML 미리보기"></iframe>
        </div>
      </section>
    `;
    bindGenerator(root);
  }

  async function renderMaterialList() {
    const target = ns.Utils.qs("#materialList");
    if (!target) return;
    const query = (ns.Utils.qs("#materialSearch")?.value || "").toLowerCase();
    const category = ns.Utils.qs("#materialCategoryFilter")?.value || "";
    const onlyEnabled = ns.Utils.qs("#materialEnabledOnly")?.checked;
    let list = await ns.Storage.getAll("htmlMaterials");
    if (query) {
      list = list.filter((item) => [item.name, item.description, item.code, ...(item.tags || []), ...(item.families || [])].join(" ").toLowerCase().includes(query));
    }
    if (category) list = list.filter((item) => item.category === category);
    if (onlyEnabled) list = list.filter((item) => item.enabled !== false);
    list.sort((a, b) => String(a.category).localeCompare(String(b.category), "ko") || String(a.name).localeCompare(String(b.name), "ko"));
    target.innerHTML = list.length
      ? list
          .map(
            (item) => `
              <article class="sticker-card">
                <div class="panel-title">
                  <h3>${ns.Utils.escapeHtml(item.name)}</h3>
                  <span class="tag">${ns.Utils.escapeHtml(ns.HtmlGenerator.CATEGORY_LABELS[item.category] || item.category)}</span>
                </div>
                <p>${ns.Utils.escapeHtml(item.description || "설명 없음")}</p>
                <div class="tag-row">${(item.families || []).slice(0, 4).map((tag) => `<span class="tag">${ns.Utils.escapeHtml(tag)}</span>`).join("")}</div>
                <div class="button-row">
                  <button class="btn tiny" data-edit-material="${item.id}" data-edit-only type="button">수정</button>
                  <button class="btn tiny ghost" data-clone-material="${item.id}" data-edit-only type="button">복제</button>
                  <button class="btn tiny ghost" data-delete-material="${item.id}" data-edit-only type="button">삭제</button>
                </div>
              </article>
            `
          )
          .join("")
      : `<div class="empty-state">조건에 맞는 HTML 재료가 없습니다.</div>`;
    ns.Lock.applyGate(target);
  }

  function blankMaterial() {
    return ns.HtmlGenerator.makeMaterialFromCode({ name: "", category: "card", code: "", families: [], tags: [], enabled: true });
  }

  function categoryOptions(selected = "") {
    return Object.entries(ns.HtmlGenerator.CATEGORY_LABELS)
      .map(([value, label]) => `<option value="${value}" ${value === selected ? "selected" : ""}>${ns.Utils.escapeHtml(label)}</option>`)
      .join("");
  }

  function renderMaterialForm(item = blankMaterial()) {
    materialEditId = item.id || "";
    ns.Utils.qs("#materialForm").innerHTML = `
      <div class="panel-title">
        <h3>${item.id && !item.id.startsWith("html-material-") ? "HTML 재료 수정" : "HTML 재료 등록"}</h3>
        <button id="newMaterial" class="btn tiny ghost" data-edit-only type="button">새 재료</button>
      </div>
      <div class="field-grid">
        <label>재료 이름<input id="materialName" data-edit-only value="${ns.Utils.escapeHtml(item.name || "")}" /></label>
        <label>분류<select id="materialCategory" data-edit-only>${categoryOptions(item.category)}</select></label>
      </div>
      <label>설명<input id="materialDescription" data-edit-only value="${ns.Utils.escapeHtml(item.description || "")}" /></label>
      <label>HTML 코드 조각<textarea id="materialCode" data-edit-only placeholder="<div style=&quot;...&quot;>{{title}}</div>">${ns.Utils.escapeHtml(item.code || "")}</textarea></label>
      <div class="field-grid">
        <label>사용 태그<input id="materialTags" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(item.tags))}" /></label>
        <label>사용 CSS 속성<input id="materialCss" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(item.cssProperties))}" /></label>
        <label>지원 플랫폼<input id="materialPlatform" data-edit-only value="${ns.Utils.escapeHtml(item.platform || "github-pages")}" /></label>
        <label>디자인 계열<input id="materialFamilies" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(item.families))}" /></label>
        <label>함께 쓰기 좋은 재료<input id="materialCompatible" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(item.compatibleMaterials))}" /></label>
        <label>함께 쓰면 안 되는 재료<input id="materialIncompatible" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(item.incompatibleMaterials))}" /></label>
        <label>필수 변수<input id="materialRequiredVars" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(item.requiredVars))}" /></label>
        <label>선택 변수<input id="materialOptionalVars" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(item.optionalVars))}" /></label>
        <label>선택 가중치<input id="materialWeight" data-edit-only type="number" min="1" max="20" value="${Number(item.weight || 3)}" /></label>
        <label class="tag"><input id="materialEnabled" data-edit-only type="checkbox" ${item.enabled !== false ? "checked" : ""} /> 활성화</label>
      </div>
      <div class="button-row">
        <button id="saveMaterial" class="btn primary" data-edit-only type="button">저장</button>
        <button id="previewMaterial" class="btn" type="button">미리보기</button>
      </div>
      <iframe id="materialPreview" class="preview-frame" sandbox="" title="재료 미리보기"></iframe>
    `;
    ns.Utils.qs("#newMaterial").addEventListener("click", () => renderMaterialForm(blankMaterial()));
    ns.Utils.qs("#saveMaterial").addEventListener("click", saveMaterial);
    ns.Utils.qs("#previewMaterial").addEventListener("click", previewMaterial);
    ns.Lock.applyGate(ns.Utils.qs("#materialForm"));
  }

  function readMaterialForm() {
    return ns.HtmlGenerator.makeMaterialFromCode({
      id: materialEditId || undefined,
      name: ns.Utils.qs("#materialName").value.trim() || "새 HTML 재료",
      category: ns.Utils.qs("#materialCategory").value,
      description: ns.Utils.qs("#materialDescription").value.trim(),
      code: ns.Utils.qs("#materialCode").value,
      tags: ns.Utils.qs("#materialTags").value,
      cssProperties: ns.Utils.qs("#materialCss").value,
      platform: ns.Utils.qs("#materialPlatform").value.trim(),
      families: ns.Utils.qs("#materialFamilies").value,
      compatibleMaterials: ns.Utils.qs("#materialCompatible").value,
      incompatibleMaterials: ns.Utils.qs("#materialIncompatible").value,
      requiredVars: ns.Utils.qs("#materialRequiredVars").value,
      optionalVars: ns.Utils.qs("#materialOptionalVars").value,
      weight: ns.Utils.qs("#materialWeight").value,
      enabled: ns.Utils.qs("#materialEnabled").checked,
    });
  }

  async function saveMaterial() {
    if (!ns.Lock.require("HTML 재료를 저장")) return;
    await ns.Storage.put("htmlMaterials", readMaterialForm());
    ns.Utils.toast("HTML 재료를 저장했어요");
    await renderMaterialList();
  }

  async function previewMaterial() {
    const result = await ns.HtmlGenerator.generate({
      title: "Sample Title",
      content: "등록한 코드 조각의 변수 치환과 렌더링을 확인하는 미리보기입니다.",
      buttonText: "Sample Button",
      image: "",
      manual: { [ns.Utils.qs("#materialCategory").value]: materialEditId || "" },
      diversity: "stable",
      paletteMode: "saved",
      paletteId: "muted",
    });
    ns.Utils.qs("#materialPreview").srcdoc = sanitizeHtml(result.html);
  }

  async function exportMaterials() {
    const materials = await ns.Storage.getAll("htmlMaterials");
    ns.Utils.downloadJson(`666s-html-materials-${new Date().toISOString().slice(0, 10)}.json`, { version: 1, materials });
  }

  async function importMaterials() {
    if (!ns.Lock.require("HTML 재료를 불러오기")) return;
    const file = await pickJsonFile();
    if (!file) return;
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data.materials || [];
    if (!list.length) {
      ns.Utils.toast("불러올 HTML 재료가 없습니다.");
      return;
    }
    const merge = await ns.Utils.confirmDialog("HTML 재료 불러오기", `${list.length}개 재료를 기존 재료와 병합할까요? 취소하면 불러오지 않습니다.`, "병합");
    if (!merge) return;
    await ns.Storage.bulkPut("htmlMaterials", list.map((item) => ns.HtmlGenerator.makeMaterialFromCode({ ...item, id: item.id || undefined })));
    ns.Utils.toast("HTML 재료를 불러왔어요");
    await renderMaterialList();
  }

  async function bindMaterials(root) {
    ns.Utils.qs("#materialSearch").addEventListener("input", ns.Utils.debounce(renderMaterialList, 150));
    ns.Utils.qs("#materialCategoryFilter").addEventListener("change", renderMaterialList);
    ns.Utils.qs("#materialEnabledOnly").addEventListener("change", renderMaterialList);
    ns.Utils.qs("#exportMaterials").addEventListener("click", exportMaterials);
    ns.Utils.qs("#importMaterials").addEventListener("click", importMaterials);
    root.addEventListener("click", async (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.editMaterial) {
        const item = await ns.Storage.get("htmlMaterials", button.dataset.editMaterial);
        if (item) renderMaterialForm(item);
      }
      if (button.dataset.cloneMaterial) {
        if (!ns.Lock.require("HTML 재료를 복제")) return;
        const item = await ns.Storage.get("htmlMaterials", button.dataset.cloneMaterial);
        if (item) {
          await ns.Storage.put("htmlMaterials", ns.HtmlGenerator.makeMaterialFromCode({ ...item, id: undefined, name: `${item.name} 복사본`, isDefault: false }));
          await renderMaterialList();
        }
      }
      if (button.dataset.deleteMaterial) {
        if (!ns.Lock.require("HTML 재료를 삭제")) return;
        if (!(await ns.Utils.confirmDialog("HTML 재료 삭제", "선택한 재료를 삭제할까요?", "삭제"))) return;
        await ns.Storage.delete("htmlMaterials", button.dataset.deleteMaterial);
        await renderMaterialList();
      }
    });
  }

  async function renderMaterials(root) {
    root.innerHTML = `
      <div class="html-grid">
        <section class="soft-card">
          <div class="panel-title">
            <h3>HTML 재료실</h3>
            <div class="button-row">
              <button id="exportMaterials" class="btn tiny" type="button">JSON 내보내기</button>
              <button id="importMaterials" class="btn tiny ghost" data-edit-only type="button">JSON 불러오기</button>
            </div>
          </div>
          <div class="field-grid">
            <label>검색<input id="materialSearch" placeholder="이름, 태그, 코드 검색" /></label>
            <label>분류<select id="materialCategoryFilter"><option value="">모든 분류</option>${categoryOptions("")}</select></label>
          </div>
          <label class="tag" style="margin-top:10px;"><input id="materialEnabledOnly" type="checkbox" /> 활성 재료만</label>
          <div id="materialList" class="card-grid" style="margin-top:12px;"></div>
        </section>
        <section id="materialForm" class="soft-card"></section>
      </div>
    `;
    renderMaterialForm(blankMaterial());
    await bindMaterials(root);
    await renderMaterialList();
  }

  function parseRuleForm() {
    let animations = [];
    try {
      animations = JSON.parse(ns.Utils.qs("#ruleAnimations").value || "[]");
    } catch {
      animations = [];
    }
    return {
      id: ns.Utils.qs("#ruleId").value || "default-html-rule",
      name: ns.Utils.qs("#ruleName").value.trim() || "HTML 규칙",
      platform: ns.Utils.qs("#rulePlatform").value.trim() || "github-pages",
      allowedTags: ns.HtmlGenerator.normalizeList(ns.Utils.qs("#ruleAllowedTags").value),
      conditionalTags: ns.HtmlGenerator.normalizeList(ns.Utils.qs("#ruleConditionalTags").value),
      bannedTags: ns.HtmlGenerator.normalizeList(ns.Utils.qs("#ruleBannedTags").value),
      allowClass: ns.Utils.qs("#ruleAllowClass").checked,
      allowId: ns.Utils.qs("#ruleAllowId").checked,
      requireInlineStyle: ns.Utils.qs("#ruleRequireInlineStyle").checked,
      blockExternalCss: ns.Utils.qs("#ruleBlockExternalCss").checked,
      blockEvents: ns.Utils.qs("#ruleBlockEvents").checked,
      allowOneLine: ns.Utils.qs("#ruleAllowOneLine").checked,
      animations,
      active: true,
      updatedAt: new Date().toISOString(),
    };
  }

  async function saveRule() {
    if (!ns.Lock.require("HTML 규칙을 저장")) return;
    const rule = parseRuleForm();
    const rules = await ns.Storage.getAll("htmlRules");
    await ns.Storage.bulkPut("htmlRules", rules.map((item) => ({ ...item, active: item.id === rule.id })));
    await ns.Storage.put("htmlRules", rule);
    activeRule = rule;
    ns.Utils.toast("HTML 규칙을 저장했어요");
  }

  function renderRules(root) {
    const rule = activeRule || ns.HtmlGenerator.DEFAULT_RULE;
    root.innerHTML = `
      <section class="soft-card">
        <div class="panel-title">
          <h3>플랫폼별 허용 규칙</h3>
          <span class="tag">생성기와 HTML 오류 검사기가 함께 사용</span>
        </div>
        <input id="ruleId" type="hidden" value="${ns.Utils.escapeHtml(rule.id)}" />
        <div class="field-grid">
          <label>규칙 이름<input id="ruleName" data-edit-only value="${ns.Utils.escapeHtml(rule.name || "")}" /></label>
          <label>플랫폼<input id="rulePlatform" data-edit-only value="${ns.Utils.escapeHtml(rule.platform || "github-pages")}" /></label>
          <label>허용 태그<input id="ruleAllowedTags" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(rule.allowedTags))}" /></label>
          <label>조건부 허용 태그<input id="ruleConditionalTags" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(rule.conditionalTags))}" /></label>
          <label>금지 태그<input id="ruleBannedTags" data-edit-only value="${ns.Utils.escapeHtml(ns.Utils.tagsToText(rule.bannedTags))}" /></label>
        </div>
        <div class="tag-row" style="margin:12px 0;">
          <label class="tag"><input id="ruleAllowClass" data-edit-only type="checkbox" ${rule.allowClass ? "checked" : ""} /> class 허용</label>
          <label class="tag"><input id="ruleAllowId" data-edit-only type="checkbox" ${rule.allowId ? "checked" : ""} /> id 허용</label>
          <label class="tag"><input id="ruleRequireInlineStyle" data-edit-only type="checkbox" ${rule.requireInlineStyle ? "checked" : ""} /> 인라인 style 권장</label>
          <label class="tag"><input id="ruleBlockExternalCss" data-edit-only type="checkbox" ${rule.blockExternalCss !== false ? "checked" : ""} /> 외부 CSS 금지</label>
          <label class="tag"><input id="ruleBlockEvents" data-edit-only type="checkbox" ${rule.blockEvents !== false ? "checked" : ""} /> 이벤트 속성 금지</label>
          <label class="tag"><input id="ruleAllowOneLine" data-edit-only type="checkbox" ${rule.allowOneLine !== false ? "checked" : ""} /> 한 줄 코드 허용</label>
        </div>
        <label>애니메이션 목록(JSON)
          <textarea id="ruleAnimations" data-edit-only>${ns.Utils.escapeHtml(JSON.stringify(rule.animations || [], null, 2))}</textarea>
        </label>
        <button id="saveRule" class="btn primary" data-edit-only type="button">규칙 저장</button>
      </section>
    `;
    ns.Utils.qs("#saveRule").addEventListener("click", saveRule);
  }

  async function renderBody(root) {
    ns.Utils.qsa("[data-html-tab]").forEach((button) => button.classList.toggle("active", button.dataset.htmlTab === activeTab));
    const body = ns.Utils.qs("#htmlStudioBody");
    if (activeTab === "editor") renderEditor(body);
    if (activeTab === "generator") await renderGenerator(body);
    if (activeTab === "materials") await renderMaterials(body);
    if (activeTab === "rules") renderRules(body);
    ns.Lock.applyGate(root);
  }

  const HtmlStudio = {
    inspectHtml,
    sanitizeHtml,

    async render(root) {
      await ns.HtmlGenerator.ensureDefaults();
      await loadRule();
      root.innerHTML = `
        <section class="work-area">
          <div class="panel-title">
            <h2>HTML 스튜디오</h2>
            <span class="tag">직접 편집 · 재료 조합 · 규칙 검사</span>
          </div>
          <div class="mini-tabs">
            <button class="mini-tab" data-html-tab="editor" type="button">코드 편집</button>
            <button class="mini-tab" data-html-tab="generator" type="button">템플릿 생성기</button>
            <button class="mini-tab" data-html-tab="materials" type="button">HTML 재료실</button>
            <button class="mini-tab" data-html-tab="rules" type="button">허용 규칙</button>
          </div>
          <div id="htmlStudioBody"></div>
        </section>
      `;
      ns.Utils.qsa("[data-html-tab]", root).forEach((button) => {
        button.addEventListener("click", async () => {
          activeTab = button.dataset.htmlTab;
          await renderBody(root);
        });
      });
      await renderBody(root);
    },
  };

  ns.HtmlStudio = HtmlStudio;
})();
