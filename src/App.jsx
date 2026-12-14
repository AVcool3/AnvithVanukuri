// App: the page, top to bottom. Reorder or remove sections here.
// Content lives in src/data/*.js; layout lives in src/components/*.jsx.
import Nav from "./components/Nav.jsx";
import Hero from "./components/Hero.jsx";
import About from "./components/About.jsx";
import Bookshelf from "./components/Bookshelf.jsx";
import Papers from "./components/Papers.jsx";
import Markets from "./components/Markets.jsx";
import StudioHone from "./components/StudioHone.jsx";
import Work from "./components/Work.jsx";
import Contact from "./components/Contact.jsx";
import { profile } from "./data/profile.js";

export default function App() {
  return (
    <>
      <Nav />
      <main id="home">
        <Hero />
        <About />
        <Bookshelf />
        <Papers />
        <Markets />
        <StudioHone />
        <Work />
        <Contact />
      </main>
      <footer className="site-footer">
        <p>&copy; {new Date().getFullYear()} {profile.name}. Built with React.</p>
      </footer>
    </>
  );
}
