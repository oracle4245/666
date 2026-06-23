(function () {
  const ns = (window.Space666 = window.Space666 || {});
  let rootNode = null;
  let lorebookEntries = [];
  let lastResults = [];
  let filters = { query: "", mode: "all" };

  const TEXT_FIELDS = [
    ["character", "캐릭터 프롬프트"],
    ["world", "세계관 프롬프트"],
    ["rules", "출력 규칙"],
    ["style", "문체 지시"],
    ["memo", "기타 메모"],
  ];

  const LEVEL_ORDER = { error: 0, warning: 1, info: 2, suggestion: 3 };
  const COMMON_KEYWORDS = new Set(["나", "너", "그", "그녀", "user", "assistant", "char", "c", "u", "남자", "여자", "사람", "인물", "캐릭터"]);

  function newEntry(seed = {}) {
    return {
      id: seed.id || ns.Utils.uid("lorebook"),
      title: seed.title || "",
      keywords: Array.isArray(seed.keywords) ? [...new Set(seed.keywords.map((item) => String(item).trim()).filter(Boolean))] : [],
      content: seed.content || "",
      enabled: seed.enabled !== false,
      order: Number.isFinite(Number(seed.order)) ? Number(seed.order) : lorebookEntries.length,
      collapsed: Boolean(seed.collapsed),
      selected: Boolean(seed.selected),
    };
  }

  function normalizeEntries(entries) {
    return (entries || []).map((entry, index) => ({ ...newEntry(entry), order: index })).sort((a, b) => a.order - b.order);
  }

  function ensureEntry() {
    if (!lorebookEntries.length) lorebookEntries = [newEntry({ title: "새 로어북", enabled: true })];
  }

  function fieldValues() {
    const data = {};
    TEXT_FIELDS.forEach(([id]) => {
      data[id] = ns.Utils.qs(`#inspect-${id}`)?.value || "";
    });
    return data;
  }

  function syncEntriesFromDom() {
    if (!rootNode) return;
    const cards = ns.Utils.qsa("[data-lore-entry]", rootNode);
    if (!cards.length) return;
    const byId = new Map(lorebookEntries.map((entry) => [entry.id, entry]));
    lorebookEntries = cards.map((card, index) => {
      const id = card.dataset.loreEntry;
      const old = byId.get(id) || newEntry({ id });
      return {
        ...old,
        title: ns.Utils.qs("[data-lore-title]", card)?.value.trim() || "",
        content: ns.Utils.qs("[data-lore-content]", card)?.value || old.content || "",
        enabled: Boolean(ns.Utils.qs("[data-lore-enabled]", card)?.checked),
        selected: Boolean(ns.Utils.qs("[data-lore-selected]", card)?.checked),
        order: index,
      };
    });
  }

  function combined(data, entries = lorebookEntries) {
    const lore = entries
      .map((entry, index) => {
        const active = entry.enabled ? "활성" : "비활성";
        const keys = entry.keywords.length ? entry.keywords.join(", ") : "키워드 없음";
        return `[로어북 ${index + 1}: ${entry.title || "제목 없음"} / ${active}]\n키워드: ${keys}\n${entry.content || ""}`;
      })
      .join("\n\n");
    return [
      ...TEXT_FIELDS.map(([id, label]) => `[${label}]\n${data[id] || ""}`),
      `[로어북 목록]\n${lore}`,
    ].join("\n\n");
  }

  function sentenceList(text) {
    return String(text || "")
      .split(/\n|[.!?。！？]+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 9);
  }

  function snippet(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    return clean.length > 100 ? `${clean.slice(0, 100)}...` : clean;
  }

  function push(results, item) {
    results.push({
      id: ns.Utils.uid("issue"),
      level: "info",
      section: "전체",
      entryId: "",
      entryTitle: "",
      keyword: "",
      type: "참고",
      raw: "",
      why: "",
      direction: "",
      autoFix: false,
      target: "",
      ...item,
    });
  }

  function normalizeKeyword(keyword) {
    return String(keyword || "").trim().replace(/\s+/g, " ").toLowerCase();
  }

  function addKeywords(entryId, value) {
    const entry = lorebookEntries.find((item) => item.id === entryId);
    if (!entry) return;
    const incoming = String(value || "")
      .split(/[,\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    const seen = new Set(entry.keywords.map(normalizeKeyword));
    incoming.forEach((keyword) => {
      const key = normalizeKeyword(keyword);
      if (!seen.has(key)) {
        entry.keywords.push(keyword);
        seen.add(key);
      }
    });
  }

  function removeKeyword(entryId, keyword) {
    const entry = lorebookEntries.find((item) => item.id === entryId);
    if (!entry) return;
    const key = normalizeKeyword(keyword);
    entry.keywords = entry.keywords.filter((item) => normalizeKeyword(item) !== key);
  }

  function filteredEntries() {
    const query = filters.query.trim().toLowerCase();
    return lorebookEntries.filter((entry) => {
      if (filters.mode === "active" && !entry.enabled) return false;
      if (filters.mode === "inactive" && entry.enabled) return false;
      if (!query) return true;
      return [entry.title, entry.content, ...(entry.keywords || [])].join(" ").toLowerCase().includes(query);
    });
  }

  function issueCounts() {
    const map = new Map();
    lastResults.forEach((issue) => {
      if (!issue.entryId) return;
      const count = map.get(issue.entryId) || { error: 0, warning: 0, info: 0, suggestion: 0 };
      count[issue.level] = (count[issue.level] || 0) + 1;
      map.set(issue.entryId, count);
    });
    return map;
  }

  function keywordChips(entry) {
    return (entry.keywords || [])
      .map(
        (keyword) => `
          <span class="tag">
            ${ns.Utils.escapeHtml(keyword)}
            <button class="chip-x" data-remove-keyword="${ns.Utils.escapeHtml(keyword)}" data-entry-id="${entry.id}" data-edit-only type="button" aria-label="키워드 삭제">×</button>
          </span>
        `
      )
      .join("");
  }

  function renderLorebookList() {
    const target = ns.Utils.qs("#lorebookList");
    if (!target) return;
    ensureEntry();
    const counts = issueCounts();
    const visible = filteredEntries();
    target.innerHTML = visible.length
      ? visible
          .map((entry, visibleIndex) => {
            const realIndex = lorebookEntries.findIndex((item) => item.id === entry.id);
            const count = counts.get(entry.id) || {};
            const collapsedSummary = `${entry.keywords.length}개 키워드 · ${entry.content.length}자`;
            return `
              <section class="addition-item lorebook-card" data-lore-entry="${entry.id}" id="lore-${entry.id}">
                <div class="button-row lorebook-head">
                  <label class="tag"><input data-lore-selected type="checkbox" ${entry.selected ? "checked" : ""} /> 선택</label>
                  <label class="tag"><input data-lore-enabled data-edit-only type="checkbox" ${entry.enabled ? "checked" : ""} /> 활성</label>
                  <input data-lore-title data-edit-only value="${ns.Utils.escapeHtml(entry.title)}" placeholder="로어북 이름" />
                  <span class="tag">${collapsedSummary}</span>
                  ${count.error ? `<span class="tag">오류 ${count.error}</span>` : ""}
                  ${count.warning ? `<span class="tag">경고 ${count.warning}</span>` : ""}
                  <button class="btn tiny ghost" data-toggle-lore="${entry.id}" type="button">${entry.collapsed ? "펼치기" : "접기"}</button>
                  <button class="btn tiny ghost" data-move-lore="${entry.id}" data-dir="-1" data-edit-only type="button" ${realIndex === 0 ? "disabled" : ""}>위</button>
                  <button class="btn tiny ghost" data-move-lore="${entry.id}" data-dir="1" data-edit-only type="button" ${realIndex === lorebookEntries.length - 1 ? "disabled" : ""}>아래</button>
                  <button class="btn tiny ghost" data-duplicate-lore="${entry.id}" data-edit-only type="button">복제</button>
                  <button class="btn tiny ghost" data-delete-lore="${entry.id}" data-edit-only type="button">삭제</button>
                </div>
                ${
                  entry.collapsed
                    ? `<div class="empty-state">${ns.Utils.escapeHtml(snippet(entry.content) || "내용 없음")}</div>`
                    : `
                      <div class="tag-row lorebook-keywords">${keywordChips(entry) || `<span class="tag">키워드 없음</span>`}</div>
                      <label>발동 키워드
                        <input data-keyword-input data-entry-id="${entry.id}" data-edit-only placeholder="Enter, 쉼표, 줄바꿈으로 추가" />
                      </label>
                      <label>키워드 내용
                        <textarea data-lore-content data-edit-only placeholder="이 키워드가 발동했을 때 전달할 로어북 내용을 입력하세요.">${ns.Utils.escapeHtml(entry.content || "")}</textarea>
                      </label>
                    `
                }
              </section>
            `;
          })
          .join("")
      : `<div class="empty-state">검색 조건에 맞는 로어북 항목이 없습니다.</div>`;
    ns.Lock.applyGate(target);
  }

  function bindKeywordInput(input) {
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === ",") {
        event.preventDefault();
        syncEntriesFromDom();
        addKeywords(input.dataset.entryId, input.value);
        input.value = "";
        renderLorebookList();
      }
    });
    input.addEventListener("input", () => {
      if (/[,\\n]/.test(input.value)) {
        syncEntriesFromDom();
        addKeywords(input.dataset.entryId, input.value);
        input.value = "";
        renderLorebookList();
      }
    });
  }

  function addEntry() {
    if (!ns.Lock.require("로어북을 추가")) return;
    syncEntriesFromDom();
    lorebookEntries.push(newEntry({ title: "새 로어북", order: lorebookEntries.length }));
    renderLorebookList();
  }

  function duplicateEntry(id) {
    if (!ns.Lock.require("로어북을 복제")) return;
    syncEntriesFromDom();
    const index = lorebookEntries.findIndex((entry) => entry.id === id);
    if (index < 0) return;
    const source = lorebookEntries[index];
    lorebookEntries.splice(index + 1, 0, newEntry({ ...source, id: undefined, title: `${source.title || "로어북"} 복사본`, order: index + 1 }));
    lorebookEntries = normalizeEntries(lorebookEntries);
    renderLorebookList();
  }

  function deleteEntry(id) {
    if (!ns.Lock.require("로어북을 삭제")) return;
    syncEntriesFromDom();
    lorebookEntries = normalizeEntries(lorebookEntries.filter((entry) => entry.id !== id));
    ensureEntry();
    renderLorebookList();
  }

  function moveEntry(id, dir) {
    if (!ns.Lock.require("로어북 순서를 변경")) return;
    syncEntriesFromDom();
    const index = lorebookEntries.findIndex((entry) => entry.id === id);
    const next = index + Number(dir);
    if (index < 0 || next < 0 || next >= lorebookEntries.length) return;
    const [entry] = lorebookEntries.splice(index, 1);
    lorebookEntries.splice(next, 0, entry);
    lorebookEntries = normalizeEntries(lorebookEntries);
    renderLorebookList();
  }

  function setAllCollapsed(collapsed) {
    syncEntriesFromDom();
    lorebookEntries = lorebookEntries.map((entry) => ({ ...entry, collapsed }));
    renderLorebookList();
  }

  function inspectEntries(results, entries, data) {
    const keywordMap = new Map();
    const contentMap = new Map();
    entries.forEach((entry) => {
      if (!entry.title.trim()) {
        push(results, {
          level: "error",
          section: "로어북",
          entryId: entry.id,
          entryTitle: entry.title,
          type: "제목 없음",
          raw: "빈 제목",
          why: "로어북 항목을 결과에서 구분하기 어렵습니다.",
          direction: "관리용 제목을 입력하세요.",
          target: `lore:${entry.id}:title`,
          autoFix: false,
        });
      }
      if (!entry.keywords.length) {
        push(results, {
          level: "warning",
          section: "로어북",
          entryId: entry.id,
          entryTitle: entry.title,
          type: "발동 키워드 없음",
          raw: entry.title || "제목 없음",
          why: "키워드가 없으면 실제 대화에서 항목이 발동하기 어렵습니다.",
          direction: "고유명사나 짧은 별칭을 1개 이상 등록하세요.",
          target: `lore:${entry.id}:keywords`,
          autoFix: false,
        });
      }
      if (!entry.content.trim()) {
        push(results, {
          level: "error",
          section: "로어북",
          entryId: entry.id,
          entryTitle: entry.title,
          type: "내용 없음",
          raw: "빈 내용",
          why: "키워드가 발동해도 전달할 설정이 없습니다.",
          direction: "키워드가 발동했을 때 전달할 핵심 정보를 입력하세요.",
          target: `lore:${entry.id}:content`,
          autoFix: false,
        });
      }
      const localSeen = new Set();
      entry.keywords.forEach((keyword) => {
        const key = normalizeKeyword(keyword);
        if (localSeen.has(key)) {
          push(results, {
            level: "warning",
            section: "로어북",
            entryId: entry.id,
            entryTitle: entry.title,
            keyword,
            type: "항목 내부 키워드 중복",
            raw: keyword,
            why: "같은 항목 안에 동일한 키워드가 반복되어 있습니다.",
            direction: "중복 키워드는 하나만 남기세요.",
            target: `lore:${entry.id}:keywords`,
            autoFix: true,
          });
        }
        localSeen.add(key);
        if (COMMON_KEYWORDS.has(key) || key.length <= 1) {
          push(results, {
            level: "warning",
            section: "로어북",
            entryId: entry.id,
            entryTitle: entry.title,
            keyword,
            type: "너무 일반적인 키워드",
            raw: keyword,
            why: "일반적인 단어나 한 글자 키워드는 원하지 않는 상황에서도 자주 발동할 수 있습니다.",
            direction: "더 구체적인 이름, 별칭, 조직명으로 바꾸세요.",
            target: `lore:${entry.id}:keywords`,
            autoFix: false,
          });
        }
        if (!entry.content.toLowerCase().includes(key) && key.length > 2) {
          push(results, {
            level: "suggestion",
            section: "로어북",
            entryId: entry.id,
            entryTitle: entry.title,
            keyword,
            type: "키워드와 내용 연결 약함",
            raw: keyword,
            why: "키워드가 내용 안에 등장하지 않아 항목의 핵심 대상이 흐릴 수 있습니다.",
            direction: "내용 첫 문장에 키워드가 가리키는 대상을 명확히 적어 주세요.",
            target: `lore:${entry.id}:content`,
            autoFix: false,
          });
        }
        const owners = keywordMap.get(key) || [];
        owners.push(entry);
        keywordMap.set(key, owners);
      });
      sentenceList(entry.content).forEach((sentence) => {
        const key = sentence.replace(/\s+/g, " ").toLowerCase();
        const owners = contentMap.get(key) || [];
        owners.push(entry);
        contentMap.set(key, owners);
        if (sentence.length > 180) {
          push(results, {
            level: "warning",
            section: "로어북",
            entryId: entry.id,
            entryTitle: entry.title,
            type: "너무 긴 문장",
            raw: sentence,
            why: "한 문장에 조건이 많으면 우선순위가 흐려질 수 있습니다.",
            direction: "조건을 2~3개의 짧은 문장으로 나누세요.",
            target: `lore:${entry.id}:content`,
            autoFix: false,
          });
        }
      });
      if (entry.content.length > 900) {
        push(results, {
          level: "warning",
          section: "로어북",
          entryId: entry.id,
          entryTitle: entry.title,
          type: "내용이 긴 로어북",
          raw: `${entry.content.length}자`,
          why: "로어북 내용이 길면 다른 프롬프트 영역을 밀어낼 수 있습니다.",
          direction: "핵심 정의와 발동 시 필요한 정보만 남기고 긴 배경은 별도 항목으로 나누세요.",
          target: `lore:${entry.id}:content`,
          autoFix: false,
        });
      }
    });

    keywordMap.forEach((owners, keyword) => {
      if (owners.length < 2) return;
      owners.forEach((entry) => {
        push(results, {
          level: "warning",
          section: "로어북",
          entryId: entry.id,
          entryTitle: entry.title,
          keyword,
          type: "다른 항목과 키워드 중복",
          raw: keyword,
          why: `${owners.map((owner) => owner.title || "제목 없음").join(", ")} 항목에 같은 키워드가 등록되어 있습니다.`,
          direction: "내용을 합치거나 더 구체적인 키워드를 사용하세요.",
          target: `lore:${entry.id}:keywords`,
          autoFix: false,
        });
      });
    });

    contentMap.forEach((owners, sentence) => {
      if (owners.length < 2) return;
      owners.forEach((entry) => {
        push(results, {
          level: "info",
          section: "로어북",
          entryId: entry.id,
          entryTitle: entry.title,
          type: "동일 문장 반복",
          raw: sentence,
          why: "여러 로어북 항목에 동일한 문장이 반복됩니다.",
          direction: "공통 설정은 하나의 상위 항목으로 분리하는 편이 명확합니다.",
          target: `lore:${entry.id}:content`,
          autoFix: false,
        });
      });
    });

    const activeContent = entries.map((entry) => `${entry.title}\n${entry.keywords.join(", ")}\n${entry.content}`).join("\n");
    if (/HTML/i.test(activeContent) && /HTML.*금지|HTML.*사용하지|코드.*금지/i.test(data.rules || "")) {
      push(results, {
        level: "error",
        section: "출력 규칙",
        type: "로어북과 출력 규칙 충돌",
        raw: "로어북의 HTML 언급 / 출력 규칙의 HTML 금지",
        why: "로어북은 HTML 관련 출력을 지시하지만 출력 규칙은 HTML을 금지합니다.",
        direction: "HTML을 허용할 조건을 분리하거나 로어북의 목적을 설명형 정보로 낮추세요.",
        target: "rules",
        autoFix: false,
      });
    }
    if (/조선|고려|무협|검객|궁궐/.test(activeContent) && /스마트폰|SNS|회사|학교|현대/.test(`${data.character}\n${data.world}`)) {
      push(results, {
        level: "warning",
        section: "캐릭터/세계관/로어북",
        type: "시대 설정 충돌 가능성",
        raw: "전근대 키워드와 현대 키워드가 함께 발견됨",
        why: "의도한 혼합 세계관인지, 서로 다른 설정이 섞인 것인지 불명확합니다.",
        direction: "혼합 세계관이라면 연결 규칙을 명시하고, 아니라면 시대 키워드를 정리하세요.",
        target: "world",
        autoFix: false,
      });
    }
  }

  function inspect(data) {
    const results = [];
    const includeInactive = Boolean(data.includeInactiveLorebooks);
    const entries = normalizeEntries(data.lorebookEntries || []).filter((entry) => includeInactive || entry.enabled);
    inspectEntries(results, entries, data);

    const all = combined(data, entries);
    TEXT_FIELDS.forEach(([id, label]) => {
      const seen = new Set();
      sentenceList(data[id]).forEach((line) => {
        const key = line.replace(/\s+/g, " ").toLowerCase();
        if (seen.has(key)) {
          push(results, {
            level: "warning",
            section: label,
            type: "내부 문장 중복",
            raw: line,
            why: "같은 문장이 반복되어 지시 우선순위가 흐려질 수 있습니다.",
            direction: "중복 문장은 하나만 남기세요.",
            target: id,
            autoFix: true,
          });
        }
        seen.add(key);
        if (line.length > 180) {
          push(results, {
            level: "warning",
            section: label,
            type: "너무 긴 문장",
            raw: line,
            why: "한 문장에 조건이 많아 모델이 일부를 놓칠 수 있습니다.",
            direction: "짧은 문장으로 나누세요.",
            target: id,
            autoFix: false,
          });
        }
      });
    });

    const vars = all.match(/\{\{[^}]+\}\}|\bC\b|\bU\b/g) || [];
    if (vars.some((item) => item.startsWith("{{")) && vars.some((item) => item === "C" || item === "U")) {
      push(results, {
        level: "warning",
        section: "전체",
        type: "변수 표기 혼용",
        raw: vars.slice(0, 8).join(", "),
        why: "{{char}}, {{user}}와 C, U 표기가 함께 쓰입니다.",
        direction: "{{char}}, {{user}}처럼 하나의 표기로 통일하세요.",
        target: "character",
        autoFix: true,
      });
    }
    (all.match(/\{\{([^}]+)\}\}/g) || []).forEach((token) => {
      const name = token.replace(/[{}]/g, "").trim().toLowerCase();
      if (!["char", "user", "random", "scenario"].includes(name)) {
        push(results, {
          level: "info",
          section: "전체",
          type: "정의되지 않은 변수",
          raw: token,
          why: "사용처가 불명확한 변수일 수 있습니다.",
          direction: "변수 뜻을 규칙에 정의하거나 일반 텍스트로 바꾸세요.",
          target: "rules",
          autoFix: false,
        });
      }
    });

    if (/```|코드블록/i.test(data.rules || "") && /금지|쓰지 말|사용하지/i.test(data.rules || "")) {
      push(results, {
        level: "error",
        section: "출력 규칙",
        type: "코드블록 규칙 충돌",
        raw: snippet(data.rules),
        why: "코드블록을 언급하면서 금지하는 규칙이 함께 있어 해석이 흔들릴 수 있습니다.",
        direction: "허용/금지 중 하나를 우선순위 문장으로 분리하세요.",
        target: "rules",
        autoFix: false,
      });
    }
    if (!/응답|출력|반드시|필수|형식/.test(data.rules || "")) {
      push(results, {
        level: "info",
        section: "출력 규칙",
        type: "필수 출력 규칙 약함",
        raw: data.rules || "출력 규칙 비어 있음",
        why: "응답 형식의 필수 조건이 약하면 결과가 들쭉날쭉할 수 있습니다.",
        direction: "최소 답변 형식과 금지 사항을 1개 이상 적어 주세요.",
        target: "rules",
        autoFix: false,
      });
    }

    TEXT_FIELDS.forEach(([id, label]) => {
      const text = data[id] || "";
      const commaCount = (text.match(/,/g) || []).length;
      const bangCount = (text.match(/!/g) || []).length;
      if (commaCount > 24) {
        push(results, {
          level: "info",
          section: label,
          type: "쉼표 과다",
          raw: `${commaCount}개`,
          why: "쉼표가 많으면 프롬프트 단위가 흐려질 수 있습니다.",
          direction: "중요 조건마다 줄바꿈을 넣어 정리하세요.",
          target: id,
          autoFix: true,
        });
      }
      if (bangCount > 12) {
        push(results, {
          level: "info",
          section: label,
          type: "느낌표 과다",
          raw: `${bangCount}개`,
          why: "강조가 너무 많으면 우선순위가 불명확해질 수 있습니다.",
          direction: "핵심 규칙에만 강조를 남기세요.",
          target: id,
          autoFix: true,
        });
      }
    });

    if (!results.length) {
      push(results, {
        level: "info",
        section: "전체",
        type: "검사 완료",
        raw: "특이 사항 없음",
        why: "규칙 기반 검사에서 큰 충돌을 찾지 못했습니다.",
        direction: "중요 설정은 저장 전에 한 번 더 직접 확인하세요.",
        target: "character",
      });
    }
    return results.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
  }

  function autoFixText(text) {
    const seen = new Set();
    return String(text || "")
      .replace(/\bC\b/g, "{{char}}")
      .replace(/\bU\b/g, "{{user}}")
      .replace(/[ \t]+/g, " ")
      .replace(/\.{4,}/g, "...")
      .replace(/!{3,}/g, "!!")
      .replace(/,{2,}/g, ",")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => {
        if (!line) return true;
        const key = line.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function autoFixEntries(entries) {
    return normalizeEntries(entries).map((entry) => {
      const seen = new Set();
      const keywords = [];
      entry.keywords.forEach((keyword) => {
        const key = normalizeKeyword(keyword);
        if (!seen.has(key)) {
          seen.add(key);
          keywords.push(keyword.trim());
        }
      });
      return { ...entry, keywords, content: autoFixText(entry.content) };
    });
  }

  function renderResults(results) {
    const target = ns.Utils.qs("#inspectorResults");
    if (!target) return;
    target.innerHTML = results.length
      ? results
          .map(
            (item) => `
              <div class="result-item ${item.level === "suggestion" ? "info" : item.level}">
                <strong>${ns.Utils.severityLabel(item.level)} · ${ns.Utils.escapeHtml(item.section)} · ${ns.Utils.escapeHtml(item.type)}</strong><br />
                ${item.entryTitle ? `<span>항목: ${ns.Utils.escapeHtml(item.entryTitle)}</span><br />` : ""}
                ${item.keyword ? `<span>키워드: ${ns.Utils.escapeHtml(item.keyword)}</span><br />` : ""}
                <span>원문: ${ns.Utils.escapeHtml(item.raw || "-")}</span><br />
                <span>문제: ${ns.Utils.escapeHtml(item.why)}</span><br />
                <span>수정 방향: ${ns.Utils.escapeHtml(item.direction)}</span><br />
                <span>자동 수정: ${item.autoFix ? "가능" : "직접 확인 필요"}</span>
                <div class="button-row" style="margin-top:8px;">
                  <button class="btn tiny ghost" data-jump-target="${ns.Utils.escapeHtml(item.target || "")}" type="button">입력칸으로 이동</button>
                </div>
              </div>
            `
          )
          .join("")
      : `<div class="empty-state">검사 버튼을 누르면 오류, 경고, 참고, 개선 제안이 표시됩니다.</div>`;
  }

  function runInspection() {
    syncEntriesFromDom();
    const data = {
      ...fieldValues(),
      lorebookEntries: normalizeEntries(lorebookEntries),
      includeInactiveLorebooks: Boolean(ns.Utils.qs("#includeInactiveLorebooks")?.checked),
    };
    lastResults = inspect(data);
    renderResults(lastResults);
    renderLorebookList();
    const revisedData = {};
    TEXT_FIELDS.forEach(([id]) => {
      revisedData[id] = autoFixText(data[id]);
    });
    const revisedEntries = autoFixEntries(data.lorebookEntries);
    ns.Utils.qs("#inspectOriginal").value = combined(data, data.lorebookEntries);
    ns.Utils.qs("#inspectRevised").value = combined(revisedData, revisedEntries);
  }

  async function saveInspection() {
    if (!ns.Lock.require("검사 결과를 저장")) return;
    syncEntriesFromDom();
    const data = {
      ...fieldValues(),
      lorebookEntries: normalizeEntries(lorebookEntries),
      includeInactiveLorebooks: Boolean(ns.Utils.qs("#includeInactiveLorebooks")?.checked),
    };
    const results = lastResults.length ? lastResults : inspect(data);
    const now = new Date().toISOString();
    await ns.Storage.put("inspections", {
      id: ns.Utils.uid("inspection"),
      title: `검사 결과 ${new Date().toLocaleString("ko-KR")}`,
      inputs: data,
      results,
      original: combined(data, data.lorebookEntries),
      revised: ns.Utils.qs("#inspectRevised").value || combined(data, autoFixEntries(data.lorebookEntries)),
      createdAt: now,
      updatedAt: now,
    });
    ns.Utils.toast("검사 결과를 저장했어요");
  }

  function applyAutoFix() {
    if (!ns.Lock.require("자동 수정을 적용")) return;
    syncEntriesFromDom();
    TEXT_FIELDS.forEach(([id]) => {
      const node = ns.Utils.qs(`#inspect-${id}`);
      if (node) node.value = autoFixText(node.value);
    });
    lorebookEntries = autoFixEntries(lorebookEntries);
    renderLorebookList();
    runInspection();
    ns.Utils.toast("안전한 자동 수정만 적용했어요");
  }

  function exportLorebooks(mode) {
    syncEntriesFromDom();
    let list = normalizeEntries(lorebookEntries);
    if (mode === "active") list = list.filter((entry) => entry.enabled);
    if (mode === "selected") list = list.filter((entry) => entry.selected);
    if (!list.length) {
      ns.Utils.toast("내보낼 로어북 항목이 없습니다.");
      return;
    }
    ns.Utils.downloadJson(`666s-lorebooks-${mode}-${new Date().toISOString().slice(0, 10)}.json`, {
      version: 1,
      exportedAt: new Date().toISOString(),
      lorebookEntries: list,
    });
  }

  function importPreview(list) {
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      backdrop.innerHTML = `
        <section class="modal-box" role="dialog" aria-modal="true" aria-labelledby="loreImportTitle">
          <h2 id="loreImportTitle">로어북 JSON 불러오기</h2>
          <p>${list.length}개 항목을 찾았습니다. ${list.slice(0, 5).map((entry) => entry.title || "제목 없음").join(", ")}</p>
          <div class="button-row">
            <button class="btn primary" data-import-mode="merge" type="button">병합</button>
            <button class="btn" data-import-mode="replace" type="button">교체</button>
            <button class="btn ghost" data-import-mode="cancel" type="button">취소</button>
          </div>
        </section>
      `;
      document.body.appendChild(backdrop);
      backdrop.addEventListener("click", (event) => {
        const button = event.target.closest("[data-import-mode]");
        if (!button) {
          if (event.target === backdrop) {
            backdrop.remove();
            resolve("cancel");
          }
          return;
        }
        const mode = button.dataset.importMode;
        backdrop.remove();
        resolve(mode);
      });
    });
  }

  async function importLorebooks() {
    if (!ns.Lock.require("로어북을 불러오기")) return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const data = JSON.parse(await file.text());
      const list = normalizeEntries(Array.isArray(data) ? data : data.lorebookEntries || []);
      if (!list.length) {
        ns.Utils.toast("불러올 로어북 항목이 없습니다.");
        return;
      }
      syncEntriesFromDom();
      const mode = await importPreview(list);
      if (mode === "merge") lorebookEntries = normalizeEntries([...lorebookEntries, ...list.map((entry) => ({ ...entry, id: ns.Utils.uid("lorebook") }))]);
      if (mode === "replace") lorebookEntries = normalizeEntries(list);
      renderLorebookList();
      ns.Utils.toast("로어북을 불러왔어요");
    });
    input.click();
  }

  function jumpToTarget(target) {
    if (!target) return;
    if (target.startsWith("lore:")) {
      const [, id, field] = target.split(":");
      const entry = lorebookEntries.find((item) => item.id === id);
      if (entry) entry.collapsed = false;
      renderLorebookList();
      const card = ns.Utils.qs(`#lore-${CSS.escape(id)}`);
      const focusTarget = field === "title" ? ns.Utils.qs("[data-lore-title]", card) : field === "content" ? ns.Utils.qs("[data-lore-content]", card) : ns.Utils.qs("[data-keyword-input]", card);
      card?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => focusTarget?.focus(), 220);
      return;
    }
    const node = ns.Utils.qs(`#inspect-${CSS.escape(target)}`);
    node?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => node?.focus(), 220);
  }

  function bind(root) {
    ns.Utils.qs("#addLorebookEntry").addEventListener("click", addEntry);
    ns.Utils.qs("#collapseLorebooks").addEventListener("click", () => setAllCollapsed(true));
    ns.Utils.qs("#expandLorebooks").addEventListener("click", () => setAllCollapsed(false));
    ns.Utils.qs("#lorebookSearch").addEventListener("input", ns.Utils.debounce((event) => {
      syncEntriesFromDom();
      filters.query = event.target.value;
      renderLorebookList();
    }, 150));
    ns.Utils.qs("#lorebookFilter").addEventListener("change", (event) => {
      syncEntriesFromDom();
      filters.mode = event.target.value;
      renderLorebookList();
    });
    ns.Utils.qs("#runInspection").addEventListener("click", runInspection);
    ns.Utils.qs("#saveInspection").addEventListener("click", saveInspection);
    ns.Utils.qs("#applyAutoFix").addEventListener("click", applyAutoFix);
    ns.Utils.qs("#copyInspectionOriginal").addEventListener("click", () => ns.Utils.copyText(ns.Utils.qs("#inspectOriginal").value || combined(fieldValues()), "원본을 복사했어요"));
    ns.Utils.qs("#copyInspectionRevised").addEventListener("click", () => ns.Utils.copyText(ns.Utils.qs("#inspectRevised").value, "수정본을 복사했어요"));
    ns.Utils.qs("#exportAllLorebooks").addEventListener("click", () => exportLorebooks("all"));
    ns.Utils.qs("#exportActiveLorebooks").addEventListener("click", () => exportLorebooks("active"));
    ns.Utils.qs("#exportSelectedLorebooks").addEventListener("click", () => exportLorebooks("selected"));
    ns.Utils.qs("#importLorebooks").addEventListener("click", importLorebooks);

    root.addEventListener("keydown", (event) => {
      const input = event.target.closest("[data-keyword-input]");
      if (input) bindKeywordInput(input);
    }, { once: true });

    root.addEventListener("focusin", (event) => {
      const input = event.target.closest("[data-keyword-input]");
      if (input && !input.dataset.bound) {
        input.dataset.bound = "true";
        bindKeywordInput(input);
      }
    });

    root.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.toggleLore) {
        syncEntriesFromDom();
        const entry = lorebookEntries.find((item) => item.id === button.dataset.toggleLore);
        if (entry) entry.collapsed = !entry.collapsed;
        renderLorebookList();
      }
      if (button.dataset.duplicateLore) duplicateEntry(button.dataset.duplicateLore);
      if (button.dataset.deleteLore) deleteEntry(button.dataset.deleteLore);
      if (button.dataset.moveLore) moveEntry(button.dataset.moveLore, button.dataset.dir);
      if (button.dataset.removeKeyword) {
        if (!ns.Lock.require("키워드를 삭제")) return;
        syncEntriesFromDom();
        removeKeyword(button.dataset.entryId, button.dataset.removeKeyword);
        renderLorebookList();
      }
      if (button.dataset.jumpTarget !== undefined) jumpToTarget(button.dataset.jumpTarget);
    });
  }

  const PromptInspector = {
    inspect,
    autoFixText,

    render(root) {
      rootNode = root;
      if (!lorebookEntries.length) lorebookEntries = [newEntry({ title: "새 로어북", enabled: true })];
      root.innerHTML = `
        <section class="stack">
          <div class="soft-card">
            <div class="panel-title">
              <h3>프롬프트 오류 검사기</h3>
              <span class="tag">규칙 기반 · 로어북 배열 비교</span>
            </div>
            <div class="inspector-grid">
              ${TEXT_FIELDS.map(
                ([id, label]) => `
                  <label>${label}
                    <textarea id="inspect-${id}" placeholder="${label}를 입력하세요."></textarea>
                  </label>
                `
              ).join("")}
            </div>
          </div>

          <section class="soft-card">
            <div class="panel-title">
              <h3>로어북 목록</h3>
              <div class="button-row">
                <button id="addLorebookEntry" class="btn tiny primary" data-edit-only type="button">항목 추가</button>
                <button id="collapseLorebooks" class="btn tiny ghost" type="button">전체 접기</button>
                <button id="expandLorebooks" class="btn tiny ghost" type="button">전체 펼치기</button>
              </div>
            </div>
            <div class="field-grid">
              <label>로어북 검색<input id="lorebookSearch" placeholder="제목, 키워드, 내용 검색" /></label>
              <label>표시 필터
                <select id="lorebookFilter">
                  <option value="all">전체 항목</option>
                  <option value="active">활성 항목만</option>
                  <option value="inactive">비활성 항목만</option>
                </select>
              </label>
            </div>
            <div class="button-row" style="margin:10px 0;">
              <label class="tag"><input id="includeInactiveLorebooks" type="checkbox" /> 비활성 항목도 검사</label>
              <button id="exportAllLorebooks" class="btn tiny" type="button">전체 내보내기</button>
              <button id="exportActiveLorebooks" class="btn tiny ghost" type="button">활성 내보내기</button>
              <button id="exportSelectedLorebooks" class="btn tiny ghost" type="button">선택 내보내기</button>
              <button id="importLorebooks" class="btn tiny ghost" data-edit-only type="button">JSON 불러오기</button>
            </div>
            <div id="lorebookList" class="stack"></div>
          </section>

          <section class="soft-card">
            <div class="button-row">
              <button id="runInspection" class="btn primary" type="button">검사하기</button>
              <button id="saveInspection" class="btn" data-edit-only type="button">검사 결과 저장</button>
              <button id="applyAutoFix" class="btn ghost" data-edit-only type="button">안전 자동 수정 적용</button>
              <button id="copyInspectionOriginal" class="btn ghost" type="button">원본 복사</button>
              <button id="copyInspectionRevised" class="btn ghost" type="button">수정본 복사</button>
            </div>
          </section>

          <section class="soft-card">
            <div class="panel-title"><h3>검사 결과</h3></div>
            <div id="inspectorResults" class="result-list">
              <div class="empty-state">검사 버튼을 누르면 오류, 경고, 참고, 개선 제안이 표시됩니다.</div>
            </div>
          </section>

          <section class="soft-card">
            <div class="panel-title"><h3>수정 전후 비교</h3></div>
            <div class="compare-grid">
              <label>원본
                <textarea id="inspectOriginal" readonly></textarea>
              </label>
              <label>자동 수정본
                <textarea id="inspectRevised" readonly></textarea>
              </label>
            </div>
          </section>
        </section>
      `;
      bind(root);
      renderLorebookList();
      ns.Lock.applyGate(root);
    },
  };

  ns.PromptInspector = PromptInspector;
})();
