(function () {
  const ns = (window.Space666 = window.Space666 || {});

  const VARIABLE_KEYS = [
    "background",
    "surface",
    "accent",
    "accent2",
    "text",
    "subtext",
    "border",
    "shadow",
    "radius",
    "padding",
    "title",
    "content",
    "image",
    "buttonText",
  ];

  const CATEGORY_LABELS = {
    layout: "전체 레이아웃",
    background: "배경",
    frame: "프레임",
    card: "카드",
    header: "헤더",
    title: "제목",
    body: "본문",
    speech: "말풍선",
    button: "버튼",
    imageFrame: "이미지 프레임",
    profile: "프로필 영역",
    status: "상태 표시",
    divider: "구분선",
    label: "라벨",
    ribbon: "리본",
    tape: "테이프",
    sticker: "스티커",
    decoration: "장식",
    pattern: "패턴",
    outline: "그림자",
    animation: "애니메이션",
    misc: "기타 양식",
  };

  const DESIGN_FAMILIES = [
    "미니멀",
    "모던",
    "파스텔",
    "몽글몽글",
    "다이어리",
    "스크랩북",
    "Y2K",
    "레트로",
    "고딕",
    "다크 판타지",
    "느와르",
    "사이버펑크",
    "게임 상태창",
    "RPG 인벤토리",
    "비주얼노벨",
    "메신저",
    "SNS 프로필",
    "신문",
    "앨범",
    "공문서",
    "연구 기록",
    "병원 차트",
    "타로 카드",
    "마법서",
    "동양풍",
    "조선풍",
    "무협",
    "일본풍",
    "중국풍",
    "빈티지 편지",
    "로맨스 판타지",
    "스케치",
    "생화학",
    "브루탈리즘",
    "글래스모피즘",
    "스큐어모피즘",
    "모노드라마",
    "갤러리",
    "자연 및 식물",
    "바다",
    "우주",
    "천상계",
    "지옥 및 악마",
    "기업 시스템",
    "매칭 앱",
    "캐릭터 프로필",
    "제작자 코멘트",
  ];

  const PALETTES = [
    ["pastel", "pastel", "#f8edf1", "#fffdfb", "#ad7f8d", "#c7aab5", "#56484d", "#8b747c", "#dac6cc"],
    ["muted", "muted", "#f2eeeb", "#fffdfb", "#9d7481", "#bba7ad", "#55484c", "#8a767c", "#d8c8c8"],
    ["vivid", "vivid", "#f7eef5", "#ffffff", "#d45f96", "#738bd6", "#443942", "#75626e", "#efbfd2"],
    ["dark", "dark", "#2f2a2d", "#463b41", "#d8a9ba", "#9fb8d8", "#f6edf0", "#d1bcc4", "#6b5a62"],
    ["monochrome", "monochrome", "#efefed", "#fffefb", "#65605e", "#aaa29f", "#3f3a38", "#827b78", "#d2cbc8"],
    ["earth", "earth", "#f3eee5", "#fffdf7", "#90775c", "#b59778", "#4f453b", "#7d6f62", "#d6c7b4"],
    ["jewel", "jewel", "#f1edf4", "#fffdfd", "#8c6d9e", "#2f8d8d", "#43384b", "#75647e", "#cfc0d8"],
    ["neon", "neon", "#f1f2f4", "#fffefc", "#b65386", "#5e8bd1", "#423b44", "#756977", "#c4cbe1"],
    ["icy", "icy", "#eef4f4", "#fcffff", "#5f8f9c", "#b2c9d0", "#34484d", "#668087", "#c8dcdf"],
    ["warm", "warm", "#f8efe8", "#fffdf9", "#b8796d", "#d4a470", "#584540", "#896f68", "#e4c9bd"],
    ["retro", "retro", "#f7efe7", "#fffaf3", "#a46f75", "#c9a65f", "#51433c", "#806f61", "#dbc4a8"],
    ["vintage", "vintage", "#f3ebe1", "#fffaf1", "#8e6e75", "#b39a72", "#4f433e", "#7f6e65", "#d6c3ad"],
    ["candy", "candy", "#f9eef2", "#fffdfc", "#bf7d9a", "#8cb5c2", "#4e4148", "#8b707c", "#f1c9d7"],
    ["ocean", "ocean", "#ecf2f3", "#fbffff", "#527f92", "#9cb9c3", "#33464e", "#697f87", "#c3d6dc"],
    ["forest", "forest", "#eef2e8", "#fffff8", "#657d5f", "#b0a66d", "#3f483b", "#707864", "#cbd5be"],
    ["sunset", "sunset", "#f8ede8", "#fffaf8", "#b57078", "#d49d73", "#59433f", "#826b63", "#e5c5b8"],
    ["gothic", "gothic", "#ece8ec", "#fffdfc", "#806b7e", "#a69ca8", "#403941", "#6f6471", "#c8bdc8"],
    ["royal", "royal", "#f2edf4", "#fffdf9", "#7a689e", "#c0a66f", "#3f394d", "#71677f", "#d4c5df"],
    ["cyber", "cyber", "#eef2f5", "#ffffff", "#5e86bd", "#b76d96", "#333f4e", "#64768a", "#c4d2e2"],
  ].map(([id, name, background, surface, accent, accent2, text, subtext, border]) => ({
    id,
    name,
    background,
    surface,
    accent,
    accent2,
    text,
    subtext,
    border,
    shadow: "0 12px 28px rgba(75, 53, 63, .13)",
    radius: "16px",
    padding: "18px",
  }));

  const DEFAULT_RULE = {
    id: "default-html-rule",
    name: "기본 GitHub Pages 규칙",
    platform: "github-pages",
    allowedTags: ["div", "span", "p", "strong", "em", "small", "br", "img"],
    conditionalTags: ["img"],
    bannedTags: ["script", "iframe", "object", "embed", "style", "link", "meta"],
    allowClass: false,
    allowId: false,
    requireInlineStyle: true,
    blockExternalCss: true,
    blockEvents: true,
    allowOneLine: true,
    animations: [
      {
        name: "soft-float",
        elements: "decorations",
        duration: "2.8s",
        iteration: "infinite",
        exampleStyle: "transition:transform .2s ease;",
        enabled: true,
      },
      {
        name: "paper-hover",
        elements: "card",
        duration: ".18s",
        iteration: "once",
        exampleStyle: "transition:box-shadow .18s ease, transform .18s ease;",
        enabled: true,
      },
    ],
    updatedAt: new Date().toISOString(),
  };

  function material(id, name, category, families, code, extra = {}) {
    return {
      id,
      name,
      category,
      description: extra.description || "",
      code,
      tags: extra.tags || [],
      cssProperties: extra.cssProperties || [],
      platform: extra.platform || "github-pages",
      families,
      compatibleMaterials: extra.compatibleMaterials || [],
      incompatibleMaterials: extra.incompatibleMaterials || [],
      requiredVars: extra.requiredVars || [],
      optionalVars: extra.optionalVars || VARIABLE_KEYS,
      weight: extra.weight || 3,
      enabled: extra.enabled !== false,
      isDefault: true,
      createdAt: "2026-06-23T00:00:00.000Z",
      updatedAt: "2026-06-23T00:00:00.000Z",
    };
  }

  const DEFAULT_MATERIALS = [
    material("mat-layout-note", "중앙 메모 레이아웃", "layout", ["미니멀", "다이어리", "파스텔"], `<div style="box-sizing:border-box;width:100%;max-width:560px;margin:12px auto;font-family:'Malgun Gothic',sans-serif;line-height:1.65;color:{{text}};">{{inner}}</div>`, { tags: ["memo", "center"] }),
    material("mat-layout-scrap", "스크랩북 스택", "layout", ["스크랩북", "앨범", "제작자 코멘트"], `<div style="box-sizing:border-box;width:100%;max-width:620px;margin:12px auto;padding:8px;transform:rotate(-.6deg);font-family:'Malgun Gothic',sans-serif;color:{{text}};">{{inner}}</div>`, { tags: ["scrap", "paper"] }),
    material("mat-layout-status", "상태창 레이아웃", "layout", ["게임 상태창", "RPG 인벤토리", "기업 시스템"], `<div style="box-sizing:border-box;width:100%;max-width:540px;margin:12px auto;font-family:'Malgun Gothic',sans-serif;color:{{text}};">{{inner}}</div>`, { tags: ["status", "system"] }),
    material("mat-layout-news", "신문 칼럼 레이아웃", "layout", ["신문", "공문서", "연구 기록"], `<div style="box-sizing:border-box;width:100%;max-width:590px;margin:12px auto;font-family:Georgia,'Malgun Gothic',serif;color:{{text}};">{{inner}}</div>`, { tags: ["article", "record"] }),
    material("mat-layout-chat", "메신저 레이아웃", "layout", ["메신저", "SNS 프로필", "매칭 앱"], `<div style="box-sizing:border-box;width:100%;max-width:520px;margin:12px auto;font-family:'Malgun Gothic',sans-serif;color:{{text}};">{{inner}}</div>`, { tags: ["chat", "sns"] }),
    material("mat-layout-card", "타로 카드 레이아웃", "layout", ["타로 카드", "마법서", "천상계", "지옥 및 악마"], `<div style="box-sizing:border-box;width:100%;max-width:430px;margin:12px auto;font-family:Georgia,'Malgun Gothic',serif;color:{{text}};text-align:center;">{{inner}}</div>`, { tags: ["card", "oracle"] }),

    material("mat-bg-paper", "종이 배경", "background", ["다이어리", "빈티지 편지", "스크랩북"], `<div style="box-sizing:border-box;padding:{{padding}};border-radius:{{radius}};background:linear-gradient(rgba(255,255,255,.58),rgba(255,255,255,.58)),repeating-linear-gradient(0deg,transparent 0 27px,{{border}}33 27px 28px),{{background}};">{{inner}}</div>`, { tags: ["paper", "line"] }),
    material("mat-bg-stripe", "연한 줄무늬 배경", "background", ["파스텔", "Y2K", "레트로"], `<div style="box-sizing:border-box;padding:{{padding}};border-radius:{{radius}};background:repeating-linear-gradient(90deg,{{background}} 0 18px,{{surface}} 18px 36px);">{{inner}}</div>`, { tags: ["stripe"] }),
    material("mat-bg-grid", "작은 격자 배경", "background", ["게임 상태창", "기업 시스템", "사이버펑크"], `<div style="box-sizing:border-box;padding:{{padding}};border-radius:{{radius}};background:linear-gradient({{surface}}cc,{{surface}}cc),linear-gradient(90deg,{{border}}55 1px,transparent 1px),linear-gradient({{border}}55 1px,transparent 1px);background-size:auto,22px 22px,22px 22px;">{{inner}}</div>`, { tags: ["grid"] }),
    material("mat-bg-night", "저채도 밤 배경", "background", ["고딕", "다크 판타지", "느와르"], `<div style="box-sizing:border-box;padding:{{padding}};border-radius:{{radius}};background:radial-gradient(circle at top right,{{accent2}}44,transparent 34%),linear-gradient(135deg,{{background}},{{surface}});">{{inner}}</div>`, { tags: ["dark", "moody"] }),
    material("mat-bg-ocean", "물결 배경", "background", ["바다", "자연 및 식물", "우주"], `<div style="box-sizing:border-box;padding:{{padding}};border-radius:{{radius}};background:linear-gradient(160deg,{{background}},{{surface}} 58%,{{accent2}}22),repeating-radial-gradient(circle at 0 0,transparent 0 12px,{{border}}33 12px 13px);">{{inner}}</div>`, { tags: ["wave"] }),

    material("mat-frame-stitch", "스티치 프레임", "frame", ["몽글몽글", "다이어리", "파스텔"], `<div style="box-sizing:border-box;border:1px dashed {{border}};border-radius:{{radius}};background:{{surface}};box-shadow:{{shadow}};padding:{{padding}};">{{inner}}</div>`, { tags: ["stitch"] }),
    material("mat-frame-folder", "폴더 탭 프레임", "frame", ["기업 시스템", "연구 기록", "병원 차트"], `<div style="box-sizing:border-box;border:1px solid {{border}};border-radius:14px;background:{{surface}};box-shadow:{{shadow}};padding:0;overflow:hidden;"><div style="height:28px;background:{{background}};border-bottom:1px solid {{border}};color:{{subtext}};font-size:12px;padding:6px 12px;box-sizing:border-box;">{{title}}</div><div style="padding:{{padding}};">{{inner}}</div></div>`, { tags: ["folder", "system"], requiredVars: ["title"] }),
    material("mat-frame-pixel", "픽셀 라인 프레임", "frame", ["게임 상태창", "RPG 인벤토리", "사이버펑크"], `<div style="box-sizing:border-box;border:2px solid {{accent}};outline:1px solid {{border}};background:{{surface}};box-shadow:6px 6px 0 {{border}}55;padding:{{padding}};">{{inner}}</div>`, { tags: ["pixel"] }),
    material("mat-frame-gothic", "고딕 얇은 프레임", "frame", ["고딕", "다크 판타지", "타로 카드"], `<div style="box-sizing:border-box;border:1px solid {{border}};border-radius:22px;background:{{surface}};box-shadow:inset 0 0 0 5px {{background}},{{shadow}};padding:calc({{padding}} + 8px);">{{inner}}</div>`, { tags: ["gothic", "ornate"] }),
    material("mat-frame-note", "부드러운 메모 프레임", "frame", ["미니멀", "모던", "빈티지 편지"], `<div style="box-sizing:border-box;border:1px solid {{border}};border-radius:{{radius}};background:{{surface}};box-shadow:{{shadow}};padding:{{padding}};">{{inner}}</div>`, { tags: ["soft"] }),

    material("mat-header-center", "가운데 타이틀", "header", ["미니멀", "파스텔", "몽글몽글"], `<div style="text-align:center;margin-bottom:14px;"><div style="font-size:18px;font-weight:700;color:{{accent}};">{{title}}</div><div style="margin:6px auto 0;width:52px;height:1px;background:{{border}};"></div></div>`, { tags: ["title"], requiredVars: ["title"] }),
    material("mat-header-label", "라벨형 헤더", "header", ["스크랩북", "다이어리", "앨범"], `<div style="display:inline-block;margin-bottom:12px;border:1px solid {{border}};border-radius:999px;background:{{background}};color:{{accent}};padding:5px 12px;font-size:13px;font-weight:700;">{{title}}</div>`, { tags: ["label"], requiredVars: ["title"] }),
    material("mat-header-status", "상태창 헤더", "header", ["게임 상태창", "RPG 인벤토리", "기업 시스템"], `<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:12px;color:{{accent}};font-weight:800;"><span>{{title}}</span><span>LV.666</span></div>`, { tags: ["status"], requiredVars: ["title"] }),
    material("mat-header-news", "신문식 헤더", "header", ["신문", "공문서", "연구 기록"], `<div style="border-bottom:2px double {{border}};margin-bottom:12px;padding-bottom:8px;text-align:left;"><div style="font-size:22px;font-weight:800;color:{{text}};">{{title}}</div><small style="color:{{subtext}};">archive note / 666's Space</small></div>`, { tags: ["article"], requiredVars: ["title"] }),
    material("mat-header-oracle", "오라클 헤더", "header", ["타로 카드", "마법서", "천상계"], `<div style="margin-bottom:14px;color:{{accent}};font-size:20px;font-weight:800;letter-spacing:.08em;">✦ {{title}} ✦</div>`, { tags: ["oracle"], requiredVars: ["title"] }),

    material("mat-body-paragraph", "문단 본문", "body", ["미니멀", "다이어리", "빈티지 편지"], `<p style="margin:0;color:{{text}};font-size:14px;line-height:1.75;">{{content}}</p>`, { tags: ["paragraph"], requiredVars: ["content"] }),
    material("mat-body-note-box", "메모 박스 본문", "body", ["스크랩북", "파스텔", "몽글몽글"], `<div style="box-sizing:border-box;border:1px solid {{border}};border-radius:14px;background:{{background}}99;color:{{text}};padding:13px 14px;line-height:1.7;">{{content}}</div>`, { tags: ["memo"], requiredVars: ["content"] }),
    material("mat-body-stats", "스탯 행 본문", "body", ["게임 상태창", "RPG 인벤토리", "매칭 앱"], `<div style="display:grid;gap:8px;color:{{text}};"><div style="display:flex;justify-content:space-between;border-bottom:1px solid {{border}};padding-bottom:6px;"><span>MOOD</span><strong>{{accent}}</strong></div><div style="display:flex;justify-content:space-between;border-bottom:1px solid {{border}};padding-bottom:6px;"><span>NOTE</span><strong>{{title}}</strong></div><p style="margin:6px 0 0;line-height:1.65;">{{content}}</p></div>`, { tags: ["stats"], requiredVars: ["title", "content"] }),
    material("mat-body-chat", "채팅 본문", "body", ["메신저", "SNS 프로필", "비주얼노벨"], `<div style="display:grid;gap:9px;"><div style="justify-self:start;max-width:82%;border:1px solid {{border}};border-radius:16px 16px 16px 4px;background:{{background}};padding:10px 12px;color:{{text}};">{{content}}</div><div style="justify-self:end;max-width:78%;border-radius:16px 16px 4px 16px;background:{{accent}};padding:10px 12px;color:{{surface}};">{{buttonText}}</div></div>`, { tags: ["chat"], requiredVars: ["content", "buttonText"] }),
    material("mat-body-profile", "프로필 행 본문", "body", ["캐릭터 프로필", "SNS 프로필", "매칭 앱"], `<div style="display:grid;gap:7px;text-align:left;"><div><span style="color:{{accent}};font-weight:700;">Name</span> <span>{{title}}</span></div><div><span style="color:{{accent}};font-weight:700;">Memo</span> <span>{{content}}</span></div><div><span style="color:{{accent}};font-weight:700;">Mood</span> <span>{{buttonText}}</span></div></div>`, { tags: ["profile"], requiredVars: ["title", "content"] }),
    material("mat-body-quote", "인용 본문", "body", ["로맨스 판타지", "모노드라마", "비주얼노벨"], `<div style="border-left:3px solid {{accent}};padding-left:13px;text-align:left;color:{{text}};line-height:1.8;"><em>{{content}}</em></div>`, { tags: ["quote"], requiredVars: ["content"] }),

    material("mat-image-polaroid", "폴라로이드 이미지", "imageFrame", ["다이어리", "앨범", "스크랩북"], `<div style="width:138px;margin:0 auto 13px;border:1px solid {{border}};border-radius:10px;background:{{surface}};padding:8px 8px 24px;box-shadow:{{shadow}};transform:rotate(-1.5deg);"><img src="{{image}}" alt="" style="display:block;width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:7px;background:{{background}};" /></div>`, { tags: ["image"], requiredVars: ["image"] }),
    material("mat-image-circle", "원형 프로필 이미지", "imageFrame", ["캐릭터 프로필", "SNS 프로필", "매칭 앱"], `<div style="width:112px;height:112px;margin:0 auto 13px;border:2px solid {{border}};border-radius:50%;background:{{background}};overflow:hidden;"><img src="{{image}}" alt="" style="width:100%;height:100%;object-fit:cover;" /></div>`, { tags: ["avatar"], requiredVars: ["image"] }),
    material("mat-image-stamp", "우표형 이미지", "imageFrame", ["빈티지 편지", "신문", "공문서"], `<div style="width:108px;margin:0 0 12px auto;border:1px dashed {{border}};background:{{surface}};padding:6px;transform:rotate(2deg);"><img src="{{image}}" alt="" style="display:block;width:100%;aspect-ratio:4/3;object-fit:cover;filter:saturate(.86);" /></div>`, { tags: ["stamp"], requiredVars: ["image"] }),

    material("mat-button-pill", "말랑한 버튼", "button", ["파스텔", "몽글몽글", "메신저"], `<div style="display:inline-block;margin-top:14px;border:1px solid {{border}};border-radius:999px;background:{{accent}};color:{{surface}};padding:8px 14px;font-weight:700;">{{buttonText}}</div>`, { tags: ["pill"], requiredVars: ["buttonText"] }),
    material("mat-button-ticket", "티켓 버튼", "button", ["레트로", "Y2K", "앨범"], `<div style="display:inline-block;margin-top:14px;border:1px dashed {{border}};background:{{background}};color:{{accent}};padding:8px 14px;font-weight:700;">{{buttonText}}</div>`, { tags: ["ticket"], requiredVars: ["buttonText"] }),
    material("mat-button-system", "시스템 버튼", "button", ["게임 상태창", "기업 시스템", "사이버펑크"], `<div style="display:inline-block;margin-top:14px;border:1px solid {{accent}};background:{{background}};color:{{accent}};padding:7px 12px;font-weight:800;">[ {{buttonText}} ]</div>`, { tags: ["system"], requiredVars: ["buttonText"] }),
    material("mat-button-none", "버튼 없음", "button", DESIGN_FAMILIES, ``, { tags: ["none"], weight: 1 }),

    material("mat-deco-ribbon", "리본 장식", "decoration", ["다이어리", "파스텔", "로맨스 판타지"], `<div style="margin:12px auto 0;width:72px;height:12px;border-radius:999px;background:{{accent2}}66;box-shadow:inset 0 0 0 1px {{border}};"></div>`, { tags: ["ribbon"] }),
    material("mat-deco-divider", "얇은 구분선", "decoration", ["미니멀", "공문서", "연구 기록"], `<div style="height:1px;margin:14px 0;background:linear-gradient(90deg,transparent,{{border}},transparent);"></div>`, { tags: ["divider"] }),
    material("mat-deco-corners", "모서리 장식", "decoration", ["고딕", "타로 카드", "마법서"], `<div style="margin-top:14px;color:{{accent2}};font-size:13px;">◇ ◆ ◇</div>`, { tags: ["ornament"] }),
    material("mat-deco-tags", "작은 태그 장식", "decoration", ["SNS 프로필", "매칭 앱", "캐릭터 프로필"], `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:14px;"><span style="border:1px solid {{border}};border-radius:999px;background:{{background}};padding:4px 9px;color:{{subtext}};">#{{title}}</span><span style="border:1px solid {{border}};border-radius:999px;background:{{background}};padding:4px 9px;color:{{subtext}};">#666space</span></div>`, { tags: ["tag"], requiredVars: ["title"] }),
  ];

  function normalizeList(value) {
    if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
    return String(value || "")
      .split(/[,;\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function randomIndex(max) {
    return Math.floor(Math.random() * max);
  }

  function weightedPick(list) {
    if (!list.length) return null;
    const total = list.reduce((sum, item) => sum + Math.max(1, Number(item.weight || 1)), 0);
    let cursor = Math.random() * total;
    for (const item of list) {
      cursor -= Math.max(1, Number(item.weight || 1));
      if (cursor <= 0) return item;
    }
    return list[list.length - 1];
  }

  function escapeAttr(value) {
    return String(value ?? "").replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }

  function wrapMaterial(material, inner) {
    const code = material?.code || "{{inner}}";
    return code.includes("{{inner}}") ? code.replaceAll("{{inner}}", inner || "") : `${code}${inner || ""}`;
  }

  function inferFamily(concept) {
    const text = String(concept || "").toLowerCase();
    const rules = [
      [/게임|상태|스탯|rpg|퀘스트|inventory/i, "게임 상태창"],
      [/메신저|채팅|말풍선|dm|sns/i, "메신저"],
      [/신문|기사|공문|문서|차트|연구/i, "신문"],
      [/고딕|다크|악마|지옥|마법|타로/i, "고딕"],
      [/바다|물결|파도|ocean/i, "바다"],
      [/우주|별|천상|행성/i, "우주"],
      [/프로필|캐릭터|소개|매칭/i, "캐릭터 프로필"],
      [/스크랩|앨범|스티커|다이어리|메모/i, "다이어리"],
      [/레트로|y2k|빈티지/i, "레트로"],
    ];
    const found = rules.find(([regex]) => regex.test(text));
    return found ? found[1] : DESIGN_FAMILIES[randomIndex(DESIGN_FAMILIES.length)];
  }

  function keywordScore(material, concept) {
    const text = String(concept || "").toLowerCase();
    return (material.tags || []).reduce((score, tag) => score + (text.includes(String(tag).toLowerCase()) ? 2 : 0), 0);
  }

  function paletteByMode(options, history) {
    const direct = {
      background: options.background,
      surface: options.surface,
      accent: options.accent,
      accent2: options.accent2,
      text: options.text,
      subtext: options.subtext,
      border: options.border,
    };
    if (options.paletteMode === "direct" && Object.values(direct).some(Boolean)) {
      const base = PALETTES.find((one) => one.id === "muted");
      return { ...base, ...Object.fromEntries(Object.entries(direct).filter(([, value]) => value)), id: "direct", name: "직접 입력" };
    }
    if (options.paletteId) {
      const saved = PALETTES.find((one) => one.id === options.paletteId);
      if (saved) return saved;
    }
    if (options.paletteMode === "keyword") {
      const text = String(options.concept || "");
      const hit = PALETTES.find((one) => text.toLowerCase().includes(one.id) || text.includes(one.name));
      if (hit) return hit;
    }
    let candidates = [...PALETTES];
    if (options.paletteMode === "analogous") candidates = PALETTES.filter((one) => ["pastel", "muted", "warm", "retro", "vintage", "candy"].includes(one.id));
    if (options.paletteMode === "complementary") candidates = PALETTES.filter((one) => ["jewel", "ocean", "forest", "sunset", "royal", "cyber"].includes(one.id));
    if (options.paletteMode === "triadic") candidates = PALETTES.filter((one) => ["vivid", "neon", "icy", "gothic", "earth"].includes(one.id));
    const recent = new Set((history || []).slice(0, 3).map((item) => item.paletteId));
    const fresh = candidates.filter((one) => !recent.has(one.id));
    return (fresh.length ? fresh : candidates)[randomIndex((fresh.length ? fresh : candidates).length)];
  }

  async function ensureDefaults() {
    const materials = await ns.Storage.getAll("htmlMaterials");
    if (!materials.length) {
      await ns.Storage.bulkPut("htmlMaterials", DEFAULT_MATERIALS);
    }
    const rules = await ns.Storage.getAll("htmlRules");
    if (!rules.length) {
      await ns.Storage.put("htmlRules", DEFAULT_RULE);
    }
    const palettes = await ns.Storage.getAll("htmlPalettes");
    if (!palettes.length) {
      await ns.Storage.bulkPut(
        "htmlPalettes",
        PALETTES.map((palette) => ({ ...palette, isDefault: true, updatedAt: new Date().toISOString() }))
      );
    }
  }

  async function getActiveRule() {
    await ensureDefaults();
    const rules = await ns.Storage.getAll("htmlRules");
    return rules.find((rule) => rule.active) || rules[0] || DEFAULT_RULE;
  }

  function chooseMaterial(materials, category, family, options, history, manualId) {
    if (manualId) return materials.find((item) => item.id === manualId && item.enabled !== false) || null;
    const recentIds = new Set((history || []).slice(0, options.diversity === "stable" ? 1 : 4).flatMap((item) => Object.values(item.materialIds || {})));
    let list = materials.filter((item) => item.category === category && item.enabled !== false);
    const familyList = list.filter((item) => !item.families?.length || item.families.includes(family));
    if (familyList.length) list = familyList;
    if (options.diversity !== "stable") {
      const fresh = list.filter((item) => !recentIds.has(item.id));
      if (fresh.length) list = fresh;
    }
    list = list
      .map((item) => ({ ...item, weight: Math.max(1, Number(item.weight || 1) + keywordScore(item, options.concept)) }))
      .sort((a, b) => String(a.name).localeCompare(String(b.name), "ko"));
    if (options.diversity === "wild") {
      return list[randomIndex(list.length)] || null;
    }
    return weightedPick(list);
  }

  function applyVariables(code, variables) {
    const warnings = [];
    const html = String(code || "").replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (full, key) => {
      if (key === "inner") return "";
      if (Object.prototype.hasOwnProperty.call(variables, key)) return escapeAttr(variables[key]);
      warnings.push({ level: "warning", title: "정의되지 않은 변수", message: `${full} 변수는 값이 없어 그대로 남았습니다.` });
      return full;
    });
    return { html, warnings };
  }

  function inspectHtml(code, config = {}) {
    const source = String(code || "");
    const rule = config.rule || DEFAULT_RULE;
    const results = { errors: [], warnings: [], infos: [], suggestions: [] };
    const push = (level, title, message) => {
      const key = level === "error" ? "errors" : level === "warning" ? "warnings" : level === "suggestion" ? "suggestions" : "infos";
      results[key].push({ level, title, message });
    };
    const banned = new Set(normalizeList(rule.bannedTags).map((tag) => tag.toLowerCase()));
    const allowed = new Set(normalizeList(rule.allowedTags).map((tag) => tag.toLowerCase()));
    const conditional = new Set(normalizeList(rule.conditionalTags).map((tag) => tag.toLowerCase()));
    const tagRegex = /<\/?([a-z][a-z0-9-]*)([^>]*)>/gi;
    const stack = [];
    const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
    let match;
    while ((match = tagRegex.exec(source))) {
      const raw = match[0];
      const tag = match[1].toLowerCase();
      const attrs = match[2] || "";
      if (banned.has(tag)) push("error", "금지 태그", `<${tag}> 태그는 현재 플랫폼 규칙에서 금지되어 있습니다.`);
      if (allowed.size && !allowed.has(tag) && !conditional.has(tag)) push("warning", "허용 목록 외 태그", `<${tag}> 태그는 허용 목록에 없습니다.`);
      if (config.divSpanOnly && !["div", "span", "br"].includes(tag)) push("warning", "div/span 모드", `<${tag}> 태그가 포함되어 있습니다.`);
      if (rule.blockEvents !== false && /\son[a-z]+\s*=/i.test(attrs)) push("error", "이벤트 속성", "onclick, onerror 같은 JavaScript 이벤트 속성은 금지됩니다.");
      if (rule.allowClass === false && /\sclass\s*=/i.test(attrs)) push("info", "class 사용", "현재 규칙은 class보다 인라인 style 중심 사용을 권장합니다.");
      if (rule.allowId === false && /\sid\s*=/i.test(attrs)) push("info", "id 사용", "현재 규칙은 id보다 인라인 style 중심 사용을 권장합니다.");
      if (rule.requireInlineStyle && !/\sstyle\s*=/i.test(attrs) && !raw.startsWith("</") && !["br"].includes(tag)) {
        push("warning", "인라인 style 누락", `<${tag}> 요소에 style이 없어 붙여넣는 위치의 CSS 영향을 받을 수 있습니다.`);
      }
      if (rule.blockExternalCss !== false && /\shref\s*=\s*["'][^"']+\.css/i.test(attrs)) push("error", "외부 CSS", "외부 CSS 파일 연결은 현재 규칙에서 금지되어 있습니다.");
      if (raw.startsWith("</")) {
        const last = stack.pop();
        if (last && last !== tag) push("error", "태그 중첩", `</${tag}> 앞의 열린 태그 <${last}>와 맞지 않습니다.`);
      } else if (!raw.endsWith("/>") && !voidTags.has(tag)) {
        stack.push(tag);
      }
    }
    if (stack.length) push("error", "닫히지 않은 태그", `${stack.slice(-5).join(", ")} 태그가 닫히지 않았습니다.`);
    if (/<script\b/i.test(source)) push("error", "script 태그", "script 태그는 미리보기에서 제거되며 배포용 HTML에도 권장하지 않습니다.");
    if (/\{\{[^}]+\}\}/.test(source)) push("warning", "남은 변수", "치환되지 않은 {{variable}} 값이 남아 있습니다.");
    if (/width\s*:\s*\d{3,}px/i.test(source)) push("warning", "고정 폭", "모바일에서 깨질 수 있으니 max-width와 width:100% 조합을 권장합니다.");
    if (/height\s*:\s*\d+px/i.test(source)) push("warning", "고정 높이", "본문이 넘칠 수 있으니 min-height 또는 padding 중심을 권장합니다.");
    if (/overflow\s*:\s*hidden/i.test(source)) push("info", "overflow:hidden", "내용이 길어질 때 잘릴 수 있습니다.");
    if (!source.trim()) push("info", "빈 HTML", "검사할 HTML을 입력해 주세요.");
    if (!results.errors.length && !results.warnings.length && source.trim()) push("info", "검사 완료", "현재 규칙 기반 검사에서 큰 문제를 찾지 못했습니다.");
    return results;
  }

  function sanitizeHtml(code) {
    return String(code || "")
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/\s+on\w+\s*=\s*(['"]).*?\1/gi, "")
      .replace(/\s+on\w+\s*=\s*[^\s>]+/gi, "")
      .replace(/<(iframe|object|embed)\b[\s\S]*?<\/\1>/gi, "")
      .replace(/<(iframe|object|embed)\b[^>]*?>/gi, "");
  }

  async function generate(options = {}) {
    await ensureDefaults();
    const materials = await ns.Storage.getAll("htmlMaterials");
    const history = (await ns.Storage.getAll("htmlGenerationHistory")).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    let family = options.designFamily || inferFamily(options.concept);
    if (options.forceDifferent) {
      const recentFamilies = new Set(history.slice(0, 3).map((item) => item.family));
      const freshFamilies = DESIGN_FAMILIES.filter((item) => !recentFamilies.has(item));
      family = freshFamilies[randomIndex(freshFamilies.length)] || family;
    }
    const palette = paletteByMode(options, history);
    const variables = {
      ...palette,
      radius: options.radius || palette.radius || "16px",
      padding: options.padding || palette.padding || "18px",
      shadow: options.shadow || palette.shadow || "0 12px 28px rgba(75, 53, 63, .13)",
      title: options.title || options.concept || "Untitled Note",
      content: options.content || "이곳에 본문을 입력하면 등록된 HTML 재료의 변수로 치환됩니다.",
      image: options.image || "",
      buttonText: options.buttonText || "Read more",
    };
    const manual = options.manual || {};
    const categories = ["layout", "background", "frame", "header", "imageFrame", "body", "button", "decoration"];
    const picks = {};
    categories.forEach((category) => {
      if (category === "imageFrame" && !variables.image && !manual[category]) return;
      picks[category] = chooseMaterial(materials, category, family, options, history, manual[category]);
    });
    let inner = [picks.header, picks.imageFrame, picks.body, picks.button, picks.decoration].map((item) => item?.code || "").join("");
    inner = wrapMaterial(picks.frame, inner);
    inner = wrapMaterial(picks.background, inner);
    inner = wrapMaterial(picks.layout, inner);
    const replaced = applyVariables(inner, variables);
    const rule = await getActiveRule();
    const results = inspectHtml(replaced.html, { rule });
    replaced.warnings.forEach((warning) => results.warnings.push(warning));
    const signature = categories.map((category) => picks[category]?.id || "-").join("|");
    const record = {
      id: ns.Utils.uid("html-history"),
      concept: options.concept || "",
      family,
      paletteId: palette.id,
      materialIds: Object.fromEntries(categories.map((category) => [category, picks[category]?.id || ""])),
      signature,
      createdAt: new Date().toISOString(),
    };
    await ns.Storage.put("htmlGenerationHistory", record);
    return {
      html: replaced.html,
      family,
      palette,
      picks,
      materialIds: record.materialIds,
      signature,
      results,
      rule,
    };
  }

  function makeMaterialFromCode(data) {
    const now = new Date().toISOString();
    return {
      id: data.id || ns.Utils.uid("html-material"),
      name: data.name || "새 HTML 재료",
      category: data.category || "misc",
      description: data.description || "",
      code: data.code || "",
      tags: normalizeList(data.tags),
      cssProperties: normalizeList(data.cssProperties),
      platform: data.platform || "github-pages",
      families: normalizeList(data.families),
      compatibleMaterials: normalizeList(data.compatibleMaterials),
      incompatibleMaterials: normalizeList(data.incompatibleMaterials),
      requiredVars: normalizeList(data.requiredVars),
      optionalVars: normalizeList(data.optionalVars),
      weight: Math.max(1, Number(data.weight || 3)),
      enabled: data.enabled !== false,
      isDefault: Boolean(data.isDefault),
      createdAt: data.createdAt || now,
      updatedAt: now,
    };
  }

  ns.HtmlGenerator = {
    VARIABLE_KEYS,
    CATEGORY_LABELS,
    DESIGN_FAMILIES,
    PALETTES,
    DEFAULT_RULE,
    DEFAULT_MATERIALS,
    ensureDefaults,
    getActiveRule,
    generate,
    inspectHtml,
    sanitizeHtml,
    makeMaterialFromCode,
    normalizeList,
  };
})();
