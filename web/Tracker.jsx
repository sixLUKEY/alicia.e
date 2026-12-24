import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { DressGrid } from "./Catalogue";
import { FabricPhotos } from "./FabricPhotos";
import { Link, nav } from "./ui";
import { collected, sample, stages } from "./stages";

const normalize = (s) => s.toUpperCase().replace(/[-\s]/g, "");
const date = (value) =>
  value
    ? new Date(value + "T12:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "To be confirmed";

// A sewing button marks the stage a dress is at.
function Button() {
  return (
    <svg className="button" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="13" />
      <circle className="rim" cx="14" cy="14" r="9.5" />
      <path d="M11 11l6 6m0-6l-6 6" />
    </svg>
  );
}
export function Tracker({ projects, code: given }) {
  const [code, setCode] = useState(given || "");
  const [error, setError] = useState(
    given ? "We couldn’t find that code. Check it and try again." : "",
  );
  function track(value) {
    const found = projects.find((p) => normalize(p.code) === normalize(value));
    if (!found)
      return setError("We couldn’t find that code. Check it and try again.");
    nav("/track/" + encodeURIComponent(found.code));
    window.scrollTo(0, 0);
  }
  return (
    <main className="home">
      <div className="photo">
        <img src="/gown.jpg" alt="Champagne satin evening gown by Alicia.e" />
      </div>
      <section>
        <h1>Track your dress</h1>
        <p>
          Enter the code Alicia shared with you to see how your dress is coming
          along.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            track(code);
          }}
        >
          <label htmlFor="code">Tracking code</label>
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
          <button className="primary">View progress</button>
        </form>
        {error && <p role="alert">{error}</p>}
        <small>
          Just exploring?{" "}
          <button className="link" onClick={() => track(sample.code)}>
            View sample dress
          </button>
        </small>
      </section>
    </main>
  );
}
export function Progress({ projects, code, dresses }) {
  const project = projects.find((p) => normalize(p.code) === normalize(code));
  if (!project) return <Tracker projects={projects} code={code} />;
  const more = dresses.filter((d) => d.live).slice(0, 3);
  return (
    <main className="progress">
      <div className="photo">
        <img src="/gown.jpg" alt="Champagne satin evening gown by Alicia.e" />
      </div>
      <section>
        <Link className="back" to="/track">
          <ArrowLeft />
          Track another dress
        </Link>
        <h1>{project.dress}</h1>
        <p>
          {project.name} · {project.code}
        </p>
        <ol className="seam">
          {stages
            .slice(0, project.stage === collected ? stages.length : collected)
            .map((s, i) => (
              <li
                key={s}
                aria-current={i === project.stage ? "step" : undefined}
                className={i <= project.stage ? "done" : ""}
              >
                {i === project.stage && <Button />}
                <div className="stage">
                  {s}
                  {i < project.stage && <span className="hidden">, done</span>}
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
              ? project.fittings.map((d, i) => <div key={i}>{date(d)}</div>)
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
            <p>{project.note}</p>
            <span className="signature" aria-hidden="true">
              Alicia
            </span>
          </aside>
        )}
        {more.length > 0 && (
          <div className="more">
            <h2>
              {project.stage === collected
                ? "Know someone who needs a dress?"
                : "More dresses by Alicia"}
            </h2>
            {project.stage === collected && (
              <p>Send them one of these. It opens without a code.</p>
            )}
            <DressGrid dresses={more} fabrics={false} />
            <Link className="link" to="/">
              See all dresses
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
