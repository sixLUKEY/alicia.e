import React, { useEffect, useRef, useState } from "react";

export const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const saveFailed = "Couldn’t save. This browser may be out of space.";

const moved = "alicia:navigate";
export function nav(to, { replace = false } = {}) {
  history[replace ? "replaceState" : "pushState"](null, "", to);
  dispatchEvent(new Event(moved));
}
export function useUrl() {
  const read = () => location.pathname + location.search;
  const [url, setUrl] = useState(read);
  useEffect(() => {
    const update = () => setUrl(read());
    addEventListener("popstate", update);
    addEventListener(moved, update);
    return () => {
      removeEventListener("popstate", update);
      removeEventListener(moved, update);
    };
  }, []);
  return new URL(url, location.origin);
}
// A plain link, so opening in a new tab and copying the address still work.
export function Link({ to, ...rest }) {
  return (
    <a
      href={to}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        nav(to);
        window.scrollTo(0, 0);
      }}
      {...rest}
    />
  );
}
export function Picture({ src, alt = "", ...rest }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return failed ? (
    <span className="nophoto">Photo unavailable</span>
  ) : (
    <img src={src} alt={alt} onError={() => setFailed(true)} {...rest} />
  );
}
export function Chips({ label, options, value, onPick }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map(({ name, count }) => (
        <button
          key={name}
          type="button"
          aria-pressed={value === name}
          onClick={() => onPick(name)}
        >
          {name}
          {count !== undefined && <span className="count">{count}</span>}
        </button>
      ))}
    </div>
  );
}
// Saves shortly after typing stops, and at once when the page is left.
export function useAutosave(write) {
  const latest = useRef(write);
  latest.current = write;
  const pending = useRef(null);
  const timer = useRef();
  const [api] = useState(() => {
    const cancel = () => {
      clearTimeout(timer.current);
      pending.current = null;
    };
    const flush = () => {
      if (!pending.current) return;
      const { value } = pending.current;
      cancel();
      latest.current(value);
    };
    return {
      cancel,
      flush,
      later(value) {
        clearTimeout(timer.current);
        pending.current = { value };
        timer.current = setTimeout(flush, 300);
      },
    };
  });
  useEffect(() => {
    const hidden = () => document.hidden && api.flush();
    addEventListener("pagehide", api.flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      removeEventListener("pagehide", api.flush);
      document.removeEventListener("visibilitychange", hidden);
      api.flush();
    };
  }, []);
  return api;
}
