// Keep photos and their project together so a save succeeds or fails as a unit.
const database = new Promise((resolve, reject) => {
  const request = indexedDB.open("alicia", 1);
  request.onupgradeneeded = () =>
    request.result.createObjectStore("projects", { keyPath: "code" });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

export async function loadProjects(sample) {
  const db = await database;
  const saved = await new Promise((resolve, reject) => {
    const request = db.transaction("projects").objectStore("projects").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  // Older demo projects may only have a single fitting date.
  const legacy = JSON.parse(
    localStorage.getItem("alicia-projects-v1") || "null",
  ) || [sample];
  const byCode = new Map(
    [...legacy, ...saved].map(({ fitting, ...p }) => [
      p.code,
      {
        ...p,
        fittings: p.fittings ?? (fitting ? [fitting] : []),
        fabrics: p.fabrics ?? [],
      },
    ]),
  );
  return [...byCode.values()].sort(
    (a, b) => (b.modified || 0) - (a.modified || 0),
  );
}
export async function saveProject(project) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("projects", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.objectStore("projects").put(project);
  });
}
