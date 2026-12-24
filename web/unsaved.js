// Customer forms that were left before saving, so nothing typed is lost.
const database = new Promise((resolve, reject) => {
  const request = indexedDB.open("alicia-unsaved", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("forms");
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function run(mode, work) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("forms", mode);
    const request = work(tx.objectStore("forms"));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}
export const readForm = (key) => run("readonly", (s) => s.get(key));
export const keepForm = (key, form) =>
  run("readwrite", (s) => s.put(form, key));
export const dropForm = (key) => run("readwrite", (s) => s.delete(key));
export const keptForms = () => run("readonly", (s) => s.getAllKeys());
