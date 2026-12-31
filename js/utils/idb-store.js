/**
 * js/utils/idb-store.js — Safe Zero-Dependency IndexedDB Store for PDFs & Documents
 * Stores large binary blobs in IndexedDB (never LocalStorage) to avoid 5MB quota limits.
 */

(() => {
  "use strict";

  const JobPrep = (window.JobPrep = window.JobPrep || {});
  JobPrep.utils = JobPrep.utils || {};

  const DB_NAME = "jobPrepDocsDB";
  const DB_VERSION = 1;
  const STORE_NAME = "files";

  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB is not supported in this browser."));
        return;
      }
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Failed to open document database."));
    });
    return dbPromise;
  }

  const idb = {
    async put(record) {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error("Could not store document."));
      });
    },

    async get(id) {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error || new Error("Could not read document."));
      });
    },

    async remove(id) {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error("Could not delete document."));
      });
    },

    async getAllMeta() {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const rows = (req.result || []).map((r) => ({
            id: r.id,
            name: r.name,
            mimeType: r.mimeType,
            size: r.size,
            subject: r.subject || "General",
            exam: r.exam || "All Exams",
            tags: r.tags || "",
            description: r.description || "",
            bookmarked: Boolean(r.bookmarked),
            uploadedAt: r.uploadedAt || "",
          }));
          resolve(rows);
        };
        req.onerror = () => reject(req.error || new Error("Could not list documents."));
      });
    },
  };

  JobPrep.utils.idb = idb;
})();
