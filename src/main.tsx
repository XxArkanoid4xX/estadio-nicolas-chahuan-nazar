import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowUpRight, Goal, MapPin } from 'lucide-react';
import { Viewer } from './ui/Viewer.tsx';
import './style.css';

const sources = {
  works: 'https://arquitectura.mop.gob.cl/inauguran-renovado-estadio-nicolas-chahuan-nazar-de-la-calera/',
  project: 'https://www.archdaily.cl/cl/913403/estadio-municipal-nicolas-chahuan-nazar-industrialdraft',
  sectors: 'https://cruzados.cl/news/detail/informacion-venta-de-entradas-union-la-calera-vs-universidad-catolica/',
  photo: 'https://commons.wikimedia.org/wiki/File:Estadio_Municipal_Nicol%C3%A1s_Chahu%C3%A1n_Nazar,_Deportes_Limache_v_Lautaro_de_Buin_20230827_21.jpg',
};

function App() {
  const [planOpen, setPlanOpen] = useState(false);

  return <>
    <a href="#explorador" className="skip">Ir al visor del estadio</a>
    <header className="header"><div className="shell nav">
      <a href="#inicio" className="brand"><Goal size={32} strokeWidth={1.5} aria-hidden="true"/>
        <span>NICOLÁS CHAHUÁN NAZAR <small>Seat View</small></span>
      </a>
      <nav aria-label="Navegación principal">
        <a href="#explorador">Explorador</a><a href="#guia">Guía</a><a href="#estadio">El recinto</a>
      </nav>
    </div></header>
    <main id="inicio" className="shell">
      <section className="hero" aria-labelledby="page-title">
        <div className="hero-content">
          <p className="location"><MapPin size={15} aria-hidden="true"/> La Calera · Región de Valparaíso</p>
          <h1 id="page-title"><span className="hero-prefix">Estadio</span> Nicolás Chahuán <span>Nazar</span></h1>
          <p>Mira la cancha desde las plateas bajo las cubiertas o desde la Galería Sur.</p>
          <div className="hero-actions">
            <a className="button primary" href="#explorador" onClick={() => {
              setPlanOpen(true);
              requestAnimationFrame(() => document.getElementById('plano')?.focus({ preventScroll: true }));
            }}>Elegir localidad <ArrowDown size={16} aria-hidden="true"/></a>
            <a className="button secondary" href="#explorador">Explorar en 3D</a>
          </div>
        </div>
        <figure className="hero-photo">
          <img src="/estadio.webp" width="960" height="594" fetchPriority="high"
            alt="Cubierta curva y plateas rojas del estadio Nicolás Chahuán Nazar durante un partido"/>
          <figcaption><a href={sources.photo}>Carlos Figueroa Rojas, 2023</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></figcaption>
        </figure>
      </section>

      <Viewer planOpen={planOpen} setPlanOpen={setPlanOpen}/>

      <section className="guide" id="guia" aria-labelledby="guide-title">
        <h2 id="guide-title">Encuentra tu vista</h2>
        <ol>
          <li><strong>Elige un sector</strong><p>Abre el plano, selecciona nivel, fila y asiento, o busca una localidad por su código.</p></li>
          <li><strong>Mira hacia el campo</strong><p>Entra a la vista de asiento. Arrastra para mirar y usa la rueda o pellizca para acercar.</p></li>
          <li><strong>Compara perspectivas</strong><p>Abre otro punto y alterna las últimas dos vistas para comparar altura y distancia.</p></li>
        </ol>
      </section>

      <section className="site" id="estadio" aria-labelledby="site-title">
        <div><p className="location">Unión La Calera</p>
          <h2 id="site-title">Dos cubiertas, tres graderías</h2>
          <p>El recinto renovado se inauguró en 2019. Andes y Pacífico se elevan bajo las dos cubiertas curvas. La Galería Sur cierra el conjunto y deja abierta la vista hacia el norte.</p>
          <div className="site-links">
            <a href={sources.works}>Dirección de Arquitectura <ArrowUpRight size={15} aria-hidden="true"/></a>
            <a href={sources.project}>Plantas y fotografías <ArrowUpRight size={15} aria-hidden="true"/></a>
            <a href={sources.sectors}>Sectores documentados <ArrowUpRight size={15} aria-hidden="true"/></a>
          </div>
        </div>
        <dl>
          <div><dt>Inauguración del recinto renovado</dt><dd>2019</dd><p>Cancha sintética y cubiertas de tensomembrana.</p></div>
          <div><dt>Recorrido Seat View</dt><dd>5 zonas</dd><p>Andes y Pacífico en dos niveles, más Galería Sur.</p></div>
          <div><dt>Localidades y visibilidad</dt><dd>Referenciales</dd><p>Filas, códigos y posibles obstáculos aproximados mediante la reconstrucción 3D.</p></div>
        </dl>
      </section>
    </main>
    <footer><div className="shell footer-row">
      <span>Visualización independiente · La Calera, Chile</span>
      <a href="https://ulc.cl/">Unión La Calera <ArrowUpRight size={14} aria-hidden="true"/></a>
    </div></footer>
  </>;
}

createRoot(document.getElementById('root')!).render(<App/>);
