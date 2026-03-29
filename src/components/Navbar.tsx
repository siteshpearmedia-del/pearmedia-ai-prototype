/**
 * @module Navbar
 * @description Top navigation bar component displaying the Pear Media brand
 * identity and a tab switcher for toggling between Creative Studio (text)
 * and Style Lab (image) workflows.
 *
 * @example
 * ```tsx
 * <Navbar activeTab={activeTab} onTabChange={setActiveTab} />
 * ```
 */

import { Sparkles, Palette } from "lucide-react";
import { APP_CONFIG } from "../utils/constants";

/** Props accepted by the {@link Navbar} component. */
interface NavbarProps {
  /** The currently selected tab identifier. */
  activeTab: "text" | "image";
  /** Callback invoked when the user clicks a tab. */
  onTabChange: (tab: "text" | "image") => void;
}

export default function Navbar({ activeTab, onTabChange }: NavbarProps) {
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div>
          <h1 className="navbar-title">{APP_CONFIG.appName}</h1>
          <p className="navbar-tagline">{APP_CONFIG.tagline}</p>
        </div>
      </div>

      <div className="navbar-tabs">
        <button
          className={`tab-btn ${activeTab === "text" ? "active" : ""}`}
          onClick={() => onTabChange("text")}
        >
          <Sparkles size={16} className="tab-icon" />
          {APP_CONFIG.tabs.text}
        </button>
        <button
          className={`tab-btn ${activeTab === "image" ? "active" : ""}`}
          onClick={() => onTabChange("image")}
        >
          <Palette size={16} className="tab-icon" />
          {APP_CONFIG.tabs.image}
        </button>
      </div>
    </nav>
  );
}
