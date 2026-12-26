"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("xt-theme", next ? "dark" : "light");
    } catch {
      /* storage blocked: theme only lasts for this visit */
    }
  }

  return (
    <button onClick={toggle} aria-label={dark ? "Helles Design" : "Dunkles Design"} className="btn-ghost h-10 w-10 !p-0">
      <span className="transition-transform duration-500" style={{ transform: dark ? "rotate(0)" : "rotate(180deg)" }}>
        {dark ? "☾" : "☀"}
      </span>
    </button>
  );
}
