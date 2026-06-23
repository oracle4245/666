# 666's Space

한국어 표시명: **666의 공간**  
부제: **i LoVe Y♡**

브라우저 안에서만 동작하는 정적 웹앱입니다. 서버, 로그인, 외부 데이터베이스, 유료 API 없이 HTML/CSS/JavaScript와 IndexedDB/localStorage만 사용합니다.

## 변경 요약

- 프롬프트 보관소는 `#prompt-library`, `#prompt-new`, `#prompt-edit?id=...` 해시 기반 화면으로 분리했습니다.
- 목록 화면은 검색, 카테고리, 태그, 즐겨찾기, 정렬, 카드/목록 보기만 표시합니다.
- 등록/수정 화면은 별도 화면으로 이동하며, 저장하지 않은 변경사항이 있으면 이동 전 확인합니다.
- HTML 스튜디오는 코드 편집, 템플릿 생성기, HTML 재료실, 허용 규칙 탭으로 분리했습니다.
- HTML 생성기는 등록된 HTML 재료와 플랫폼 규칙을 조합하는 정적 규칙 기반 방식입니다. AI API를 사용하지 않습니다.
- 제작 스튜디오의 프롬프트 오류 검사기는 단일 로어북 textarea 대신 `lorebookEntries` 배열을 사용합니다.
- 로어북 항목은 제목, 키워드, 내용, 활성 여부, 순서, 접기 상태를 가집니다.
- 프로필 카드 하단의 `Today's Atelier` 문구는 잠금 해제 상태에서 한 줄 메시지로 수정할 수 있습니다.
- 잠금 해제 창과 설정 화면 입력칸에서 비밀번호 힌트 문구를 제거했습니다.

## HTML 재료 데이터 구조

HTML 재료는 IndexedDB의 `htmlMaterials` 저장소에 저장됩니다.

```js
{
  id: "html-material-id",
  name: "재료 이름",
  category: "frame",
  description: "설명",
  code: "<div style=\"...\">{{title}}</div>",
  tags: ["paper", "memo"],
  cssProperties: ["border", "background"],
  platform: "github-pages",
  families: ["다이어리", "스크랩북"],
  compatibleMaterials: [],
  incompatibleMaterials: [],
  requiredVars: ["title"],
  optionalVars: ["content", "buttonText"],
  weight: 3,
  enabled: true
}
```

기본 재료는 38개가 등록됩니다. 지원 변수는 `{{background}}`, `{{surface}}`, `{{accent}}`, `{{accent2}}`, `{{text}}`, `{{subtext}}`, `{{border}}`, `{{shadow}}`, `{{radius}}`, `{{padding}}`, `{{title}}`, `{{content}}`, `{{image}}`, `{{buttonText}}`입니다.

## HTML 조합 방식

생성기는 요청 문장에서 디자인 계열을 추정하고, 레이아웃, 배경, 프레임, 헤더, 본문, 버튼, 장식을 각각 선택해 조합합니다. 최근 생성 이력은 `htmlGenerationHistory`에 저장되어 같은 계열, 같은 팔레트, 같은 재료가 반복되지 않도록 선택 후보에서 우선 제외됩니다.

색상은 직접 입력, 저장 팔레트, 키워드 기반, 무작위, 유사색, 보색, 삼색 방식으로 고를 수 있습니다. 생성 결과는 HTML 오류 검사기와 같은 `htmlRules` 규칙으로 검사합니다.

## 로어북 데이터 구조

검사 결과 저장본의 `inputs.lorebookEntries`에 배열로 저장됩니다.

```js
{
  id: "lorebook-id",
  title: "페어리",
  keywords: ["페어리", "Pairly"],
  content: "테스트가 개발한 AI 기반 매칭 애플리케이션이다.",
  enabled: true,
  order: 0,
  collapsed: false
}
```

기존 검사 결과에 단일 `inputs.lorebook` 문자열이 있으면 앱 시작 시 `기존 로어북` 항목 1개로 자동 변환합니다.

## 로어북 검사 규칙

- 제목, 키워드, 내용 누락
- 같은 항목 안의 키워드 중복
- 서로 다른 항목의 동일 키워드
- 너무 일반적인 키워드
- 키워드와 내용 연결이 약한 항목
- 동일 문장 반복
- 너무 긴 문장과 너무 긴 로어북 내용
- 캐릭터, 세계관, 출력 규칙, 문체 지시와 로어북 간 충돌 가능성
- 변수 표기 혼용과 정의되지 않은 변수
- 코드블록, HTML, 출력 형식 관련 규칙 충돌

검사기는 규칙 기반 안내 도구이므로 모든 의미 충돌을 완벽히 판정하지는 않습니다.
