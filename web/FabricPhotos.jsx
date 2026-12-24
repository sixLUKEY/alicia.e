import React, { useRef, useState } from "react";
import { Images, Plus, X } from "lucide-react";

async function resize(file) {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1440 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    image.close();
  }
}

export function FabricPhotos({ photos, onChange }) {
  const panel = useRef(null);
  const preview = useRef(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(event) {
    const files = Array.from(event.target.files);
    event.target.value = "";
    setBusy(true);
    setError("");
    const added = [];
    for (const file of files) {
      try {
        added.push(await resize(file));
      } catch {
        setError("Some photos couldn’t be opened. Try a JPEG or PNG.");
      }
    }
    onChange([...photos, ...added]);
    setBusy(false);
  }
  const tiles = (
    <div className="tiles">
      {photos.map((photo, i) => (
        <div key={i}>
          <button
            type="button"
            className="swatch"
            aria-label={"Enlarge fabric " + (i + 1)}
            onClick={() => {
              setSelected(photo);
              preview.current.showModal();
            }}
          >
            <img src={photo} alt="" />
          </button>
          {onChange && (
            <button
              disabled={busy}
              type="button"
              className="remove"
              aria-label={"Remove fabric " + (i + 1)}
              onClick={() => onChange(photos.filter((_, n) => n !== i))}
            >
              <X />
            </button>
          )}
        </div>
      ))}
    </div>
  );
  return (
    <>
      {onChange ? (
        <>
          <button
            type="button"
            className="manage"
            onClick={() => panel.current.showModal()}
          >
            <Images />
            Fabric photos ({photos.length})<Plus />
          </button>
          <dialog
            ref={panel}
            aria-label="Fabric photos"
            onCancel={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            <h2>Fabric photos</h2>
            <p>
              Add a photo of each fabric bought for this dress. Customers can
              tap each photo to enlarge it.
            </p>
            {tiles}
            <label>
              {busy ? "Preparing photos…" : "Add photos"}
              <input
                type="file"
                multiple
                accept="image/*"
                disabled={busy}
                onChange={upload}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <small>Save the project to keep your changes.</small>
            <button
              type="button"
              disabled={busy}
              className="primary"
              onClick={() => panel.current.close()}
            >
              Done
            </button>
          </dialog>
        </>
      ) : (
        tiles
      )}
      <dialog
        className="preview"
        aria-label="Fabric preview"
        ref={preview}
        onClose={() => setSelected(null)}
        onClick={() => preview.current.close()}
      >
        <button type="button" aria-label="Close preview">
          <X />
        </button>
        {selected && <img src={selected} alt="Enlarged fabric" />}
      </dialog>
    </>
  );
}
