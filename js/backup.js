(function () {
  const ns = (window.Space666 = window.Space666 || {});

  async function changeCover(id, fallback) {
    if (!ns.Lock.require("커버 이미지를 변경")) return;
    const file = await ns.Utils.pickImage();
    if (!file) return;
    const dataUrl = await ns.Utils.readFileAsDataURL(file);
    await ns.Storage.saveImage(id, file, dataUrl);
    ns.Utils.toast("커버 이미지를 변경했어요");
    await ns.Router.refreshSidebar();
  }

  async function exportBackup() {
    const data = await ns.Storage.exportAll();
    const stamp = new Date().toISOString().slice(0, 10);
    ns.Utils.downloadJson(`666s-space-backup-${stamp}.json`, data);
    ns.Utils.toast("백업 파일을 만들었어요");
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

  async function importBackup() {
    if (!ns.Lock.require("백업을 불러오기")) return;
    const file = await pickJsonFile();
    if (!file) return;
    const text = await file.text();
    const data = JSON.parse(text);
    if (!(await ns.Utils.confirmDialog("백업 불러오기", "현재 브라우저 저장 데이터를 백업 파일 내용으로 교체할까요?", "불러오기"))) return;
    await ns.Storage.importAll(data);
    ns.Utils.toast("백업을 불러왔어요");
    document.dispatchEvent(new CustomEvent("space666:themechange"));
    await ns.Router.showDiary("settings");
  }

  async function clearAllData() {
    if (!ns.Lock.require("전체 삭제")) return;
    const first = await ns.Utils.confirmDialog("전체 데이터 삭제", "프롬프트, 이미지, HTML, 검사 결과, 사용자 문체를 모두 삭제할까요?", "삭제");
    if (!first) return;
    const second = await ns.Utils.promptDialog("삭제 확인", "정말 삭제하려면 DELETE를 입력해 주세요.", "text", "DELETE");
    if (second !== "DELETE") {
      ns.Utils.toast("삭제를 취소했어요");
      return;
    }
    await ns.Storage.clearAll();
    ns.Utils.toast("전체 데이터를 삭제했어요");
    await ns.Router.showDiary("settings");
  }

  function changePasscode() {
    if (!ns.Lock.require("비밀번호를 변경")) return;
    const current = ns.Utils.qs("#currentPasscode").value;
    const saved = localStorage.getItem("space666:passcode") || "0608";
    const next = ns.Utils.qs("#newPasscode").value;
    if (current !== saved) {
      ns.Utils.toast("현재 비밀번호가 맞지 않아요");
      return;
    }
    ns.Lock.setPasscode(next);
    ns.Utils.qs("#currentPasscode").value = "";
    ns.Utils.qs("#newPasscode").value = "";
  }

  function changeTheme() {
    if (!ns.Lock.require("테마를 변경")) return;
    const theme = ns.Utils.qs("#themeSelect").value;
    localStorage.setItem("space666:theme", theme);
    document.dispatchEvent(new CustomEvent("space666:themechange"));
    ns.Utils.toast("테마를 바꿨어요");
  }

  const Backup = {
    async render(root) {
      const theme = localStorage.getItem("space666:theme") || "strawberry";
      root.innerHTML = `
        <section class="work-area">
          <div class="panel-title">
            <h2>설정 및 백업</h2>
            <span class="tag">브라우저 안에만 저장</span>
          </div>

          <div class="studio-grid">
            <section class="soft-card">
              <div class="panel-title"><h3>잠금 안내</h3></div>
              <p>앱 시작 시 기본은 보기 모드입니다. 보기 모드에서는 검색, 보기, 복사만 사용하고, 추가·수정·삭제·이미지 등록·백업 불러오기·전체 삭제는 잠금 해제 후 사용할 수 있어요.</p>
              <p>이 잠금은 강력한 보안 기능이 아니라 개인용 실수 방지 장치입니다. 같은 브라우저를 쓰는 사람에게 데이터를 숨기는 용도로는 충분하지 않습니다.</p>
              <div class="field-grid">
                <label>현재 비밀번호
                  <input id="currentPasscode" data-edit-only type="password" placeholder="비밀번호 입력" />
                </label>
                <label>새 비밀번호
                  <input id="newPasscode" data-edit-only type="password" placeholder="4자 이상" />
                </label>
              </div>
              <button id="changePasscode" class="btn primary" data-edit-only type="button">비밀번호 변경</button>
            </section>

            <section class="soft-card">
              <div class="panel-title"><h3>테마</h3></div>
              <label>테마 선택
                <select id="themeSelect" data-edit-only>
                  <option value="strawberry">Strawberry Diary</option>
                  <option value="lavender">Lavender Lace</option>
                  <option value="mint">Mint Memo</option>
                </select>
              </label>
              <div class="tag-row" style="margin:12px 0;">
                <span class="theme-chip tag"><span class="swatch strawberry"></span> Strawberry Diary</span>
                <span class="theme-chip tag"><span class="swatch lavender"></span> Lavender Lace</span>
                <span class="theme-chip tag"><span class="swatch mint"></span> Mint Memo</span>
              </div>
              <button id="saveTheme" class="btn primary" data-edit-only type="button">테마 저장</button>
            </section>
          </div>

          <section class="soft-card">
            <div class="panel-title"><h3>커버 이미지</h3></div>
            <div class="button-row">
              <button id="changeCoverMain" class="btn" data-edit-only type="button">큰 대표 이미지 변경</button>
              <button id="changeCoverSide" class="btn" data-edit-only type="button">작은 캐릭터 이미지 변경</button>
            </div>
          </section>

          <section class="soft-card">
            <div class="panel-title"><h3>전체 데이터 백업</h3></div>
            <p>백업 JSON에는 버전 정보와 IndexedDB에 저장한 프롬프트, 이미지, HTML, 검사 결과, 사용자 문체, 즐겨찾기가 포함됩니다.</p>
            <div class="button-row">
              <button id="exportBackup" class="btn primary" type="button">전체 데이터 내보내기</button>
              <button id="importBackup" class="btn" data-edit-only type="button">전체 데이터 불러오기</button>
              <button id="clearAllData" class="btn ghost" data-edit-only type="button">전체 데이터 삭제</button>
            </div>
          </section>

          <section class="soft-card">
            <div class="panel-title"><h3>앱 정보</h3></div>
            <div class="tag-row">
              <span class="tag">666's Space</span>
              <span class="tag">666의 저장소</span>
              <span class="tag">i LoVe Y♥U</span>
              <span class="tag">HTML/CSS/JavaScript only</span>
            </div>
            <p>서버, 로그인, 데이터베이스, 유료 API 없이 동작하는 GitHub Pages용 정적 웹앱입니다. 모든 자료는 현재 브라우저의 localStorage, sessionStorage, IndexedDB에만 저장됩니다.</p>
          </section>

          <section class="soft-card">
            <div class="panel-title"><h3>GitHub Pages 배포 안내</h3></div>
            <ol>
              <li>이 폴더의 파일을 GitHub 저장소 루트에 올립니다.</li>
              <li>GitHub 저장소 Settings → Pages에서 Branch를 선택합니다.</li>
              <li>배포 후 표시되는 Pages 주소로 접속합니다.</li>
              <li>데이터는 접속한 브라우저 안에 저장되므로, 기기를 바꾸기 전 백업 JSON을 내보내세요.</li>
            </ol>
          </section>
        </section>
      `;
      ns.Utils.qs("#themeSelect").value = theme;
      ns.Utils.qs("#changePasscode").addEventListener("click", changePasscode);
      ns.Utils.qs("#saveTheme").addEventListener("click", changeTheme);
      ns.Utils.qs("#changeCoverMain").addEventListener("click", () => changeCover("cover-main", "main"));
      ns.Utils.qs("#changeCoverSide").addEventListener("click", () => changeCover("cover-side", "side"));
      ns.Utils.qs("#exportBackup").addEventListener("click", exportBackup);
      ns.Utils.qs("#importBackup").addEventListener("click", importBackup);
      ns.Utils.qs("#clearAllData").addEventListener("click", clearAllData);
      ns.Lock.applyGate(root);
    },
  };

  ns.Backup = Backup;
})();
