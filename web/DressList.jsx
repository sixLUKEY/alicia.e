import React, { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Chips, Link, Picture, count, saveFailed } from "./ui";
import {
  gapsIn,
  occasions,
  publishDresses,
  saveDresses,
  swapDresses,
} from "./dresses";

const none = "No occasion";
const nothing = { show: "All", occasion: "", find: "", sort: "site" };
// Kept while the tab is open, so the list is as it was after editing a dress.
const store = "alicia-dress-filters";
function readFilters() {
  try {
    return { ...nothing, ...JSON.parse(sessionStorage.getItem(store)) };
  } catch {
    return nothing;
  }
}
// Where the list was when a dress was opened.
let place = 0;

const plain = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const detailsOf = (dress) => dress.edit || dress.live;
const nameOf = (dress) =>
  detailsOf(dress).name.trim() || "Dress without a name";
const statuses = {
  All: () => true,
  "On the site": (d) => d.live,
  Drafts: (d) => !d.live,
  Changed: (d) => d.live && d.edit,
};
const sorts = {
  site: () => 0,
  edited: (a, b) => (b.updated || 0) - (a.updated || 0),
  name: (a, b) => nameOf(a).localeCompare(nameOf(b)),
};
function finds(dress, words) {
  const { name, occasion, fabrics, about } = detailsOf(dress);
  const text = plain([name, occasion, fabrics, about].join(" "));
  return plain(words)
    .split(/\s+/)
    .every((word) => text.includes(word));
}
const inOccasion = (details, occasion) =>
  !occasion || (details.occasion || none) === occasion;

export function DressList({ dresses, refresh, message, setMessage }) {
  const [filters, setFilters] = useState(readFilters);
  const [mode, setMode] = useState("");
  const [picked, setPicked] = useState([]);
  const [undo, setUndo] = useState(null);
  const busy = useRef(false);
  const last = useRef(null);
  const moved = useRef(null);
  const list = useRef(null);
  const toggle = useRef(null);
  const confirm = useRef(null);
  const { show, occasion, find, sort } = filters;
  const selecting = mode === "select";
  const ordering = mode === "order";

  useLayoutEffect(() => {
    if (place) window.scrollTo(0, place);
    place = 0;
  }, []);
  // Keep the keyboard, and the eye, on the dress that moved.
  useLayoutEffect(() => {
    if (!moved.current) return;
    const { at, focus } = moved.current;
    moved.current = null;
    const tile = list.current.querySelectorAll(".item button")[at];
    if (focus) tile?.focus();
    else tile?.scrollIntoView({ block: "nearest" });
  }, [dresses]);

  const live = dresses.filter((d) => d.live);
  const drafts = dresses.filter((d) => !d.live);
  // Each filter counts what it would show together with the others.
  const found = [...drafts, ...live].filter((d) => finds(d, find));
  const inStatus = found.filter(statuses[show]);
  const choices = [...occasions, none]
    .map((name) => ({
      name,
      total: (ordering ? live : inStatus).filter((d) =>
        inOccasion(ordering ? d.live : detailsOf(d), name),
      ).length,
    }))
    .filter((o) => o.total || o.name !== none || o.name === occasion);
  const rows = ordering
    ? live.filter((d) => inOccasion(d.live, occasion))
    : inStatus
        .filter((d) => inOccasion(detailsOf(d), occasion))
        .sort(sorts[sort]);
  const narrowed = show !== "All" || occasion || find.trim();

  function filter(part) {
    const next = { ...filters, ...part };
    setFilters(next);
    sessionStorage.setItem(store, JSON.stringify(next));
    if (ordering) setPicked([]);
    // A shorter list starts above the window when the page is scrolled down.
    if (list.current?.getBoundingClientRect().top < 0)
      requestAnimationFrame(() => list.current?.scrollIntoView());
  }
  function say(text, before = null) {
    setMessage(text);
    setUndo(before);
  }
  function enter(next) {
    setMode(next);
    setPicked([]);
    last.current = null;
    say("");
  }
  // Runs one change. `work` gives the message, and what puts it back.
  async function run(work) {
    if (busy.current) return false;
    busy.current = true;
    try {
      const [text, before] = await work();
      await refresh();
      say(text, before);
      return true;
    } catch {
      say(saveFailed);
      return false;
    } finally {
      busy.current = false;
    }
  }
  const putBack = (before, after = before) => ({
    gone: after.map((d) => d.id),
    kept: before,
  });

  // Selecting
  const chosen = dresses.filter((d) => picked.includes(d.id));
  const unseen = chosen.filter((d) => !rows.includes(d)).length;
  const waiting = chosen.filter((d) => d.edit);
  const ready = waiting.filter((d) => !gapsIn(d.edit).length);
  const onSite = chosen.filter((d) => d.live);
  const offSite = chosen.filter((d) => !d.live);
  const allPicked = rows.length > 0 && rows.every((d) => picked.includes(d.id));
  function pick(event, id) {
    const ids = rows.map((d) => d.id);
    const from = ids.indexOf(last.current);
    const to = ids.indexOf(id);
    // Shift selects everything between two dresses.
    const range =
      event.shiftKey && from >= 0
        ? ids.slice(Math.min(from, to), Math.max(from, to) + 1)
        : [id];
    const adding = !picked.includes(id);
    last.current = id;
    setPicked([
      ...picked.filter((p) => !range.includes(p)),
      ...(adding ? range : []),
    ]);
    say("");
  }
  // The buttons that acted are gone afterwards, so the keyboard needs a place.
  const finish = () => {
    setPicked([]);
    toggle.current?.focus({ preventScroll: true });
  };
  const publish = () =>
    run(async () => {
      const after = await publishDresses(
        ready,
        dresses.map((d) => d.id),
      );
      finish();
      return [
        ready.length === 1
          ? `${nameOf(ready[0])} is on the site.`
          : `${ready.length} dresses are on the site.`,
        putBack(ready, after),
      ];
    });
  const takeOff = () =>
    run(async () => {
      await saveDresses(
        ...onSite.map((d) => ({ ...d, live: null, edit: detailsOf(d) })),
      );
      finish();
      return [
        onSite.length === 1
          ? `${nameOf(onSite[0])} is off the site. It’s in your drafts.`
          : `${onSite.length} dresses are off the site. They’re in your drafts.`,
        putBack(onSite),
      ];
    });
  const remove = () =>
    run(async () => {
      confirm.current.close();
      await swapDresses({ gone: offSite.map((d) => d.id), kept: [] });
      finish();
      return [`${count(offSite.length, "draft", "drafts")} deleted.`];
    });
  const setOccasion = (name) =>
    run(async () => {
      const before = chosen.filter((d) => detailsOf(d).occasion !== name);
      await saveDresses(
        ...before.map((d) => ({
          ...d,
          edit: { ...detailsOf(d), occasion: name },
          updated: Date.now(),
        })),
      );
      const old = before.filter((d) => d.live).length;
      return [
        `${count(chosen.length, "dress is", "dresses are")} now ${name}.` +
          (old ? " Publish to show that on the site." : ""),
        before.length ? putBack(before) : null,
      ];
    });

  // Ordering. Dresses trade places only with the ones in view, so ordering
  // one occasion leaves the others where they are.
  const held = ordering ? rows.findIndex((d) => d.id === picked[0]) : -1;
  async function move(from, to, keep) {
    if (busy.current || from < 0 || from === to || to < 0 || to >= rows.length)
      return;
    const dress = rows[from];
    const next = rows.filter((d) => d !== dress);
    next.splice(to, 0, dress);
    if (!keep) setPicked([]);
    // At either end the button that moved it is switched off.
    moved.current = {
      at: to,
      focus: !keep || to === 0 || to === rows.length - 1,
    };
    const done = await run(async () => {
      await saveDresses(
        ...next.map((d, i) => ({ ...d, order: rows[i].order })),
      );
      return [`${dress.live.name} is now number ${to + 1}.`, putBack(rows)];
    });
    if (!done) moved.current = null;
  }

  const caption = (dress) => {
    const details = detailsOf(dress);
    if (dress.live)
      return dress.edit ? (
        <span className="pill">Changes not published</span>
      ) : (
        details.occasion
      );
    const gaps = gapsIn(details).map((gap) => gap.short);
    return (
      <>
        <span className="pill">Draft</span>
        <br />
        {gaps.length ? `Needs ${gaps.join(", ")}` : "Ready to publish"}
      </>
    );
  };
  const tile = (dress, i) => {
    const details = ordering ? dress.live : detailsOf(dress);
    const inside = (
      <>
        <span className="frame">
          {details.photos[0] ? (
            <Picture src={details.photos[0]} loading="lazy" />
          ) : (
            <ImagePlus />
          )}
          {ordering && <span className="mark">{i + 1}</span>}
          {selecting && (
            <span className="mark tick">
              {picked.includes(dress.id) && <Check />}
            </span>
          )}
        </span>
        <strong>{ordering ? dress.live.name : nameOf(dress)}</strong>
        <span className="sub">
          {ordering ? dress.live.occasion : caption(dress)}
        </span>
      </>
    );
    if (!mode)
      return (
        <Link
          to={"/owner/dresses/" + dress.id}
          onClickCapture={() => (place = window.scrollY)}
        >
          {inside}
        </Link>
      );
    if (selecting)
      return (
        <button
          aria-pressed={picked.includes(dress.id)}
          onClick={(e) => pick(e, dress.id)}
        >
          {inside}
        </button>
      );
    return (
      <button
        aria-pressed={held === i}
        aria-label={`${dress.live.name}, number ${i + 1}`}

        draggable
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", dress.live.name);
          setPicked([dress.id]);
        }}
        onDragOver={(e) => held >= 0 && e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (held === i) setPicked([]);
          else move(held, i);
        }}
        onDragEnd={() => setPicked([])}
        onClick={() => {
          if (held < 0) {
            setPicked([dress.id]);
            say("");
          } else if (held === i) setPicked([]);
          else move(held, i);
        }}
      >
        {inside}
      </button>
    );
  };

  return (
    <div className="own dresses">
      <div className="top">
        <div>
          <h1>My dresses</h1>
          <p>
            {ordering
              ? "Customers see number 1 first. Changes show on the site straight away."
              : `${live.length} on the site, ${count(drafts.length, "draft", "drafts")}`}
          </p>
        </div>
        {!mode && (
          <Link className="primary" to="/owner/dresses/new">
            <Plus />
            Add a dress
          </Link>
        )}
      </div>
      <div className="bar">
        {!ordering && (
          <Chips
            label="Show"
            value={show}
            onPick={(show) => filter({ show })}
            options={Object.keys(statuses)
              .map((name) => ({
                name,
                count: found.filter(
                  (d) =>
                    statuses[name](d) && inOccasion(detailsOf(d), occasion),
                ).length,
              }))
              .filter(
                (o) =>
                  o.name !== "Changed" ||
                  show === "Changed" ||
                  live.some((d) => d.edit),
              )}
          />
        )}
        <div className="modes">
          {!mode && live.length > 1 && (
            <button onClick={() => enter("order")}>Change order</button>
          )}
          {selecting && (
            <button
              disabled={!rows.length}
              onClick={() => {
                const ids = rows.map((d) => d.id);
                setPicked(
                  allPicked
                    ? picked.filter((id) => !ids.includes(id))
                    : [...new Set([...picked, ...ids])],
                );
                say("");
              }}
            >
              {allPicked ? "Select none" : `Select all ${rows.length}`}
            </button>
          )}
          {(mode || dresses.length > 0) && (
            <button ref={toggle} onClick={() => enter(mode ? "" : "select")}>
              {mode && <Check />}
              {mode ? "Done" : "Select"}
            </button>
          )}
        </div>
      </div>
      <div className="finder">
        {!ordering && (
          <label className="search">
            <span className="hidden">Search your dresses</span>
            <Search />
            <input
              type="search"
              value={find}
              placeholder="Name or fabric"
              onChange={(e) => filter({ find: e.target.value })}
            />
          </label>
        )}
        <label>
          <span className="hidden">Occasion</span>
          <select
            value={occasion}
            className={occasion && "set"}
            onChange={(e) => filter({ occasion: e.target.value })}
          >
            <option value="">Any occasion</option>
            {choices.map(({ name, total }) => (
              <option key={name} value={name}>
                {name} ({total})
              </option>
            ))}
          </select>
        </label>
        {!ordering && (
          <label>
            <span className="hidden">Sort</span>
            <select
              value={sort}
              onChange={(e) => filter({ sort: e.target.value })}
            >
              <option value="site">Site order</option>
              <option value="edited">Last edited</option>
              <option value="name">Name, A to Z</option>
            </select>
          </label>
        )}
      </div>
      {!ordering && narrowed && rows.length > 0 && (
        <p className="found">
          <span role="status">
            Showing {rows.length} of {dresses.length}
          </span>
          <button className="link" onClick={() => filter({ ...nothing, sort })}>
            Clear filters
          </button>
        </p>
      )}
      {rows.length === 0 && (
        <div className="notice" role="status">
          {!dresses.length ? (
            "No dresses here yet. Add one with a few photos."
          ) : show === "Drafts" && !drafts.length ? (
            "No drafts. A dress you start and leave is kept here."
          ) : (
            <>
              No dresses match.{" "}
              <button
                className="link"
                onClick={() => filter({ ...nothing, sort })}
              >
                Clear filters
              </button>
            </>
          )}
        </div>
      )}
      <ul className="tray" ref={list}>
        {rows.map((dress, i) => (
          <li key={dress.id} className="item">
            {tile(dress, i)}
          </li>
        ))}
      </ul>

      <div className={message || mode ? "dock open" : "dock"}>
        <div className="said">
          <p role="status">{message}</p>
          {message && undo && (
            <button
              onClick={() =>
                run(async () => {
                  await swapDresses(undo);
                  setPicked([]);
                  toggle.current?.focus({ preventScroll: true });
                  return ["Undone."];
                })
              }
            >
              Undo
            </button>
          )}
        </div>
        {selecting && (
          <div className="acts">
            <span>
              {chosen.length
                ? `${chosen.length} selected` +
                  (unseen ? `, ${unseen} not shown` : "")
                : "Tap the dresses to change."}
              {waiting.length > ready.length && (
                <small>
                  {count(
                    waiting.length - ready.length,
                    "isn’t ready to publish",
                    "aren’t ready to publish",
                  )}
                </small>
              )}
            </span>
            {ready.length > 0 && (
              <button className="strong" onClick={publish}>
                Publish {ready.length}
              </button>
            )}
            {onSite.length > 0 && (
              <button onClick={takeOff}>
                Take {onSite.length} off the site
              </button>
            )}
            {chosen.length > 0 && (
              <select
                aria-label="Change occasion"
                value=""

                onChange={(e) => setOccasion(e.target.value)}
              >
                <option value="" disabled>
                  Change occasion
                </option>
                {occasions.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            )}
            {offSite.length > 0 && (
              <button onClick={() => confirm.current.showModal()}>
                <Trash2 />
                Delete {count(offSite.length, "draft", "drafts")}
              </button>
            )}
          </div>
        )}
        {ordering && (
          <div className="acts">
            <span>
              {held < 0
                ? "Tap a dress to move it."
                : `${rows[held].live.name} is number ${held + 1}. Tap the place it should take.`}
            </span>
            {held >= 0 && (
              <>
                <button
                  className="strong"
                  disabled={held === 0}
                  onClick={() => move(held, 0)}
                >
                  Make first
                </button>
                <button
                  aria-label="Move one earlier"
                  disabled={held === 0}
                  onClick={() => move(held, held - 1, true)}
                >
                  <ArrowLeft />
                </button>
                <button
                  aria-label="Move one later"
                  disabled={held === rows.length - 1}
                  onClick={() => move(held, held + 1, true)}
                >
                  <ArrowRight />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <dialog ref={confirm} aria-labelledby="delete-title">
        <h2 id="delete-title">
          Delete {count(offSite.length, "draft", "drafts")}?
        </h2>
        <p>{offSite.map(nameOf).join(", ")}</p>
        <p>
          {onSite.length > 0 && "Dresses on the site stay. "}
          This can’t be undone.
        </p>
        <button
          type="button"
          className="primary"
          autoFocus
          onClick={() => confirm.current.close()}
        >
          Keep {offSite.length === 1 ? "it" : "them"}
        </button>
        <button
          type="button"
          className="danger"

          onClick={remove}
        >
          Delete
        </button>
      </dialog>
    </div>
  );
}
