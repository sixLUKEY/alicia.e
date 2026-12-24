import React, { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Chips, Link, Picture, nav } from "./ui";
import { occasionLink, occasions } from "./dresses";
import { place, whatsapp } from "./settings";

export function DressGrid({ dresses, fabrics = true }) {
  return (
    <ul className={dresses.length < 4 ? "grid few" : "grid"}>
      {dresses.map(({ id, live }) => (
        <li key={id}>
          <Link to={"/dresses/" + id}>
            <span className="frame">
              <Picture src={live.photos[0]} loading="lazy" />
              {live.photos[1] && (
                <Picture src={live.photos[1]} loading="lazy" className="next" />
              )}
            </span>
            <strong>{live.name}</strong>
            {fabrics && <span className="sub">{live.fabrics}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
// The first dress of each occasion opens the home page.
function Opening({ dresses }) {
  const panels = occasions
    .map((name) => ({
      name,
      dress: dresses.find((d) => d.live.occasion === name),
    }))
    .filter((p) => p.dress)
    .slice(0, 2);
  return (
    <div className="opening">
      {panels.map(({ name, dress }) => (
        <Link key={name} to={occasionLink(name)}>
          <Picture src={dress.live.photos[0]} />
          <span>{name}</span>
        </Link>
      ))}
    </div>
  );
}
export function Catalogue({ dresses, query }) {
  const live = dresses.filter((d) => d.live);
  const chosen =
    occasions.find((o) => occasionLink(o) === "/?for=" + query.get("for")) ||
    "All";
  const shown = live.filter(
    (d) => chosen === "All" || d.live.occasion === chosen,
  );
  const options = [
    { name: "All", count: live.length },
    ...occasions
      .map((name) => ({
        name,
        count: live.filter((d) => d.live.occasion === name).length,
      }))
      .filter((o) => o.count || o.name === chosen),
  ];
  const home = !query.has("for");
  function pick(name) {
    nav(name === "All" ? "/" : occasionLink(name), { replace: true });
    // Stay at the dresses when the opening photos come back.
    requestAnimationFrame(() =>
      name === "All"
        ? document.getElementById("dresses").scrollIntoView()
        : window.scrollTo(0, 0),
    );
  }
  return (
    <>
      {query.has("gone") && (
        <p role="status" className="notice gone">
          That dress is no longer shown. Here are the others.
        </p>
      )}
      {home && live.length > 0 && <Opening dresses={live} />}
      <div className="wide" id="dresses">
        <div className="intro">
          <h1>{home ? "every dress is made for one person" : chosen}</h1>
          <p>Choose one to ask for something like it.</p>
        </div>
        {live.length === 0 ? (
          <p className="notice">
            New dresses are on their way. Already a customer?{" "}
            <Link className="link" to="/track">
              Track your dress
            </Link>
          </p>
        ) : (
          <>
            <Chips
              label="Occasion"
              options={options}
              value={chosen}
              onPick={pick}
            />
            <p className="hidden" role="status">
              {shown.length} {shown.length === 1 ? "dress" : "dresses"} shown
            </p>
            {shown.length ? (
              <DressGrid dresses={shown} />
            ) : (
              <p className="notice">
                Nothing here yet. Choose All to see more.
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}
export function Dress({ id, dresses }) {
  const dress = dresses.find((d) => d.id === id)?.live;
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!dress) nav("/?gone", { replace: true });
  }, [dress]);
  if (!dress) return null;
  const link = location.origin + "/dresses/" + id;
  const message = `Hi Alicia, I would like something like your ${dress.name}. ${link}`;
  const more = dresses
    .filter((d) => d.id !== id && d.live?.occasion === dress.occasion)
    .slice(0, 4);
  async function share() {
    try {
      if (navigator.share)
        await navigator.share({ title: dress.name, url: link });
      else {
        await navigator.clipboard.writeText(link);
        setNote("Link copied");
      }
    } catch (error) {
      if (error.name !== "AbortError") setNote("Copy this link: " + link);
    }
  }
  return (
    <>
      <div className="dress">
        <div className="photos" tabIndex="0" role="group" aria-label="Photos">
          {dress.photos.map((photo, i) => (
            <Picture
              key={photo}
              src={photo}
              alt={`${dress.name}, photo ${i + 1} of ${dress.photos.length}`}
            />
          ))}
        </div>
        <div className="facts">
          <Link className="back" to={occasionLink(dress.occasion)}>
            <ArrowLeft />
            {dress.occasion}
          </Link>
          <h1>{dress.name}</h1>
          {dress.about && <p className="about">{dress.about}</p>}
          <dl className="label">
            {dress.fabrics && (
              <div>
                <dt>Fabrics</dt>
                <dd>{dress.fabrics}</dd>
              </div>
            )}
            <div>
              <dt>Made to order</dt>
              <dd>{place}</dd>
            </div>
          </dl>
          <a
            className="primary"
            target="_blank"
            rel="noreferrer"
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`}
          >
            Ask for one like this
          </a>
          <small>Opens WhatsApp with this dress filled in.</small>
          <button className="link" onClick={share}>
            Send to a friend
          </button>
          <p role="status">{note}</p>
        </div>
      </div>
      {more.length > 0 && (
        <div className="wide">
          <h2>More {dress.occasion.toLowerCase()} dresses</h2>
          <DressGrid dresses={more} fabrics={false} />
        </div>
      )}
    </>
  );
}
