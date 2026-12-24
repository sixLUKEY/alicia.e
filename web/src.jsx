import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/pacifico/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import {
  ArrowRight,
  ExternalLink,
  LockKeyhole,
  LogOut,
  Search,
} from "lucide-react";
import "./style.css";
import { Catalogue, Dress } from "./Catalogue";
import { CustomerEditor, CustomerList } from "./Customers";
import { DressEditor, DressList } from "./ManageDresses";
import { Hanger } from "./Hanger";
import { Progress, Tracker } from "./Tracker";
import { Link, nav, useUrl } from "./ui";
import { loadDresses } from "./dresses";
import { loadProjects } from "./projects";
import { sample } from "./stages";

// Demo only. This keeps the owner's pages out of the way, not private.
const session = "alicia-owner";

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
    sessionStorage.removeItem(session);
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
  const current = (name) =>
    (second || "dresses") === name ? "page" : undefined;
  return (
    <>
      <header>
        <Link className="logo" to={managing ? "/owner/dresses" : "/"}>
          Alicia.e
        </Link>
        {managing ? (
          <button onClick={signOut}>
            <LogOut />
            Sign out
          </button>
        ) : (
          <Link className="track" to="/track">
            <Search />
            Track my dress
          </Link>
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
          <Link className="see" to="/">
            <ExternalLink />
            See the site
          </Link>
        </nav>
      )}
      {page}
      {!isOwner && (
        <footer>
          <span>Made to order in Atlantis, Cape Town</span>
          <Link to="/owner">
            <LockKeyhole />
            {owner ? "Manage" : "Owner sign in"}
          </Link>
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
        <Hanger />
        <h1>
          Owner <em>sign in</em>
        </h1>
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
          <button className="primary">
            Sign in <ArrowRight />
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        <small>Demo login · owner@example.com / satin</small>
      </section>
    </main>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
