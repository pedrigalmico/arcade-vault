"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const stored = localStorage.getItem("arcade-vault-theme") as
      | "light"
      | "dark"
      | null;
    const initial = stored || "light";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.body.classList.add("theme-swapping");
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("arcade-vault-theme", next);
    setTheme(next);
    requestAnimationFrame(() => {
      requestAnimationFrame(() =>
        document.body.classList.remove("theme-swapping")
      );
    });
  }

  return (
    <button
      onClick={toggle}
      className="grid h-[30px] w-[30px] cursor-pointer place-items-center border border-line text-ink-mid transition-colors hover:border-accent-border hover:text-accent-ink"
      aria-label="Toggle theme"
    >
      {theme === "dark" ? (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
          className="h-3.5 w-3.5"
        >
          <path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="square"
          className="h-3.5 w-3.5"
        >
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1.2v1.6M8 13.2v1.6M1.2 8h1.6M13.2 8h1.6M3.2 3.2l1.1 1.1M11.7 11.7l1.1 1.1M3.2 12.8l1.1-1.1M11.7 4.3l1.1-1.1" />
        </svg>
      )}
    </button>
  );
}
