/**
 * @module App
 * @description Root component of the Pear Media application.
 * Manages global state (active tab, loading flag, status messages)
 * and renders the tabbed layout with a shared loading bar and overlay.
 *
 * @example
 * ```tsx
 * // Rendered in main.tsx
 * <App />
 * ```
 */

import { useState } from "react";
import "./App.css";
import Navbar from "./components/Navbar";
import WorkflowText from "./components/WorkflowText";
import WorkflowImage from "./components/WorkflowImage";
import { Loader2 } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"text" | "image">("text");
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  return (
    <div className="app">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

      {isLoading && (
        <div className="loading-bar">
          <div className="loading-bar-inner" />
        </div>
      )}

      <main className="main-content">
        {isLoading && (
          <div className="loading-overlay">
            <Loader2 size={32} className="spinner" />
          </div>
        )}

        {activeTab === "text" ? (
          <WorkflowText
            isLoading={isLoading}
            setIsLoading={setIsLoading}
            statusMessage={statusMessage}
            setStatusMessage={setStatusMessage}
          />
        ) : (
          <WorkflowImage
            isLoading={isLoading}
            setIsLoading={setIsLoading}
            statusMessage={statusMessage}
            setStatusMessage={setStatusMessage}
          />
        )}
      </main>

      <footer className="footer">
        <p>
          Pear Media &copy; {new Date().getFullYear()} &mdash; AI-Powered
          Creative Studio
        </p>
      </footer>
    </div>
  );
}
