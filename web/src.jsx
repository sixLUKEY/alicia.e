import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/pinyon-script/latin-400.css";
import "@fontsource/belleza/400.css";
import "@fontsource/cinzel-decorative/400.css";
import "@fontsource/jost/400.css";
import "@fontsource/jost/500.css";
import "./style.css";
import { Catalogue, Dress } from "./Catalogue";
import { CustomerEditor, CustomerList } from "./Customers";
import { DressList } from "./DressList";
import { DressEditor } from "./ManageDresses";
import { Progress, Tracker } from "./Tracker";
import { Link, nav, useUrl } from "./ui";
import { loadDresses } from "./dresses";
import { loadProjects } from "./projects";
import { place } from "./settings";
import { sample } from "./stages";

// Demo only. This keeps the owner's pages out of the way, not private.
const session = "alicia-owner";

// The header stays while scrolling. On the home page the large name shrinks
// into it, at the pace the photos below push it up. The styles do the drawing.
function useHeader(home) {
  const header = useRef();
  useLayoutEffect(() => {
    const element = header.current;
    function follow() {
      // The large name has this much room below the header.
      const room = home
        ? parseFloat(getComputedStyle(element).marginBottom)
        : 0;
      const top = Math.max(0, scrollY);
      element.style.setProperty("--in", room ? Math.min(1, top / room) : 1);
      element.toggleAttribute("data-stuck", top > 0 && top >= room);
    }
    follow();
    addEventListener("scroll", follow, { passive: true });
    addEventListener("resize", follow);
    return () => {
      removeEventListener("scroll", follow);
      removeEventListener("resize", follow);
    };
  }, [home]);
  return header;
}

function App() {
  const url = useUrl();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [owner, setOwner] = useState(() => !!sessionStorage.getItem(session));
  const [message, setMessage] = useState("");
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const [, area, second, third] = path.split("/").map(decode);
  const isOwner = area === "owner";

  async function refresh() {
    const [dresses, projects] = await Promise.all([
      loadDresses(),
      loadProjects(sample),
    ]);
    setData({ dresses, projects });
  }
  useEffect(() => {
    refresh().catch(() => setFailed(true));
  }, []);

  // Move the keyboard and screen readers to the new page.
  const previous = useRef(path);
  useEffect(() => {
    const heading = document.querySelector("h1");
    if (heading)
      document.title =
        path === "/"
          ? "Alicia.e · Made to order dresses"
          : `${heading.textContent} · Alicia.e`;
    if (previous.current === path) return;
    previous.current = path;
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [path, data]);
  useEffect(() => {
    if (/^\/owner\/(dresses|customers)\/./.test(path)) setMessage("");
  }, [path]);

  function signOut() {
    sessionStorage.clear();
    setOwner(false);
    setMessage("");
    nav("/");
  }
  function signIn() {
    sessionStorage.setItem(session, "yes");
    setOwner(true);
    if (path === "/owner") nav("/owner/dresses", { replace: true });
  }

  let page;
  if (failed)
    page = (
      <div className="wide">
        <p role="alert">
          Cannot open the dresses. Allow browser storage, then try again.
        </p>
        <button className="link" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    );
  else if (!data)
    page = (
      <p className="wide" role="status">
        Loading…
      </p>
    );
  else {
    const shared = { ...data, refresh, message, setMessage };
    if (isOwner && !owner) page = <SignIn onDone={signIn} />;
    else if (isOwner && second === "customers")
      page = third ? (
        <CustomerEditor key={third} id={third} {...shared} />
      ) : (
        <CustomerList {...shared} />
      );
    else if (isOwner)
      page =
        second === "dresses" && third ? (
          <DressEditor
            key={third}
            id={third}
            name={url.searchParams.get("name")}
            {...shared}
          />
        ) : (
          <DressList {...shared} />
        );
    else if (area === "track")
      page = second ? (
        <Progress key={second} code={second} {...data} />
      ) : (
        <Tracker projects={data.projects} />
      );
    else if (area === "dresses" && second)
      page = <Dress key={second} id={second} dresses={data.dresses} />;
    else page = <Catalogue dresses={data.dresses} query={url.searchParams} />;
  }
  const managing = isOwner && owner;
  const home = path === "/" && !url.searchParams.has("for");
  const header = useHeader(home);
  const current = (name) =>
    (second || "dresses") === name ? "page" : undefined;
  return (
    <>
      <header ref={header} className={home ? "masthead" : undefined}>
        {home ? (
          <span className="place">{place}</span>
        ) : (
          <Link className={managing ? undefined : "place"} to="/">
            {managing ? "See the site" : "Dresses"}
          </Link>
        )}
        <Link className="logo" to={managing ? "/owner/dresses" : "/"}>
          Alicia.e
        </Link>
        {managing ? (
          <button onClick={signOut}>Sign out</button>
        ) : (
          <Link to="/track">Track my dress</Link>
        )}
      </header>
      {managing && (
        <nav className="tabs" aria-label="Owner">
          <Link
            to="/owner/dresses"
            aria-current={current("dresses")}
            onClickCapture={() => setMessage("")}
          >
            Dresses
          </Link>
          <Link
            to="/owner/customers"
            aria-current={current("customers")}
            onClickCapture={() => setMessage("")}
          >
            Customers
          </Link>
        </nav>
      )}
      {page}
      {!isOwner && (
        <footer>
          <span className="signature" aria-hidden="true">
            Alicia.e
          </span>
          <span>Made to order in {place}</span>
          <Link to="/owner">{owner ? "Manage" : "Owner sign in"}</Link>
        </footer>
      )}
    </>
  );
}
function decode(part) {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
function SignIn({ onDone }) {
  const [error, setError] = useState("");
  return (
    <main className="login">
      <div className="photo">
        <img src="/gown.jpg" alt="Champagne satin evening gown by Alicia.e" />
      </div>
      <section>
        <h1>Owner sign in</h1>
        <p>
          Demo only. Everything is saved in this browser and can be seen by
          anyone using it. Use sample details.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.target);
            if (
              form.get("email") === "owner@example.com" &&
              form.get("password") === "satin"
            )
              onDone();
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
          <button className="primary">Sign in</button>
        </form>
        {error && <p role="alert">{error}</p>}
        <small>Demo login · owner@example.com / satin</small>
      </section>
    </main>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
