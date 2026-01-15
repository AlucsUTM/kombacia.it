"use client";
import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-all text-xl"
      title={isDarkMode ? "Passa al tema chiaro" : "Passa al tema scuro"}
    >
      {isDarkMode ? "☀️" : "🌙"}
    </button>
  );
}
