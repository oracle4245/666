(function () {
  const ns = (window.Space666 = window.Space666 || {});
  const SESSION_KEY = "space666:editMode";
  const PASSCODE_KEY = "space666:passcode";

  function passcode() {
    return localStorage.getItem(PASSCODE_KEY) || "0608";
  }

  function emit() {
    document.dispatchEvent(new CustomEvent("space666:lockchange", { detail: { unlocked: Lock.isUnlocked() } }));
  }

  const Lock = {
    isUnlocked() {
      return sessionStorage.getItem(SESSION_KEY) === "true";
    },

    async toggle() {
      if (Lock.isUnlocked()) {
        Lock.lock();
      } else {
        await Lock.unlock();
      }
    },

    async unlock() {
      const value = await ns.Utils.promptDialog("잠금 해제", "비밀번호를 입력해 주세요.", "password", "비밀번호 입력");
      if (value === passcode()) {
        sessionStorage.setItem(SESSION_KEY, "true");
        ns.Utils.toast("편집 모드로 전환했어요");
        emit();
        return true;
      }
      if (value !== null) ns.Utils.toast("비밀번호가 올바르지 않습니다.");
      return false;
    },

    lock() {
      sessionStorage.removeItem(SESSION_KEY);
      ns.Utils.toast("보기 모드로 전환했어요");
      emit();
    },

    require(action = "수정") {
      if (Lock.isUnlocked()) return true;
      ns.Utils.toast(`${action}하려면 잠금 해제가 필요해요`);
      return false;
    },

    setPasscode(next) {
      const clean = String(next || "").trim();
      if (clean.length < 4) {
        ns.Utils.toast("비밀번호는 4자 이상으로 설정해 주세요");
        return false;
      }
      localStorage.setItem(PASSCODE_KEY, clean);
      ns.Utils.toast("비밀번호를 변경했어요");
      return true;
    },

    applyGate(root = document) {
      const unlocked = Lock.isUnlocked();
      ns.Utils.qsa("[data-edit-only]", root).forEach((node) => {
        if ("disabled" in node) node.disabled = !unlocked;
        node.setAttribute("aria-disabled", String(!unlocked));
      });
      ns.Utils.qsa("[data-lock-state]", root).forEach((node) => {
        node.textContent = unlocked ? "편집 모드" : "보기 모드";
        node.classList.toggle("unlocked", unlocked);
      });
      ns.Utils.qsa("[data-lock-toggle]", root).forEach((node) => {
        node.textContent = unlocked ? "잠금" : "잠금 해제";
      });
    },

    bind(root = document) {
      ns.Utils.qsa("[data-lock-toggle]", root).forEach((node) => {
        node.addEventListener("click", () => Lock.toggle());
      });
      Lock.applyGate(root);
    },
  };

  document.addEventListener("space666:lockchange", () => Lock.applyGate(document));
  ns.Lock = Lock;
})();
