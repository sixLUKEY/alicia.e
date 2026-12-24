import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Copy, Plus, X } from "lucide-react";
import { FabricPhotos } from "./FabricPhotos";
import { Link, nav, useAutosave } from "./ui";
import { saveProject } from "./projects";
import { collected, stages } from "./stages";
import { dropForm, keepForm, keptForms, readForm } from "./unsaved";

export function CustomerList({ projects, message }) {
  const [kept, setKept] = useState([]);
  useEffect(() => {
    keptForms().then(setKept, () => {});
  }, []);
  return (
    <div className="own">
      <h1>
        My <em>customers</em>
      </h1>
      <p>Demo · Saved in this browser only</p>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      <Link className="primary" to="/owner/customers/new">
        <Plus />
        {kept.includes("new") ? "Continue new customer" : "New customer"}
      </Link>
      {projects.map((p) => (
        <article key={p.code}>
          <Link className="row" to={"/owner/customers/" + p.code}>
            <span>
              <strong>
                {p.name} · {p.dress}
              </strong>
              {stages[p.stage]}
              {kept.includes(p.code) && (
                <span className="pill">Changes not saved</span>
              )}
            </span>
            <ChevronRight />
          </Link>
          <Code value={p.code} />
        </article>
      ))}
    </div>
  );
}
export function CustomerEditor(props) {
  const { id, projects } = props;
  const [start, setStart] = useState(null);
  useEffect(() => {
    const saved = projects.find((p) => p.code === id);
    if (id !== "new" && !saved)
      return nav("/owner/customers", { replace: true });
    let code;
    do {
      code = "AE-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    } while (projects.some((p) => p.code === code));
    const original = saved || {
      code,
      name: "",
      dress: "",
      stage: 0,
      collection: "",
      note: "",
      fabrics: [],
      fittings: [],
    };
    readForm(id).then(
      (kept) => setStart({ project: kept || original, kept: !!kept }),
      () => setStart({ project: original, kept: false }),
    );
  }, []);
  return start && <Form {...props} {...start} />;
}
function Form({ id, projects, refresh, setMessage, project: first, kept }) {
  const [project, setProject] = useState({
    ...first,
    fittings: first.fittings.length ? first.fittings : [""],
  });
  const latest = useRef(project);
  const [status, setStatus] = useState(
    kept ? "We kept your changes from last time." : "",
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const autosave = useAutosave((form) =>
    keepForm(id, form).then(
      () => setStatus("Kept, but not saved for the customer yet."),
      () => setStatus(""),
    ),
  );
  function change(part) {
    latest.current = { ...latest.current, ...part };
    setProject(latest.current);
    setError("");
    autosave.later(latest.current);
  }
  const field = (name) => ({
    value: project[name] ?? "",
    onChange: (e) => change({ [name]: e.target.value }),
  });
  const setFitting = (i, value) =>
    change({
      fittings: project.fittings.map((d, j) => (i === j ? value : d)),
    });
  async function leave(message) {
    autosave.cancel();
    await dropForm(id).catch(() => {});
    nav("/owner/customers");
    window.scrollTo(0, 0);
    setMessage(message);
  }
  async function save(event) {
    event.preventDefault();
    const name = project.name.trim();
    const dress = project.dress.trim();
    if (!name || !dress) return setError("Enter a customer and dress name.");
    const fittings = project.fittings.filter(Boolean).sort();
    if (project.collection && fittings.some((d) => d > project.collection))
      return setError("Collection must be on or after the last fitting.");
    setSaving(true);
    try {
      await saveProject({
        ...project,
        name,
        dress,
        fittings,
        modified: Date.now(),
      });
    } catch {
      setSaving(false);
      return setError("Unable to save. Check browser storage.");
    }
    await refresh();
    leave(`${name}’s dress is saved.`);
  }
  const saved = projects.find((p) => p.code === id);
  return (
    <div className="own">
      <Link className="back" to="/owner/customers">
        <ArrowLeft />
        My customers
      </Link>
      <h1>{saved ? "Edit customer" : "New customer"}</h1>
      <Code value={project.code} />
      {status && (
        <p role="status" className="saved">
          <Check />
          {status}
        </p>
      )}
      <form onSubmit={save}>
        <label>
          Customer name
          <input required {...field("name")} />
        </label>
        <label>
          Dress name
          <input required {...field("dress")} />
        </label>
        <label>
          Current stage
          <select
            value={project.stage}
            onChange={(e) => change({ stage: Number(e.target.value) })}
          >
            {stages.map((s, i) => (
              <option value={i} key={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <FabricPhotos
          photos={project.fabrics}
          onChange={(fabrics) => change({ fabrics })}
        />
        <div>
          {project.fittings.map((value, i) => (
            <div className="appointment" key={i}>
              <label>
                Fitting
                {project.fittings.length > 1 ? " " + (i + 1) : ""}
                <input
                  type="date"
                  value={value}
                  onChange={(e) => setFitting(i, e.target.value)}
                />
              </label>
              <button
                type="button"
                aria-label={"Remove fitting " + (i + 1)}
                onClick={() =>
                  change({
                    fittings: project.fittings.filter((_, j) => j !== i),
                  })
                }
              >
                <X />
              </button>
            </div>
          ))}
          <button
            className="copy"
            type="button"
            onClick={() => change({ fittings: [...project.fittings, ""] })}
          >
            <Plus />
            Add fitting
          </button>
        </div>
        <label>
          Collection
          <input type="date" {...field("collection")} />
        </label>
        <label>
          Note for customer
          <textarea {...field("note")} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={saving}>
          Save customer <Check />
        </button>
        <div className="rest">
          {status && (
            <button type="button" onClick={() => leave("Changes undone.")}>
              Undo changes
            </button>
          )}
          {saved?.stage === collected && (
            <Link
              to={"/owner/dresses/new?name=" + encodeURIComponent(saved.dress)}
            >
              <Plus />
              Add this dress to the site
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}
function Code({ value }) {
  const [status, setStatus] = useState("");
  return (
    <button
      className="copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setStatus("Copied");
        } catch {
          setStatus("Copy manually");
        }
      }}
    >
      <Copy />
      {value} {status}
    </button>
  );
}
