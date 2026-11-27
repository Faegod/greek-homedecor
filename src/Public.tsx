import { useState, useEffect } from "react";
import {
  MapPin,
  ShoppingBag,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Instagram,
  LayoutDashboard,
  Search,
  MessageCircle,
  SlidersHorizontal,
  Gift,
} from "lucide-react";
import { cats, items, asset, photo, instagram, normalize } from "./catalog";
import { Dialog, Eye } from "./ui";
const nav = [
  ["inicio", "Início"],
  ["catalogo", "Catálogo"],
  ["sobre", "O ateliê"],
  ["encomendas", "Encomendas"],
  ["galeria", "Galeria"],
];
export function Brand() {
  return (
    <a href="#inicio" className="brand">
      <img src={asset("logo.png")} alt="" />
      <span>
        Greek HomeDecor<small>ATELIÊ ARTESANAL</small>
      </span>
    </a>
  );
}
const slides = [
  ["wax-melts", "Wax melts"],
  ["english-pear-kit", "Kit English Pear"],
  ["mystic", "Mystic com cristais"],
];
export default function Public({ route }: { route: string }) {
  const [menu, setMenu] = useState(false),
    [slide, setSlide] = useState(0),
    [detail, setDetail] = useState(""),
    [contact, setContact] = useState(""),
    [wa, setWa] = useState(""),
    [q, setQ] = useState(""),
    [offset, setOffset] = useState(0);
  const [page, catIndex] = route.split("/"),
    category = catIndex !== undefined ? cats[Number(catIndex)] || "" : "";
  const product = items.find((i) => i.id === detail);
  useEffect(() => {
    setMenu(false);
    setDetail("");
    setContact("");
    window.scrollTo(0, 0);
  }, [route]);
  useEffect(() => {
    fetch(import.meta.env.BASE_URL + "contato.json")
      .then((r) => r.json())
      .then((x) => {
        if (/^\d{10,15}$/.test(x.whatsapp)) setWa(x.whatsapp);
      })
      .catch(() => {});
  }, []);
  function ask(message: string) {
    setDetail("");
    setContact(message);
  }
  const order = (label = "Faça sua encomenda") => (
    <button
      className="btn"
      onClick={() => ask("Gostaria de conversar sobre uma encomenda.")}
    >
      <ShoppingBag size={17} />
      {label}
    </button>
  );
  const showCat = (idx: number) => {
    setQ("");
    location.hash = "catalogo/" + idx;
  };
  const categories = (
    <section className="section categories">
      <div className="section-top">
        <div>
          <div className="kicker">
            <i /> NOSSO CATÁLOGO
          </div>
          <h2>Explore por categoria</h2>
        </div>
        <div className="round-controls">
          <button
            aria-label="Categorias anteriores"
            onClick={() => setOffset((offset + 4) % 8)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Próximas categorias"
            onClick={() => setOffset((offset + 4) % 8)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="cat-grid">
        {Array.from({ length: 4 }, (_, k) => (offset + k) % 8).map((n) => (
          <button key={n} className="cat-card" onClick={() => showCat(n)}>
            <img src={photo(items[n].id)} alt="" />
            <span>{cats[n]}</span>
            <ChevronRight size={20} />
          </button>
        ))}
      </div>
    </section>
  );
  const about = (
    <section className="section split">
      <img src={photo("atelie")} alt="Exposição de produtos Greek HomeDecor" />
      <div>
        <div className="kicker">
          <i /> BRASÍLIA · DF
        </div>
        <h2>O ateliê</h2>
        <p>
          A Greek HomeDecor é um ateliê artesanal de produtos aromáticos em
          Brasília. Entre flores, vidros e cera, criamos peças para usar,
          decorar e presentear.
        </p>
        <p>
          Nosso atendimento é com hora marcada. Fale com o ateliê para combinar
          uma visita.
        </p>
        {order("Fale com o ateliê")}
      </div>
    </section>
  );
  const gifts = (
    <section className="section split gifts">
      <div>
        <div className="kicker">
          <Gift size={17} /> ENCOMENDAS
        </div>
        <h2>Um presente com a sua cara.</h2>
        <p>
          Para uma data comemorativa ou um carinho inesperado, converse com o
          ateliê sobre presentes personalizados, kits aromáticos, lembrancinhas
          e coleções sazonais.
        </p>
        {order()}
      </div>
      <img
        src={photo("english-pear-presente")}
        alt="Kit da linha English Pear para presente"
      />
    </section>
  );
  const gallery = (
    <section className="section">
      <div className="kicker">
        <i /> GALERIA
      </div>
      <h2>Detalhes do ateliê</h2>
      <div className="gallery">
        {[
          "mystic",
          "wax-melts",
          "english-pear-kit",
          "natal",
          "amor-delicado",
        ].map((id) => (
          <button key={id} onClick={() => setDetail(id)}>
            <img
              src={photo(id)}
              loading="lazy"
              alt={items.find((i) => i.id === id)?.name}
            />
          </button>
        ))}
      </div>
    </section>
  );
  const visible = items.filter(
    (i) =>
      (!category || category === i.category) &&
      normalize(i.name).includes(normalize(q)),
  );
  return (
    <>
      <div className="ribbon">
        <span>✧</span> Feito à mão em Brasília <span>✧</span>
      </div>
      <header className="header">
        <Brand />
        <nav className={menu ? "public-nav open" : "public-nav"}>
          {nav.map(([id, label]) => (
            <a key={id} className={page === id ? "active" : ""} href={"#" + id}>
              {label}
            </a>
          ))}
        </nav>
        <button
          className="atelier-link"
          onClick={() => (location.hash = "atelie")}
        >
          <LayoutDashboard size={15} /> Meu Ateliê
        </button>
        <button
          className="hamb"
          aria-label="Menu de navegação"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      <main>
        {page === "inicio" && (
          <>
            <section className="hero">
              <div className="hero-content">
                <div className="hero-copy">
                  <div className="kicker gold">
                    <i /> ATELIÊ DE AROMAS
                  </div>
                  <h1>
                    Para usar, decorar
                    <br />
                    <em>e presentear.</em>
                  </h1>
                  <p>
                    Aromas que transformam ambientes.
                    <br />
                    Detalhes artesanais que tornam momentos especiais.
                  </p>
                  <div className="hero-actions">
                    <a className="btn ivory" href="#catalogo">
                      Conheça nossos produtos
                    </a>
                    <button
                      className="order-link"
                      onClick={() => ask("Gostaria de fazer uma encomenda.")}
                    >
                      <ShoppingBag size={16} /> Faça sua encomenda
                    </button>
                  </div>
                </div>
                <div className="showcase">
                  <div className="photo-frame rear">
                    <img
                      src={photo(
                        slide === 0 ? "english-pear-kit" : "bella-vida",
                      )}
                      alt="Composição de produtos do ateliê"
                    />
                  </div>
                  <div className="photo-frame front">
                    <img
                      key={slide}
                      src={photo(slides[slide][0])}
                      alt={slides[slide][1]}
                    />
                    <span>{slides[slide][1]}</span>
                  </div>
                  <div className="seal" aria-hidden="true">
                    <small>GREEK</small>
                    <Eye size={41} />
                    <small>HOMEDECOR</small>
                  </div>
                  <div className="slide-control">
                    <button
                      aria-label="Foto anterior"
                      onClick={() => setSlide((slide + 2) % 3)}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <b>0{slide + 1}</b>
                    <i />
                    03
                    <button
                      aria-label="Próxima foto"
                      onClick={() => setSlide((slide + 1) % 3)}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
              <div className="key-border" />
            </section>
            {categories}
            {about}
            {gifts}
            {gallery}
          </>
        )}
        {page === "catalogo" && (
          <section className="section catalog">
            <div className="kicker">
              <i /> GREEK HOMEDECOR
            </div>
            <h1>Catálogo do ateliê</h1>
            <div className="filters">
              <label>
                <Search />
                <input
                  placeholder="Buscar pelo nome"
                  aria-label="Buscar pelo nome"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </label>
              <label>
                <SlidersHorizontal />
                <select
                  aria-label="Categoria"
                  value={category}
                  onChange={(e) =>
                    (location.hash = e.target.value
                      ? "catalogo/" + cats.indexOf(e.target.value)
                      : "catalogo")
                  }
                >
                  <option value="">Todas as categorias</option>
                  {cats.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="products">
              {visible.map((i) => (
                <button
                  className="product"
                  key={i.id}
                  onClick={() => setDetail(i.id)}
                >
                  <img src={photo(i.id)} alt={i.name} loading="lazy" />
                  <small>{i.category}</small>
                  <h3>{i.name}</h3>
                  <span>
                    Ver detalhes <ChevronRight size={15} />
                  </span>
                </button>
              ))}
            </div>
            {!visible.length && (
              <p>
                Nenhum produto encontrado. Experimente outro nome ou categoria.
              </p>
            )}
          </section>
        )}
        {page === "sobre" && about}
        {page === "encomendas" && gifts}
        {page === "galeria" && gallery}
      </main>
      <footer>
        <Brand />
        <div>
          <MapPin size={16} /> Brasília — DF
          <br />
          Atendimento com hora marcada
        </div>
        <div>
          <a href={instagram} target="_blank" rel="noreferrer">
            <Instagram size={16} /> @greek_homedecor
          </a>
          <button
            className="footer-link"
            onClick={() => ask("Olá, Greek HomeDecor!")}
          >
            <MessageCircle size={16} /> WhatsApp
          </button>
        </div>
      </footer>
      {product && (
        <Dialog title={product.name} close={() => setDetail("")}>
          <img
            className="detail-photo"
            src={photo(product.id)}
            alt={product.name}
          />
          <small>{product.category}</small>
          <p>{product.description}</p>
          <p>Consulte o valor e a disponibilidade com o ateliê.</p>
          <button
            className="btn"
            onClick={() =>
              ask(
                "Gostaria de consultar a disponibilidade de " +
                  product.name +
                  ".",
              )
            }
          >
            Consultar disponibilidade
          </button>
        </Dialog>
      )}
      {contact && (
        <Dialog title="Converse com o ateliê" close={() => setContact("")}>
          <p>
            {contact.includes("disponibilidade")
              ? contact
              : "Para combinar sua encomenda ou agendar uma visita, fale com a Greek HomeDecor."}
          </p>
          <a className="btn" href={instagram} target="_blank" rel="noreferrer">
            <Instagram size={18} /> Abrir Instagram oficial
          </a>
          {wa ? (
            <p>
              <a
                href={
                  "https://wa.me/" + wa + "?text=" + encodeURIComponent(contact)
                }
                target="_blank"
                rel="noreferrer"
              >
                Conversar pelo WhatsApp
              </a>
            </p>
          ) : (
            <p className="note">
              O WhatsApp do ateliê ainda precisa ser configurado.
            </p>
          )}
        </Dialog>
      )}
    </>
  );
}
