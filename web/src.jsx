import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/pacifico/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import {
  ArrowRight,
  ArrowLeft,
  LockKeyhole,
  Check,
  Plus,
  Copy,
  ChevronRight,
  LogOut,
  X,
  KeyRound,
} from "lucide-react";
import "./style.css";
import { FabricPhotos } from "./FabricPhotos";
import { loadProjects, saveProject } from "./projects";

const stages = [
  "Design & measurements",
  "Fabric selection",
  "Cutting & sewing",
  "Fitting & alterations",
  "Ready for collection",
  "Collected",
];
const collected = stages.indexOf("Collected");
const ready = stages.indexOf("Ready for collection");
const sample = {
  code: "AE-2846",
  name: "Leila",
  dress: "Champagne matric gown",
  stage: 2,
  fittings: ["2027-02-10", "2027-02-18"],
  collection: "2027-02-24",
  note: "Your satin skirt is taking shape. Please bring your heels to the fitting so we can check the hem together.",
};
const storageKey = "alicia-projects-v1";
const normalize = (s) => s.toUpperCase().replace(/[-\s]/g, "");
const date = (value) =>
  value
    ? new Date(value + "T12:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "To be confirmed";
function Hanger() {
  return (
    <svg
      className="hanger"
      viewBox="0 0 170 66"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M77 15a8 8 0 1 1 12 7q-4 2-4 7L46 50q-6 5 2 5h74q8 0 2-5L85 29" />
      <path d="M85 30c-24-21-22 7 0 0 22 7 24-21 0 0q-3 11-11 14m11-14q3 11 11 14M4 32h32m98 0h32" />
      <path
        d="M49 25q0 7 5 7-5 0-5 7 0-7-5-7 5 0 5-7zm72 0q0 7 5 7-5 0-5 7 0-7-5-7 5 0 5-7z"
        fill="currentColor"
      />
    </svg>
  );
}
function App() {
  const [projects, setProjects] = useState(null);
  const [saving, setSaving] = useState(false);
  React.useEffect(() => {
    loadProjects(sample)
      .then(setProjects)
      .catch(() =>
        setError("Cannot open projects. Allow browser storage and reload."),
      );
  }, []);
  const [page, setPage] = useState("home"),
    [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [project, setProject] = useState(null);
  if (!projects)
    return <section role="status">{error || "Loading projects…"}</section>;
  const owner = ["list", "edit"].includes(page);
  function go(next) {
    setPage(next);
    setError("");
    window.scrollTo(0, 0);
  }
  function home() {
    setCode("");
    go("home");
  }
  function track(value) {
    const found = projects.find((p) => normalize(p.code) === normalize(value));
    if (!found)
      return setError("We couldn’t find that code. Check it and try again.");
    setProject(found);
    go("progress");
  }
  async function save(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (!data.name.trim() || !data.dress.trim())
      return setError("Enter a customer and dress name.");
    const fittings = project.fittings.filter(Boolean).sort();
    if (data.collection && fittings.some((d) => d > data.collection))
      return setError("Collection must be on or after the last fitting.");
    const updated = {
      ...project,
      ...data,
      fittings,
      modified: Date.now(),
      stage: Number(data.stage),
    };
    const next = [updated, ...projects.filter((p) => p.code !== updated.code)];
    try {
      setSaving(true);
      await saveProject(updated);
    } catch {
      return setError("Unable to save. Check browser storage.");
    } finally {
      setSaving(false);
    }
    setProjects(next);
    go("list");
  }
  function edit(p) {
    if (!p) {
      let code;
      do {
        code = "AE-" + crypto.randomUUID().slice(0, 8).toUpperCase();
      } while (projects.some((p) => p.code === code));
      p = { code, stage: 0, fittings: [], fabrics: [] };
    }
    setProject({ ...p, fittings: p.fittings.length ? p.fittings : [""] });
    go("edit");
  }
  return (
    <>
      <header>
        <button className="logo" onClick={home}>
          Alicia.e
        </button>
        {owner ? (
          <button onClick={home}>
            <LogOut />
            Sign out
          </button>
        ) : page === "login" ? (
          <button onClick={home}>
            <ArrowLeft />
            Dress tracker
          </button>
        ) : (
          <button onClick={() => go("login")}>
            <LockKeyhole />
            Owner sign in
          </button>
        )}
      </header>
      <main className={page}>
        <div className="photo">
          <img src="/gown.jpg" alt="Champagne satin evening gown by Alicia.e" />
        </div>
        <section>
          {page === "home" && (
            <>
              <Hanger />
              <h1>
                Track your <em>dress</em>
              </h1>
              <p>
                Enter the code Alicia shared with you to see how your dress is
                coming along.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  track(code);
                }}
              >
                <label htmlFor="code">Tracking code</label>
                <div className="input">
                  <KeyRound />
                  <input
                    id="code"
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value);
                      setError("");
                    }}
                    placeholder="e.g. AE-2846"
                    required
                    autoCapitalize="characters"
                  />
                </div>
                <button className="primary">
                  View progress <ArrowRight />
                </button>
              </form>
              <small>
                Just exploring?{" "}
                <button className="link" onClick={() => track(sample.code)}>
                  View sample dress
                </button>
              </small>
            </>
          )}
          {page === "login" && (
            <>
              <Hanger />
              <h1>
                Owner <em>sign in</em>
              </h1>
              <p>
                Demo only. Projects are saved in this browser and can be viewed
                by anyone using it. Use sample details.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.target);
                  if (
                    f.get("email") === "owner@example.com" &&
                    f.get("password") === "satin"
                  )
                    go("list");
                  else setError("Use the demo email and password shown below.");
                }}
              >
                <label>
                  Email
                  <input type="email" name="email" required />
                </label>
                <label>
                  Password
                  <input type="password" name="password" required />
                </label>
                <button className="primary">
                  Sign in <ArrowRight />
                </button>
              </form>
              <small>Demo login · owner@example.com / satin</small>
            </>
          )}
          {page === "list" && (
            <>
              <h1>
                My <em>projects</em>
              </h1>
              <p>Demo · Saved in this browser only</p>
              <button className="primary" onClick={() => edit()}>
                <Plus />
                New customer
              </button>
              {projects.map((p) => (
                <article key={p.code}>
                  <button className="row" onClick={() => edit(p)}>
                    <span>
                      <strong>
                        {p.name} · {p.dress}
                      </strong>
                      {stages[p.stage]}
                    </span>
                    <ChevronRight />
                  </button>
                  <Code value={p.code} />
                </article>
              ))}
            </>
          )}
          {page === "edit" && (
            <>
              <button onClick={() => go("list")}>
                <ArrowLeft />
                Projects
              </button>
              <h1>{project.name ? "Edit project" : "New customer"}</h1>
              <Code value={project.code} />
              <form onSubmit={save}>
                <label>
                  Customer name
                  <input name="name" required defaultValue={project.name} />
                </label>
                <label>
                  Dress name
                  <input name="dress" required defaultValue={project.dress} />
                </label>
                <label>
                  Current stage
                  <select name="stage" defaultValue={project.stage}>
                    {stages.map((s, i) => (
                      <option value={i} key={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <FabricPhotos
                  photos={project.fabrics}
                  onChange={(fabrics) => setProject({ ...project, fabrics })}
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
                          onChange={(e) =>
                            setProject({
                              ...project,
                              fittings: project.fittings.map((d, j) =>
                                i === j ? e.target.value : d,
                              ),
                            })
                          }
                        />
                      </label>
                      <button
                        type="button"
                        aria-label={"Remove fitting " + (i + 1)}
                        onClick={() =>
                          setProject({
                            ...project,
                            fittings: project.fittings.filter(
                              (_, j) => j !== i,
                            ),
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
                    onClick={() =>
                      setProject({
                        ...project,
                        fittings: [...project.fittings, ""],
                      })
                    }
                  >
                    <Plus />
                    Add fitting
                  </button>
                </div>
                <label>
                  Collection
                  <input
                    type="date"
                    name="collection"
                    defaultValue={project.collection}
                  />
                </label>
                <label>
                  Note for customer
                  <textarea name="note" defaultValue={project.note} />
                </label>
                <button className="primary" disabled={saving}>
                  Save project <Check />
                </button>
              </form>
            </>
          )}
          {page === "progress" && (
            <>
              <button onClick={home}>
                <ArrowLeft />
                Track another dress
              </button>
              <h1>{project.dress}</h1>
              <p>
                {project.name} · {project.code}
              </p>
              <ol>
                {stages
                  .slice(
                    0,
                    project.stage === collected ? stages.length : collected,
                  )
                  .map((s, i) => (
                    <li
                      key={s}
                      aria-current={i === project.stage ? "step" : undefined}
                      className={i <= project.stage ? "done" : ""}
                    >
                      <b>
                        {i < project.stage || project.stage >= ready ? (
                          <Check />
                        ) : (
                          i + 1
                        )}
                      </b>
                      <div className="stage">
                        {s}
                        {i === 1 && project.fabrics.length > 0 && (
                          <FabricPhotos photos={project.fabrics} />
                        )}
                      </div>
                    </li>
                  ))}
              </ol>
              <div className="dates">
                <div>
                  <strong>
                    {project.fittings.length > 1 ? "Fittings" : "Fitting"}
                  </strong>
                  {project.fittings.length
                    ? project.fittings.map((d, i) => (
                        <div key={i}>{date(d)}</div>
                      ))
                    : date()}
                </div>
                {(project.stage !== collected || project.collection) && (
                  <div>
                    <strong>Scheduled collection</strong>
                    {date(project.collection)}
                  </div>
                )}
              </div>
              {project.note && (
                <aside>
                  <strong>A note from Alicia</strong>
                  {project.note}
                </aside>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </section>
      </main>
    </>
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
createRoot(document.querySelector("#root")).render(<App />);
