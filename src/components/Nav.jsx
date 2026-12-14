// Sticky top navigation. On small screens the links collapse into a hamburger menu.
import { useState } from "react";
import { profile } from "../data/profile.js";

// Add or remove nav items here; `id` must match a section's id.
const links = [
  { id: "about", label: "About" },
  { id: "books", label: "Books" },
  { id: "papers", label: "Papers" },
  { id: "markets", label: "Markets" },
  { id: "studiohone", label: "StudioHone" },
  { id: "work", label: "Work" },
  { id: "contact", label: "Contact" },
];

export default function Nav() {
  const [open, setOpen] = useState(false); // is the mobile menu open?

  return (
    <header className="site-header">
      <nav className="nav" aria-label="Primary navigation">
        <a className="logo" href="#home" aria-label={`${profile.name} home`}>
          {profile.initials}
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="nav-links"
          onClick={() => setOpen(!open)}
        >
          <span className="sr-only">Toggle navigation</span>
          <span></span>
          <span></span>
          <span></span>
        </button>
        <ul id="nav-links" className={`nav-links${open ? " is-open" : ""}`}>
          {links.map((link) => (
            <li key={link.id}>
              {/* Close the mobile menu after picking a link */}
              <a href={`#${link.id}`} onClick={() => setOpen(false)}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
