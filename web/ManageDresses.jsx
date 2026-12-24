import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ImagePlus, Star, Trash2 } from "lucide-react";
import {
  Chips,
  Link,
  Picture,
  count,
  nav,
  saveFailed,
  useAutosave,
} from "./ui";
import {
  gapsIn,
  occasions,
  publishDresses,
  saveDresses,
  swapDresses,
} from "./dresses";
import { resize } from "./photos";

const blank = {
  name: "",
  occasion: "",
  fabrics: "",
  about: "",
  photos: [],
  consent: false,
};
const isEmpty = (d) =>
  !d.photos.length && ![d.name, d.occasion, d.fabrics, d.about].some(Boolean);

export function DressEditor({ id, name, dresses, refresh, setMessage }) {
  const dress = useRef(
    dresses.find((d) => d.id === id) || {
      id: "draft-" + crypto.randomUUID(),
      order: Math.min(0, ...dresses.map((d) => d.order)) - 1,
      published: false,
      live: null,
      edit: null,
    },
  );
  const [details, setDetails] = useState(
    () =>
      dress.current.edit ||
      dress.current.live || { ...blank, name: name || "" },
  );
  const latest = useRef(details);
  const [stored, setStored] = useState(!!dress.current.edit);
  const [status, setStatus] = useState(
    dress.current.edit ? "Kept from last time" : "",
  );
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState([]);
  const [photoNote, setPhotoNote] = useState("");
  const [problem, setProblem] = useState("");
  const confirm = useRef(null);
  const reasons = useRef(null);
  const live = !!dress.current.live;
  const unknown = id !== "new" && !dresses.some((d) => d.id === id);
  useEffect(() => {
    if (unknown) nav("/owner/dresses", { replace: true });
  }, []);
  useEffect(() => {
    if (missing.length) reasons.current.focus();
  }, [missing]);

  const autosave = useAutosave(async (edit) => {
    dress.current = { ...dress.current, edit, updated: Date.now() };
    try {
      if (!dress.current.live && isEmpty(edit)) {
        await swapDresses({ gone: [dress.current.id], kept: [] });
        setStored(false);
        setStatus("");
      } else {
        await saveDresses(dress.current);
        setStored(true);
        setStatus(
          dress.current.live
            ? "Kept. Customers still see the old version."
            : "Draft saved",
        );
        // A reload should open this draft, not another empty form.
        if (location.pathname === "/owner/dresses/new")
          history.replaceState(null, "", "/owner/dresses/" + dress.current.id);
      }
      setProblem("");
      await refresh();
    } catch {
      setStatus("");
      setProblem(saveFailed);
    }
  });
  function change(part) {
    latest.current = { ...latest.current, ...part };
    setDetails(latest.current);
    setMissing([]);
    setStatus("");
    autosave.later(latest.current);
  }
  async function addPhotos(event) {
    const files = Array.from(event.target.files);
    event.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setPhotoNote("");
    const added = [];
    for (const file of files) {
      try {
        added.push(await resize(file));
      } catch {
        // Counted below, so the photos that work are still added.
      }
    }
    if (added.length)
      change({
        photos: [...latest.current.photos, ...added],
        consent: false,
      });
    const bad = files.length - added.length;
    if (bad)
      setPhotoNote(
        `${count(bad, "file", "files")} couldn’t be opened. Try a JPEG or PNG.`,
      );
    setBusy(false);
  }
  async function finish(work, message) {
    autosave.cancel();
    setBusy(true);
    try {
      await work();
    } catch {
      setBusy(false);
      return setProblem(saveFailed);
    }
    await refresh();
    nav("/owner/dresses");
    window.scrollTo(0, 0);
    setMessage(message);
  }
  function publish(event) {
    event.preventDefault();
    const gaps = gapsIn(details);
    if (gaps.length)
      return setMissing(gaps.map((gap) => [gap.field, gap.text]));
    finish(
      () =>
        publishDresses(
          [{ ...dress.current, edit: details }],
          dresses.map((d) => d.id),
        ),
      `${details.name.trim()} is on the site.`,
    );
  }
  const invalid = (field) =>
    missing.some(([key]) => key === field) || undefined;
  if (unknown) return null;
  return (
    <div className="own">
      <Link className="back" to="/owner/dresses">
        <ArrowLeft />
        My dresses
      </Link>
      <h1>{live ? "Edit dress" : "New dress"}</h1>
      <p role="status" className="saved">
        {status && <Check />}
        {status ||
          (live ? "On the site" : "Nothing is public until you publish.")}
      </p>
      {missing.length > 0 && (
        <div role="alert" tabIndex="-1" className="missing" ref={reasons}>
          <strong>Almost there</strong>
          <ul>
            {missing.map(([field, text]) => (
              <li key={field}>
                <a
                  href={"#" + field}
                  onClick={(e) => {
                    e.preventDefault();
                    const target = document.getElementById(field);
                    (target.querySelector("button") || target).focus();
                  }}
                >
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <form onSubmit={publish} noValidate>
        <fieldset>
          <legend>Photos</legend>
          <div className="shots">
            {details.photos.map((photo, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={selected === i}
                aria-label={`Photo ${i + 1}${i ? "" : ", cover"}`}
                onClick={() => setSelected(selected === i ? null : i)}
              >
                <Picture src={photo} />
                {i === 0 && <span className="cover">Cover</span>}
              </button>
            ))}
            <label className="addshot">
              <ImagePlus />
              {busy ? "Preparing…" : "Add photos"}
              <input
                id="photos"
                type="file"
                multiple
                accept="image/*"
                disabled={busy}
                aria-invalid={invalid("photos")}
                onChange={addPhotos}
              />
            </label>
          </div>
          {details.photos[selected] ? (
            <div className="shotbar">
              <span>Photo {selected + 1}</span>
              {selected > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const photos = [...details.photos];
                    photos.unshift(...photos.splice(selected, 1));
                    change({ photos });
                    setSelected(0);
                  }}
                >
                  <Star />
                  Make cover
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  change({
                    photos: details.photos.filter((_, i) => i !== selected),
                  });
                  setSelected(null);
                }}
              >
                <Trash2 />
                Remove
              </button>
            </div>
          ) : (
            details.photos.length > 0 && (
              <small>Tap a photo to make it the cover or remove it.</small>
            )
          )}
          {photoNote && <p role="alert">{photoNote}</p>}
        </fieldset>
        <label>
          Name
          <input
            id="name"
            value={details.name}
            placeholder="e.g. Emerald lace gown"
            aria-invalid={invalid("name")}
            onChange={(e) => change({ name: e.target.value })}
          />
          <small>Leave the customer’s name out.</small>
        </label>
        <fieldset id="occasion">
          <legend>Occasion</legend>
          <Chips
            label="Occasion"
            value={details.occasion}
            options={occasions.map((name) => ({ name }))}
            onPick={(occasion) => change({ occasion })}
          />
        </fieldset>
        <label>
          Fabrics <span className="optional">optional</span>
          <input
            value={details.fabrics}
            placeholder="e.g. Lace, satin lining"
            onChange={(e) => change({ fabrics: e.target.value })}
          />
        </label>
        <label>
          About this dress <span className="optional">optional</span>
          <textarea
            rows="3"
            value={details.about}
            onChange={(e) => change({ about: e.target.value })}
          />
        </label>
        <label className="consent">
          <input
            id="consent"
            type="checkbox"
            checked={details.consent}
            aria-invalid={invalid("consent")}
            onChange={(e) => change({ consent: e.target.checked })}
          />
          <span>
            Everyone in these photos agreed to be shown here. For anyone under
            18, a parent agreed too.
          </span>
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button className="primary" disabled={busy}>
          {live ? "Publish changes" : "Publish"}
          <Check />
        </button>
        <div className="rest">
          {live && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                finish(
                  () =>
                    saveDresses({
                      ...dress.current,
                      live: null,
                      edit: details,
                    }),
                  `${dress.current.live.name} is off the site. It’s in your drafts.`,
                )
              }
            >
              Take off the site
            </button>
          )}
          {live && stored && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                finish(
                  () => saveDresses({ ...dress.current, edit: null }),
                  "Changes undone.",
                )
              }
            >
              Undo changes
            </button>
          )}
          {!live && stored && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => confirm.current.showModal()}
            >
              <Trash2 />
              Delete draft
            </button>
          )}
        </div>
      </form>
      <dialog ref={confirm} aria-labelledby="delete-title">
        <h2 id="delete-title">Delete {details.name || "this dress"}?</h2>
        <p>
          {details.photos.length > 0 &&
            `${count(details.photos.length, "photo goes", "photos go")} with it. `}
          This can’t be undone.
        </p>
        <button
          type="button"
          className="primary"
          autoFocus
          onClick={() => confirm.current.close()}
        >
          Keep it
        </button>
        <button
          type="button"
          className="danger"
          onClick={() =>
            finish(
              () => swapDresses({ gone: [dress.current.id], kept: [] }),
              "Draft deleted.",
            )
          }
        >
          Delete
        </button>
      </dialog>
    </div>
  );
}
