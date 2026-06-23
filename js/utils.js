(function () {
  const ns = (window.Space666 = window.Space666 || {});

  const Utils = {
    qs(selector, root = document) {
      return root.querySelector(selector);
    },

    qsa(selector, root = document) {
      return Array.from(root.querySelectorAll(selector));
    },

    escapeHtml(value) {
      return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    },

    uid(prefix = "id") {
      if (window.crypto && crypto.randomUUID) {
        return `${prefix}-${crypto.randomUUID()}`;
      }
      return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    },

    formatDate(value) {
      if (!value) return "-";
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return "-";
      return new Intl.DateTimeFormat("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    },

    parseTags(value) {
      return String(value || "")
        .split(/[#,，,\s]+/)
        .map((tag) => tag.trim())
        .filter(Boolean)
        .filter((tag, index, all) => all.indexOf(tag) === index);
    },

    tagsToText(tags) {
      return Array.isArray(tags) ? tags.join(", ") : "";
    },

    normalizePromptPart(value) {
      return String(value || "")
        .replace(/\s+/g, " ")
        .replace(/^[,\s]+|[,\s]+$/g, "")
        .trim();
    },

    joinPromptParts(parts) {
      return parts
        .map((part) => Utils.normalizePromptPart(part))
        .filter(Boolean)
        .join(", ");
    },

    async copyText(text, success = "복사했어요 ✦") {
      const value = String(text || "");
      if (!value.trim()) {
        Utils.toast("복사할 내용이 비어 있어요");
        return false;
      }
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(value);
        } else {
          const area = document.createElement("textarea");
          area.value = value;
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          document.execCommand("copy");
          area.remove();
        }
        Utils.toast(success);
        return true;
      } catch (error) {
        console.error(error);
        Utils.toast("복사에 실패했어요");
        return false;
      }
    },

    toast(message) {
      const node = document.getElementById("toast");
      if (!node) return;
      node.textContent = message;
      node.classList.add("show");
      clearTimeout(Utils.toastTimer);
      Utils.toastTimer = setTimeout(() => node.classList.remove("show"), 2200);
    },

    readFileAsDataURL(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
    },

    pickImage() {
      return new Promise((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.addEventListener("change", () => resolve(input.files && input.files[0]));
        input.click();
      });
    },

    downloadJson(filename, data) {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 500);
    },

    debounce(fn, delay = 220) {
      let timer;
      return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
      };
    },

    modal(options) {
      const config = {
        title: "확인",
        message: "",
        confirmText: "확인",
        cancelText: "취소",
        input: false,
        inputType: "text",
        inputPlaceholder: "",
        ...options,
      };
      return new Promise((resolve) => {
        const backdrop = document.createElement("div");
        backdrop.className = "modal-backdrop";
        backdrop.innerHTML = `
          <section class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
            <h2 id="modalTitle">${Utils.escapeHtml(config.title)}</h2>
            <p>${Utils.escapeHtml(config.message)}</p>
            ${
              config.input
                ? `<label class="sr-only" for="modalInput">${Utils.escapeHtml(config.inputPlaceholder || config.title)}</label><input id="modalInput" type="${Utils.escapeHtml(config.inputType)}" placeholder="${Utils.escapeHtml(config.inputPlaceholder)}" />`
                : ""
            }
            <div class="button-row" style="margin-top:14px;">
              <button class="btn primary" data-modal-confirm type="button">${Utils.escapeHtml(config.confirmText)}</button>
              <button class="btn ghost" data-modal-cancel type="button">${Utils.escapeHtml(config.cancelText)}</button>
            </div>
          </section>
        `;
        document.body.appendChild(backdrop);
        const input = Utils.qs("#modalInput", backdrop);
        const cleanup = (value) => {
          backdrop.remove();
          resolve(value);
        };
        Utils.qs("[data-modal-confirm]", backdrop).addEventListener("click", () => cleanup(config.input ? input.value : true));
        Utils.qs("[data-modal-cancel]", backdrop).addEventListener("click", () => cleanup(config.input ? null : false));
        backdrop.addEventListener("click", (event) => {
          if (event.target === backdrop) cleanup(config.input ? null : false);
        });
        backdrop.addEventListener("keydown", (event) => {
          if (event.key === "Escape") cleanup(config.input ? null : false);
          if (event.key === "Enter" && config.input) cleanup(input.value);
        });
        setTimeout(() => (input || Utils.qs("[data-modal-confirm]", backdrop)).focus(), 0);
      });
    },

    promptDialog(title, message, inputType = "text", placeholder = "") {
      return Utils.modal({ title, message, input: true, inputType, inputPlaceholder: placeholder, confirmText: "확인" });
    },

    confirmDialog(title, message, confirmText = "확인") {
      return Utils.modal({ title, message, confirmText });
    },

    defaultImage(kind = "main") {
      return kind === "side" ? "assets/default-side.svg" : "assets/default-main.svg";
    },

    severityLabel(level) {
      return {
        error: "오류",
        warning: "경고",
        info: "참고",
        suggestion: "개선 제안",
      }[level] || "참고";
    },
  };

  ns.Utils = Utils;
})();
