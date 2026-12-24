// Where dresses are kept. Pages only use the functions exported here, so an
// online service can replace the browser database without changing them.
//
// `live` is what customers see. `edit` holds changes that are not published.
import { firstDresses } from "./first-dresses";

export const occasions = ["Matric", "Bridal", "Occasion wear"];
export const occasionLink = (occasion) =>
  "/?for=" + occasion.toLowerCase().replaceAll(" ", "-");

const database = new Promise((resolve, reject) => {
  const request = indexedDB.open("alicia-dresses", 2);
  request.onupgradeneeded = ({ oldVersion }) => {
    if (oldVersion) return reorder(request.transaction.objectStore("dresses"));
    const store = request.result.createObjectStore("dresses", {
      keyPath: "id",
    });
    firstDresses.forEach((dress, order) => store.put({ ...dress, order }));
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
// Gives the placeholder dresses their new order in a browser that still has
// the first one. An order the owner chose is left alone.
const firstOrder =
  "emerald-lace-gown royal-blue-gown tulle-sleeve-wedding-gown copper-satin-gown lilac-organza-gown black-lace-gown rose-lace-gown coral-bridesmaid-dresses emerald-satin-gown vintage-satin-dress layered-tulle-wedding-gown";
function reorder(store) {
  store.getAll().onsuccess = ({ target }) => {
    const dresses = target.result.sort((a, b) => a.order - b.order);
    if (dresses.map((d) => d.id).join(" ") !== firstOrder) return;
    firstDresses.forEach(({ id }, order) =>
      store.put({ ...dresses.find((d) => d.id === id), order }),
    );
  };
}
async function change(work) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("dresses", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    work(tx.objectStore("dresses"));
  });
}
export async function loadDresses() {
  const db = await database;
  const dresses = await new Promise((resolve, reject) => {
    const request = db.transaction("dresses").objectStore("dresses").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dresses.sort((a, b) => a.order - b.order);
}
export const saveDresses = (...dresses) =>
  change((store) => dresses.forEach((dress) => store.put(dress)));
export const removeDress = (id) => change((store) => store.delete(id));

// The link comes from the first published name and never changes after that.
export async function publishDress(dress, details, taken) {
  let id = dress.id;
  if (!dress.published) {
    const base =
      details.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "dress";
    id = ["new", ...taken].includes(base) ? "" : base;
    for (let n = 2; !id; n++)
      if (!taken.includes(`${base}-${n}`)) id = `${base}-${n}`;
  }
  await change((store) => {
    if (id !== dress.id) store.delete(dress.id);
    store.put({ ...dress, id, published: true, live: details, edit: null });
  });
}
