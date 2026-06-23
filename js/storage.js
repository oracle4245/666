(function () {
  const ns = (window.Space666 = window.Space666 || {});
  const DB_NAME = "space666-db";
  const DB_VERSION = 2;
  const STORES = [
    "prompts",
    "images",
    "htmlSnippets",
    "htmlMaterials",
    "htmlRules",
    "htmlGenerationHistory",
    "htmlPalettes",
    "inspections",
    "customStyles",
    "styleFavorites",
    "meta",
  ];
  let dbPromise;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        STORES.forEach((store) => {
          if (!db.objectStoreNames.contains(store)) {
            db.createObjectStore(store, { keyPath: "id" });
          }
        });
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  async function withStore(storeName, mode, callback) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const result = callback(store);
      tx.oncomplete = () => resolve(result && result.value !== undefined ? result.value : result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async function requestToPromise(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  const Storage = {
    stores: STORES,

    async ready() {
      await openDB();
      await Storage.runMigrations();
    },

    async getAll(storeName) {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const request = tx.objectStore(storeName).getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });
    },

    async get(storeName, id) {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const request = tx.objectStore(storeName).get(id);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    },

    async put(storeName, record) {
      const value = { ...record };
      if (!value.id) value.id = ns.Utils.uid(storeName);
      await withStore(storeName, "readwrite", (store) => store.put(value));
      return value;
    },

    async delete(storeName, id) {
      await withStore(storeName, "readwrite", (store) => store.delete(id));
    },

    async clear(storeName) {
      await withStore(storeName, "readwrite", (store) => store.clear());
    },

    async bulkPut(storeName, records) {
      const list = Array.isArray(records) ? records : [];
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readwrite");
        const store = tx.objectStore(storeName);
        list.forEach((record) => {
          if (record && record.id) store.put(record);
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },

    async saveImage(id, file, dataUrl) {
      const now = new Date().toISOString();
      return Storage.put("images", {
        id,
        name: file ? file.name : id,
        type: file ? file.type : "image/*",
        dataUrl,
        updatedAt: now,
      });
    },

    async imageUrl(id, fallback = "main") {
      if (!id) return ns.Utils.defaultImage(fallback);
      const image = await Storage.get("images", id);
      return image && image.dataUrl ? image.dataUrl : ns.Utils.defaultImage(fallback);
    },

    async exportAll() {
      const data = {
        version: "1.0.0",
        app: "666's Space",
        exportedAt: new Date().toISOString(),
        localStorage: {
          theme: localStorage.getItem("space666:theme") || "strawberry",
          passcode: localStorage.getItem("space666:passcode") || "0608",
          lastScreen: localStorage.getItem("space666:lastScreen") || "cover",
          currentMenu: localStorage.getItem("space666:currentMenu") || "prompts",
          profileStatusMessage: localStorage.getItem("space666:profileStatusMessage") || "Today's Atelier",
        },
        stores: {},
      };
      for (const store of STORES) {
        data.stores[store] = await Storage.getAll(store);
      }
      return data;
    },

    async importAll(data) {
      if (!data || !data.stores) {
        throw new Error("백업 파일 형식이 올바르지 않습니다.");
      }
      for (const store of STORES) {
        await Storage.clear(store);
        await Storage.bulkPut(store, data.stores[store] || []);
      }
      if (data.localStorage) {
        if (data.localStorage.theme) localStorage.setItem("space666:theme", data.localStorage.theme);
        if (data.localStorage.passcode) localStorage.setItem("space666:passcode", data.localStorage.passcode);
        if (data.localStorage.profileStatusMessage) localStorage.setItem("space666:profileStatusMessage", data.localStorage.profileStatusMessage);
      }
    },

    async clearAll() {
      for (const store of STORES) {
        await Storage.clear(store);
      }
      localStorage.removeItem("space666:lastScreen");
      localStorage.removeItem("space666:currentMenu");
      localStorage.removeItem("space666:profileStatusMessage");
    },

    async runMigrations() {
      const meta = await Storage.get("meta", "migration-state");
      const done = meta && Number(meta.version || 0);
      if (done >= 2) return;

      const inspections = await Storage.getAll("inspections");
      let changed = false;
      const migrated = inspections.map((record) => {
        const next = { ...record };
        if (next.inputs && typeof next.inputs.lorebook === "string" && !Array.isArray(next.inputs.lorebookEntries)) {
          next.inputs = {
            ...next.inputs,
            lorebookEntries: next.inputs.lorebook.trim()
              ? [
                  {
                    id: ns.Utils.uid("lorebook"),
                    title: "기존 로어북",
                    keywords: [],
                    content: next.inputs.lorebook,
                    enabled: true,
                    order: 0,
                    collapsed: false,
                  },
                ]
              : [],
          };
          next.migratedFromSingleLorebook = true;
          changed = true;
        }
        return next;
      });
      if (changed) await Storage.bulkPut("inspections", migrated);
      await Storage.put("meta", {
        id: "migration-state",
        version: 2,
        updatedAt: new Date().toISOString(),
        notes: "Added HTML material stores and migrated single lorebook inspection inputs to lorebookEntries.",
      });
    },

    requestToPromise,
  };

  ns.Storage = Storage;
})();
