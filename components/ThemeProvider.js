// components/ThemeProvider.js
"use client";

import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("light");

  useEffect(() => {
    const saved = localStorage.getItem("algora_theme");
    const initial =
      saved === "dark" || saved === "light"
        ? saved
        : document.documentElement.getAttribute("data-theme") || "light";
    setThemeState(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  const setTheme = (next) => {
    const valid = next === "dark" ? "dark" : "light";
    setThemeState(valid);
    localStorage.setItem("algora_theme", valid);
    document.documentElement.setAttribute("data-theme", valid);
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
