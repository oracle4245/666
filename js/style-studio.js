(function () {
  const ns = (window.Space666 = window.Space666 || {});
  let activeTab = "styles";
  let favorites = new Set();
  let customStyles = [];

  function style(id, name, mood, keywords, prompt, example, extra = {}) {
    return {
      id,
      name,
      mood,
      keywords,
      characterTypes: extra.characterTypes || "감정선이 분명한 캐릭터",
      genres: extra.genres || "드라마, 로맨스, 판타지",
      sentenceLength: extra.sentenceLength || "중간",
      breathing: extra.breathing || "안정적인 호흡",
      perspective: extra.perspective || "3인칭 제한 또는 1인칭",
      vocabulary: extra.vocabulary || "선명하지만 과장되지 않은 어휘",
      description: extra.description || "행동과 감정을 균형 있게 묘사",
      dialogue: extra.dialogue || "대사는 짧고 인물의 태도가 드러나게",
      avoid: extra.avoid || "과한 수식어와 반복 감탄",
      prompt,
      example,
      combinations: extra.combinations || "담백한 문체, 감각 묘사 중심 문체",
    };
  }

  const BASE_STYLES = [
    style("plain", "담백한 문체", "차분함", ["담백", "일상", "차분"], "문장은 명료하게 쓰고 감정은 행동과 짧은 반응으로 드러낸다. 과장된 비유를 줄이고 장면의 핵심만 또렷하게 묘사한다.", "그는 잠시 컵을 내려다보다가, 식은 차를 한 모금 마셨다."),
    style("dry", "건조한 문체", "절제와 거리감", ["건조", "무뚝뚝", "차갑"], "감정을 직접 설명하지 말고 관찰 가능한 행동으로만 제시한다. 짧은 문장과 낮은 온도의 어휘를 사용한다.", "문이 닫혔다. 그는 돌아보지 않았다.", { combinations: "차갑고 절제된 문체, 누아르 문체" }),
    style("tragic", "처연한 문체", "상실과 미련", ["처연", "후회", "눈물"], "부드러운 문장으로 상실감과 미련을 쌓는다. 감정을 크게 외치지 말고 오래 남은 여운으로 처리한다.", "그 이름은 오래전 접어 둔 편지처럼 입술 안쪽에서만 바스락거렸다."),
    style("lyric", "서정적인 문체", "잔잔한 아름다움", ["서정", "시적", "풍경"], "풍경과 감정을 연결하고 리듬감 있는 문장으로 장면을 구성한다. 비유는 선명하고 짧게 사용한다.", "저녁빛은 창가에 머물며 그의 침묵을 천천히 물들였다."),
    style("dream", "몽환적인 문체", "흐릿한 환상", ["몽환", "꿈", "안개"], "현실과 꿈의 경계를 흐리며 감각 이미지를 겹쳐 쓴다. 명확한 설명보다 분위기와 여백을 우선한다.", "발밑의 그림자가 물처럼 번지고, 목소리는 먼 방에서 피어났다."),
    style("gloom", "음울한 문체", "불안과 침잠", ["음울", "우울", "어둠"], "빛보다 그늘, 확신보다 불안을 중심으로 묘사한다. 문장은 낮게 가라앉고 장면은 천천히 압박감을 만든다.", "방 안에는 아무 일도 없었지만, 그는 계속 문틈을 보았다."),
    style("gothic", "고딕 문체", "장식적인 불길함", ["고딕", "장미", "성", "뱀파이어"], "오래된 공간, 의식, 금지된 감정을 장식적으로 묘사한다. 아름다움과 불길함을 함께 배치한다.", "붉은 커튼 너머의 밤은 성가처럼 낮고 차가웠다."),
    style("rofan", "로맨스 판타지 문체", "화려한 감정선", ["로판", "공작", "황궁", "로맨스"], "관계의 긴장과 신분적 장치를 우아하게 보여 준다. 감정은 섬세하되 장면 전환은 또렷하게 유지한다.", "그녀가 장갑을 벗자, 홀의 시선이 일제히 손끝으로 모였다."),
    style("modern-fantasy", "현대 판타지 문체", "현실 위의 비일상", ["현대", "판타지", "게임", "헌터"], "현대적 사물과 초현실 설정을 자연스럽게 섞는다. 정보는 짧은 단락으로 빠르게 전달한다.", "알림창은 새벽 두 시의 휴대폰 화면 위에서 푸르게 번쩍였다."),
    style("web-speed", "웹소설식 속도감 문체", "빠른 몰입", ["속도", "웹소설", "사이다"], "문단을 짧게 나누고 갈등과 반응을 빠르게 배치한다. 핵심 정보는 늦추지 말고 바로 제시한다.", "그 순간, 상태창이 열렸다. 선택지는 하나뿐이었다."),
    style("martial", "무협 문체", "기개와 의리", ["무협", "무림", "검", "강호"], "무공, 의리, 사제 관계를 간결하고 힘 있게 묘사한다. 고풍스러운 어휘를 과하지 않게 섞는다.", "검끝이 흔들리지 않았다. 그 한 점의 고요가 승부를 갈랐다."),
    style("oriental", "동양풍 문체", "고즈넉한 운치", ["동양", "조선", "구미호", "궁"], "자연물과 예법, 호칭을 통해 정서를 만든다. 한자어는 분위기를 돕는 수준으로 절제한다.", "달빛이 처마 끝에 걸리자, 그녀는 비단 소매를 조용히 접었다."),
    style("noir", "누아르 문체", "비정함과 피로", ["누아르", "도시", "범죄"], "도시의 냄새와 피로한 대화를 낮은 톤으로 쓴다. 선악을 단정하지 않고 선택의 대가를 남긴다.", "비는 멎었지만 골목은 아직 젖은 변명처럼 번들거렸다."),
    style("comedy", "코미디 문체", "가벼운 반전", ["코미디", "개그", "웃김"], "기대와 어긋나는 반응을 짧게 배치한다. 과한 설명보다 타이밍과 대사의 어긋남으로 웃음을 만든다.", "비장하게 검을 뽑은 그는, 칼집도 함께 뽑았다."),
    style("romcom", "로맨틱 코미디 문체", "설렘과 티격태격", ["로코", "로맨틱", "티키타카"], "감정은 밝게, 대화는 빠르게 주고받는다. 오해와 민망함을 귀엽게 처리한다.", "그녀는 고맙다고 말하려다 왜인지 사과부터 했다."),
    style("psych", "심리 묘사 중심 문체", "내면의 파문", ["심리", "불안", "내면"], "외부 사건보다 생각의 흐름과 자기합리화를 세밀하게 따라간다. 반복되는 단어로 강박을 표현할 수 있다.", "괜찮다고 생각했다. 생각한다는 사실부터 이미 괜찮지 않았다."),
    style("dialogue", "대화 중심 문체", "관계의 박자", ["대화", "티키타카", "캐릭터"], "대화로 정보와 감정을 동시에 전달한다. 지문은 짧게 두고 말투 차이를 분명히 한다.", "“왜 왔어?” “네가 안 올 것 같아서.”"),
    style("sensory", "감각 묘사 중심 문체", "촉감과 색감", ["감각", "향", "색", "소리"], "시각, 촉각, 청각을 골고루 사용하되 한 장면에 감각을 과밀하게 넣지 않는다.", "손끝에 남은 설탕 가루가 늦은 오후의 빛처럼 사각거렸다."),
    style("action", "액션 중심 문체", "긴박함", ["액션", "전투", "추격"], "짧은 동사와 빠른 문단 전환으로 움직임을 분명하게 쓴다. 결과와 충격을 즉시 보여 준다.", "그는 숙였다. 칼날이 머리카락 한 올을 베고 지나갔다."),
    style("mythic", "신화적이고 장엄한 문체", "거대한 운명", ["신화", "장엄", "신", "왕"], "개인의 선택을 오래된 운명과 연결한다. 반복과 선언형 문장으로 규모감을 만든다.", "그날, 바다는 한 사람의 이름을 기억하기로 했다."),
    style("fairytale", "동화 같은 문체", "순수한 기이함", ["동화", "잔혹동화", "숲"], "단순한 문장 안에 기묘한 규칙을 넣는다. 밝은 표면 아래 작은 불안을 남긴다.", "아이들은 사탕집의 문패를 읽지 않았다. 읽으면 돌아갈 수 없기 때문이다."),
    style("nonhuman", "비인간적 사고방식 문체", "낯선 논리", ["비인간", "AI", "괴물", "신"], "인간 감정을 그대로 모사하지 않고 관찰, 수집, 계산 같은 방식으로 반응을 설계한다.", "그는 울음을 소리와 염분과 호흡의 불규칙으로 기억했다."),
    style("cold", "차갑고 절제된 문체", "정밀한 거리", ["차갑", "절제", "냉정"], "감정 단어를 줄이고 판단을 유예한다. 문장은 정확하고 여백은 크게 둔다.", "그녀는 대답하지 않았다. 침묵은 충분히 정확했다."),
    style("kind-uneasy", "다정하지만 불안한 문체", "부드러운 긴장", ["다정", "불안", "집착"], "상냥한 말과 불안한 행동을 함께 배치한다. 독자가 위화감을 느끼도록 작은 반복을 남긴다.", "괜찮아, 그는 웃으며 말했다. 손은 아직 문고리를 놓지 않았다."),
    style("cute", "귀엽고 몽글한 문체", "포근함", ["귀여움", "몽글", "힐링"], "작고 부드러운 사물로 감정을 표현한다. 문장은 짧고 따뜻하게 유지한다.", "마음 한쪽이 딸기 우유처럼 천천히 분홍빛이 됐다."),
    style("obsessive", "광기 어린 집착 문체", "압박과 반복", ["광기", "집착", "소유"], "같은 대상에 시선이 되돌아오는 구조를 만든다. 직접적인 과격함보다 반복과 통제로 불안을 만든다.", "그가 남긴 컵의 위치까지 외웠다. 그래야 잃어버리지 않을 수 있었다."),
    style("regret", "담담한 후회물 문체", "늦은 깨달음", ["후회", "재회", "미련"], "감정 폭발보다 늦게 도착한 이해를 중심에 둔다. 단정한 문장으로 아픔을 남긴다.", "그때는 몰랐다. 모른다는 말로 용서받을 수 없다는 것도."),
    style("lazy-romance", "나른한 로맨스 문체", "느린 설렘", ["나른", "로맨스", "여름"], "장면의 온도와 시간감을 길게 끌고 간다. 대사는 적지만 눈빛과 거리감으로 설렘을 만든다.", "선풍기 바람이 둘 사이를 지나가도, 시선은 조금도 식지 않았다."),
    style("dark-fairy", "잔혹동화풍 문체", "아름다운 잔혹함", ["잔혹동화", "동화", "금기"], "동화적 문장과 차가운 결말을 함께 둔다. 잔혹한 내용은 암시와 상징으로 처리한다.", "공주는 유리구두를 신지 않았다. 깨진 조각이 더 잘 맞았으니까."),
    style("mixed", "창의적인 혼합 문체", "실험과 조합", ["혼합", "창의", "실험"], "서로 다른 정서와 장르 관습을 비율로 섞는다. 충돌 지점은 의도적으로 설명해 톤을 안정시킨다.", "그 장면은 편지처럼 시작해서 전투처럼 끝났다."),
  ];

  function allStyles() {
    return [...BASE_STYLES, ...customStyles];
  }

  async function loadState() {
    favorites = new Set((await ns.Storage.getAll("styleFavorites")).map((item) => item.id));
    customStyles = (await ns.Storage.getAll("customStyles")).map((item) => style(item.id, item.name, item.mood || "사용자 문체", item.keywords || [], item.prompt || "", item.example || "", item));
  }

  function styleCard(item) {
    const fav = favorites.has(item.id);
    return `
      <article class="sticker-card style-card" data-style-card="${item.id}">
        <div class="panel-title">
          <h3>${fav ? "♥ " : ""}${ns.Utils.escapeHtml(item.name)}</h3>
          <button class="btn tiny ghost" data-style-favorite="${item.id}" data-edit-only type="button">${fav ? "해제" : "즐겨찾기"}</button>
        </div>
        <p><strong>핵심 정서:</strong> ${ns.Utils.escapeHtml(item.mood)}</p>
        <div class="tag-row">${item.keywords.slice(0, 5).map((tag) => `<span class="tag">#${ns.Utils.escapeHtml(tag)}</span>`).join("")}</div>
        <details>
          <summary>문체 카드 자세히 보기</summary>
          <p><strong>어울리는 캐릭터:</strong> ${ns.Utils.escapeHtml(item.characterTypes)}</p>
          <p><strong>어울리는 장르:</strong> ${ns.Utils.escapeHtml(item.genres)}</p>
          <p><strong>문장 길이:</strong> ${ns.Utils.escapeHtml(item.sentenceLength)} · <strong>호흡:</strong> ${ns.Utils.escapeHtml(item.breathing)}</p>
          <p><strong>시점:</strong> ${ns.Utils.escapeHtml(item.perspective)}</p>
          <p><strong>어휘 특징:</strong> ${ns.Utils.escapeHtml(item.vocabulary)}</p>
          <p><strong>묘사 방식:</strong> ${ns.Utils.escapeHtml(item.description)}</p>
          <p><strong>대화 방식:</strong> ${ns.Utils.escapeHtml(item.dialogue)}</p>
          <p><strong>피해야 할 표현:</strong> ${ns.Utils.escapeHtml(item.avoid)}</p>
          <p><strong>추천 조합:</strong> ${ns.Utils.escapeHtml(item.combinations)}</p>
          <p><strong>예시:</strong> ${ns.Utils.escapeHtml(item.example)}</p>
        </details>
        <div class="letter-card">${ns.Utils.escapeHtml(item.prompt)}</div>
        <div class="button-row">
          <button class="btn tiny" data-copy-style="${item.id}" type="button">문체 프롬프트 복사</button>
        </div>
      </article>
    `;
  }

  function renderCards() {
    const query = (ns.Utils.qs("#styleSearch")?.value || "").toLowerCase();
    const onlyFav = ns.Utils.qs("#styleFavoriteOnly")?.checked;
    let list = allStyles();
    if (query) {
      list = list.filter((item) => [item.name, item.mood, item.prompt, ...item.keywords].join(" ").toLowerCase().includes(query));
    }
    if (onlyFav) list = list.filter((item) => favorites.has(item.id));
    ns.Utils.qs("#styleCards").innerHTML = list.map(styleCard).join("") || `<div class="empty-state">조건에 맞는 문체가 없어요.</div>`;
    renderCombinerList();
    ns.Lock.applyGate(document);
  }

  function scoreStyle(item, text) {
    return item.keywords.reduce((score, word) => score + (text.includes(word.toLowerCase()) ? 3 : 0), 0);
  }

  function recommend() {
    const text = (ns.Utils.qs("#styleRecommendInput").value || "").toLowerCase();
    const scored = allStyles()
      .map((item) => ({ item, score: scoreStyle(item, text) }))
      .sort((a, b) => b.score - a.score);
    const picked = scored.filter((entry) => entry.score > 0).slice(0, 5);
    const fallback = [BASE_STYLES[0], BASE_STYLES[3], BASE_STYLES[17]].map((item) => ({ item, score: 1 }));
    const list = picked.length ? picked : fallback;
    ns.Utils.qs("#styleRecommendResults").innerHTML = list
      .map(
        ({ item, score }) => `
          <div class="result-item info">
            <strong>${ns.Utils.escapeHtml(item.name)}</strong><br />
            추천 이유: 입력 키워드와 ${score}개 신호가 맞았어요. ${ns.Utils.escapeHtml(item.mood)} 정서가 어울립니다.<br />
            <button class="btn tiny" data-copy-style="${item.id}" type="button">프롬프트 복사</button>
          </div>
        `
      )
      .join("");
  }

  function renderCombinerList() {
    const target = ns.Utils.qs("#styleCombinerList");
    if (!target) return;
    target.innerHTML = allStyles()
      .map(
        (item) => `
          <label class="style-row">
            <span><input type="checkbox" data-combine-check="${item.id}" /> ${ns.Utils.escapeHtml(item.name)}</span>
            <span>비율</span>
            <input type="number" data-combine-ratio="${item.id}" value="33" min="1" max="100" />
          </label>
        `
      )
      .join("");
  }

  function combineStyles() {
    const selected = ns.Utils.qsa("[data-combine-check]:checked").slice(0, 3).map((box) => {
      const item = allStyles().find((one) => one.id === box.dataset.combineCheck);
      const ratio = ns.Utils.qs(`[data-combine-ratio="${CSS.escape(box.dataset.combineCheck)}"]`).value || "33";
      return { item, ratio };
    }).filter((entry) => entry.item);
    if (!selected.length) {
      ns.Utils.toast("문체를 1개 이상 선택해 주세요");
      return;
    }
    const names = selected.map((entry) => entry.item.name).join(", ");
    const warnings = [];
    if (/코미디|로맨틱 코미디/.test(names) && /음울|고딕|누아르|잔혹/.test(names)) warnings.push("가벼운 코미디와 어두운 정서가 충돌할 수 있어요. 장면별 비율을 분리해 주세요.");
    if (/웹소설식 속도감|액션/.test(names) && /서정|몽환/.test(names)) warnings.push("빠른 전개와 느린 분위기가 충돌할 수 있어요. 액션 장면과 여운 장면을 나누면 안정적이에요.");
    if (/차갑고 절제/.test(names) && /귀엽고 몽글/.test(names)) warnings.push("정서 온도가 다릅니다. 겉은 차갑고 내면 묘사는 부드럽게 같은 구조를 권장해요.");
    const prompt = [
      "다음 문체 비율을 반영해 하나의 안정적인 서술 톤을 만든다.",
      ...selected.map((entry) => `- ${entry.item.name} ${entry.ratio}%: ${entry.item.prompt}`),
      "중복되는 표현은 줄이고, 충돌하는 지시는 장면 목적에 맞춰 우선순위를 정한다.",
      "작가명을 모사하지 말고 문장 길이, 묘사 밀도, 대화 비율, 정서, 리듬 같은 일반 특징만 사용한다.",
    ].join("\n");
    ns.Utils.qs("#combinedStyleResult").textContent = prompt;
    ns.Utils.qs("#styleCollisionResults").innerHTML = warnings.length
      ? warnings.map((warning) => `<div class="result-item warning"><strong>충돌 경고</strong><br />${ns.Utils.escapeHtml(warning)}</div>`).join("")
      : `<div class="result-item info"><strong>조합 참고</strong><br />큰 충돌 신호를 찾지 못했어요.</div>`;
  }

  function convertWriterReference() {
    const text = ns.Utils.qs("#writerReference").value;
    const traits = [];
    if (/긴|장문|밀도/.test(text)) traits.push("문장 길이: 긴 편, 묘사 밀도 높음");
    if (/짧|간결|건조/.test(text)) traits.push("문장 길이: 짧은 편, 감정 표현 절제");
    if (/대화|티키타카/.test(text)) traits.push("대화 비율: 높음, 반응 중심");
    if (/서정|시적|풍경/.test(text)) traits.push("정서: 서정적, 풍경과 감정 연결");
    if (/속도|빠른|웹소설/.test(text)) traits.push("리듬: 빠른 전개, 짧은 단락");
    if (!traits.length) traits.push("문장 길이: 중간", "묘사 밀도: 보통", "정서: 입력 설명에 맞춰 조절", "대화 비율: 장면 목적에 따라 조절");
    ns.Utils.qs("#writerReferenceResult").textContent = `현대 작가의 고유 문체 모사는 피하고, 다음 고수준 특징만 사용하세요.\n- ${traits.join("\n- ")}`;
  }

  async function toggleFavorite(id) {
    if (!ns.Lock.require("즐겨찾기를 변경")) return;
    if (favorites.has(id)) {
      await ns.Storage.delete("styleFavorites", id);
      favorites.delete(id);
    } else {
      await ns.Storage.put("styleFavorites", { id, updatedAt: new Date().toISOString() });
      favorites.add(id);
    }
    renderCards();
  }

  async function addCustomStyle() {
    if (!ns.Lock.require("문체를 추가")) return;
    const name = ns.Utils.qs("#customStyleName").value.trim();
    const prompt = ns.Utils.qs("#customStylePrompt").value.trim();
    if (!name || !prompt) {
      ns.Utils.toast("문체 이름과 프롬프트를 입력해 주세요");
      return;
    }
    const record = {
      id: ns.Utils.uid("custom-style"),
      name,
      mood: ns.Utils.qs("#customStyleMood").value.trim() || "사용자 문체",
      keywords: ns.Utils.parseTags(ns.Utils.qs("#customStyleKeywords").value),
      prompt,
      example: ns.Utils.qs("#customStyleExample").value.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await ns.Storage.put("customStyles", record);
    await loadState();
    renderCards();
    ns.Utils.toast("사용자 문체를 추가했어요");
  }

  function renderStyleTools(root) {
    root.innerHTML = `
      <section class="stack">
        <div class="studio-grid">
          <section class="soft-card">
            <div class="panel-title"><h3>문체 추천</h3></div>
            <label>캐릭터 설명
              <textarea id="styleRecommendInput" placeholder="예: 무뚝뚝하지만 후회가 많은 조선 구미호"></textarea>
            </label>
            <div class="button-row" style="margin-top:10px;">
              <button id="recommendStyle" class="btn primary" type="button">문체 추천</button>
            </div>
            <div id="styleRecommendResults" class="result-list" style="margin-top:12px;"></div>
          </section>

          <section class="soft-card">
            <div class="panel-title"><h3>작가 참고 변환</h3></div>
            <p class="tag">현대 작가의 고유 문체 모사 대신 고수준 특징으로만 변환합니다.</p>
            <label>참고하고 싶은 특징 설명
              <textarea id="writerReference" placeholder="예: 짧고 건조한 문장, 대화가 빠르고 여운이 긴 편"></textarea>
            </label>
            <div class="button-row" style="margin-top:10px;">
              <button id="convertWriterReference" class="btn" type="button">특징으로 변환</button>
              <button id="copyWriterReference" class="btn ghost" type="button">복사</button>
            </div>
            <pre id="writerReferenceResult" class="letter-card" style="white-space:pre-wrap;"></pre>
          </section>
        </div>

        <section class="soft-card">
          <div class="panel-title"><h3>문체 조합기</h3><span class="tag">최대 3개 선택</span></div>
          <div id="styleCombinerList" class="card-grid"></div>
          <div class="button-row" style="margin-top:12px;">
            <button id="combineStyles" class="btn primary" type="button">조합하기</button>
            <button id="copyCombinedStyle" class="btn" type="button">조합 결과 복사</button>
          </div>
          <div id="styleCollisionResults" class="result-list" style="margin-top:12px;"></div>
          <pre id="combinedStyleResult" class="letter-card" style="white-space:pre-wrap;"></pre>
        </section>

        <section class="soft-card">
          <div class="panel-title"><h3>사용자 문체 추가</h3></div>
          <div class="field-grid">
            <label>문체 이름<input id="customStyleName" data-edit-only placeholder="예: 달콤살벌한 고백체" /></label>
            <label>핵심 정서<input id="customStyleMood" data-edit-only placeholder="예: 달콤함과 불안" /></label>
          </div>
          <label>키워드<input id="customStyleKeywords" data-edit-only placeholder="쉼표로 구분" /></label>
          <label>문체 프롬프트<textarea id="customStylePrompt" data-edit-only></textarea></label>
          <label>짧은 예시 문장<textarea id="customStyleExample" data-edit-only></textarea></label>
          <button id="addCustomStyle" class="btn primary" data-edit-only type="button">사용자 문체 추가</button>
        </section>

        <section class="soft-card">
          <div class="panel-title">
            <h3>기본 문체 라이브러리</h3>
            <div class="button-row">
              <label class="tag"><input id="styleFavoriteOnly" type="checkbox" /> 즐겨찾기만</label>
              <input id="styleSearch" placeholder="문체 검색" />
            </div>
          </div>
          <div id="styleCards" class="card-grid"></div>
        </section>
      </section>
    `;

    ns.Utils.qs("#recommendStyle").addEventListener("click", recommend);
    ns.Utils.qs("#convertWriterReference").addEventListener("click", convertWriterReference);
    ns.Utils.qs("#copyWriterReference").addEventListener("click", () => ns.Utils.copyText(ns.Utils.qs("#writerReferenceResult").textContent, "작가 참고 특징을 복사했어요 ✦"));
    ns.Utils.qs("#combineStyles").addEventListener("click", combineStyles);
    ns.Utils.qs("#copyCombinedStyle").addEventListener("click", () => ns.Utils.copyText(ns.Utils.qs("#combinedStyleResult").textContent, "조합 문체를 복사했어요 ✦"));
    ns.Utils.qs("#addCustomStyle").addEventListener("click", addCustomStyle);
    ns.Utils.qs("#styleSearch").addEventListener("input", ns.Utils.debounce(renderCards, 150));
    ns.Utils.qs("#styleFavoriteOnly").addEventListener("change", renderCards);
    root.addEventListener("change", (event) => {
      if (event.target.matches("[data-combine-check]")) {
        const checked = ns.Utils.qsa("[data-combine-check]:checked");
        if (checked.length > 3) {
          event.target.checked = false;
          ns.Utils.toast("문체는 최대 3개까지 조합할 수 있어요");
        }
      }
    });
    root.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.copyStyle) {
        const item = allStyles().find((one) => one.id === button.dataset.copyStyle);
        if (item) ns.Utils.copyText(item.prompt, "문체 프롬프트를 복사했어요 ✦");
      }
      if (button.dataset.styleFavorite) toggleFavorite(button.dataset.styleFavorite);
    });
    renderCards();
  }

  async function switchTab(tab) {
    activeTab = tab;
    ns.Utils.qsa("[data-studio-tab]").forEach((button) => button.classList.toggle("active", button.dataset.studioTab === tab));
    const body = ns.Utils.qs("#styleStudioBody");
    if (tab === "styles") {
      renderStyleTools(body);
    } else {
      ns.PromptInspector.render(body);
    }
    ns.Lock.applyGate(body);
  }

  const StyleStudio = {
    async render(root) {
      await loadState();
      root.innerHTML = `
        <section class="work-area">
          <div class="panel-title">
            <h2>제작 스튜디오</h2>
            <span class="tag">문체 조합과 프롬프트 검사는 서로 독립된 화면입니다.</span>
          </div>
          <div class="mini-tabs">
            <button class="mini-tab" data-studio-tab="styles" type="button">문체 추천/조합기</button>
            <button class="mini-tab" data-studio-tab="inspector" type="button">프롬프트 오류 검사기</button>
          </div>
          <div id="styleStudioBody"></div>
        </section>
      `;
      ns.Utils.qsa("[data-studio-tab]", root).forEach((button) => {
        button.addEventListener("click", () => switchTab(button.dataset.studioTab));
      });
      await switchTab(activeTab);
    },
  };

  ns.StyleStudio = StyleStudio;
})();
