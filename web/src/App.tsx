import { lazy, Suspense, useEffect, useState } from "react";
import { Logo } from "./components/Charts";
import Home from "./pages/Home";
import { T, lang, switchLang } from "./lib/i18n";

const Spike = lazy(() => import("./pages/Spike"));
const Change = lazy(() => import("./pages/Change"));
const Compare = lazy(() => import("./pages/Compare"));
const Higgs = lazy(() => import("./pages/Higgs"));
const Method = lazy(() => import("./pages/Method"));

const routes = ["spike", "change", "compare", "higgs", "method"] as const;
type Route = (typeof routes)[number] | "";
const nav: [Route, string][] = [["spike", T("Spike", "Pic")], ["change", T("Before / after", "Avant / après")], ["compare", T("A vs B", "A ou B")], ["higgs", T("Higgs lab", "Labo Higgs")], ["method", T("Method", "Méthode")]];

function readRoute(): Route {
  const h = location.hash.replace("#", "");
  return (routes as readonly string[]).includes(h) ? (h as Route) : "";
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [expert, setExpert] = useState(() => {
    try { return localStorage.getItem("unblind-expert") === "1"; } catch { return false; }
  });
  useEffect(() => { document.documentElement.lang = lang; }, []);
  useEffect(() => {
    const on = () => { setRoute(readRoute()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => {
    try { localStorage.setItem("unblind-expert", expert ? "1" : "0"); } catch { /* storage unavailable */ }
  }, [expert]);

  const page = (() => {
    switch (route) {
      case "spike": return <Spike expert={expert} />;
      case "change": return <Change expert={expert} />;
      case "compare": return <Compare expert={expert} />;
      case "higgs": return <Higgs expert={expert} />;
      case "method": return <Method />;
      default: return null;
    }
  })();

  return (
    <>
      <header className="top">
        <a className="brand" href="#" aria-label={T("Unblind home", "Accueil Unblind")}>
          <Logo />
          <span className="word"><b>Unblind</b><small>{T("Real or luck", "Vrai ou hasard")}</small></span>
        </a>
        <nav className="nav" aria-label={T("Main", "Principale")}>
          {nav.map(([r, l]) => <a key={r} href={`#${r}`} className={route === r ? "on" : ""}>{l}</a>)}
        </nav>
        {route !== "" && route !== "method" && (
          <label className="check small"><input type="checkbox" checked={expert} onChange={(e) => setExpert(e.target.checked)} /> {T("Expert", "Expert")}</label>
        )}
        <button className="lang" onClick={() => switchLang(lang === "fr" ? "en" : "fr")} aria-label={T("Passer en français", "Switch to English")} title={T("Passer en français", "Switch to English")}>{lang === "fr" ? "EN" : "FR"}</button>
      </header>
      <main>
        {route === "" ? <Home /> : <div className={route === "higgs" ? "band deep" : "band"}><Suspense fallback={<p className="wrap muted">{T("Loading…", "Chargement…")}</p>}>{page}</Suspense></div>}
      </main>
      <footer className="band foot">
        <div className="wrap row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 24 }}>
          <div className="row" style={{ gap: 14, color: "#f1f0ea" }}><Logo size={40} /><span className="mark">Unblind</span></div>
          <div style={{ maxWidth: 560 }}>
            <p>{T("Particle-physics statistics for everyday numbers. Everything runs in your browser: your data never leave your device.", "Les statistiques de la physique des particules pour vos chiffres. Tout tourne dans votre navigateur : vos données ne quittent jamais votre appareil.")}</p>
            <p style={{ margin: 0 }}>{T("An independent student project, not affiliated with CERN.", "Un projet étudiant indépendant, sans lien avec le CERN.")} <a href="#method">{T("Method and references", "Méthode et références")}</a></p>
          </div>
        </div>
      </footer>
    </>
  );
}
