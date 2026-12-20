import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Coffee,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  Settings,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import logo from '../assets/logo.png';

export default function MenuQR() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [config, setConfig] = useState({ whatsapp: '5350000000', tasa_usd: 1 });
  const [loading, setLoading] = useState(true);

  const [categoriaActiva, setCategoriaActiva] = useState('todas');
  const [busqueda, setBusqueda] = useState('');
  const [moneda, setMoneda] = useState('CUP');

  useEffect(() => {
    cargarMenu();
  }, []);

  async function cargarMenu() {
    setLoading(true);
    try {
      const [prodRes, catRes, confRes] = await Promise.all([
        supabase
          .from('afro_productos')
          .select('*')
          .eq('activo_hoy', true)
          .order('nombre', { ascending: true }),
        supabase
          .from('afro_categorias')
          .select('*')
          .order('orden', { ascending: true }),
        supabase.from('afro_configuracion').select('*').eq('id', 1).single(),
      ]);

      if (prodRes.data) setProductos(prodRes.data);
      if (catRes.data) setCategorias(catRes.data);
      if (confRes.data) setConfig(confRes.data);
    } catch (err) {
      console.error('Error cargando el menú QR de CaféAfro:', err);
    } finally {
      setLoading(false);
    }
  }

  const formatearPrecio = (precioBase) => {
    const valor = Number(precioBase) || 0;
    const tasa = Number(config.tasa_usd) || 1;
    if (moneda === 'USD' && tasa > 0) {
      return `$${(valor / tasa).toFixed(2)} USD`;
    }
    return `${valor.toFixed(0)} CUP`;
  };

  const productosFiltrados = useMemo(() => {
    return productos.filter((p) => {
      const coincideCategoria =
        categoriaActiva === 'todas' || p.categoria_id === categoriaActiva;
      const coincideTexto =
        p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        (p.descripcion || '').toLowerCase().includes(busqueda.toLowerCase());
      return coincideCategoria && coincideTexto;
    });
  }, [productos, categoriaActiva, busqueda]);

  const gruposPorCategoria = useMemo(() => {
    if (categoriaActiva !== 'todas') {
      const cat = categorias.find((c) => c.id === categoriaActiva);
      return [
        {
          id: categoriaActiva,
          nombre: cat ? cat.nombre : 'Selección',
          items: productosFiltrados,
        },
      ];
    }

    const mapa = new Map();
    for (const cat of categorias) {
      mapa.set(cat.id, { id: cat.id, nombre: cat.nombre, items: [] });
    }
    const sinCategoria = [];

    for (const prod of productosFiltrados) {
      if (prod.categoria_id && mapa.has(prod.categoria_id)) {
        mapa.get(prod.categoria_id).items.push(prod);
      } else {
        sinCategoria.push(prod);
      }
    }

    const resultado = Array.from(mapa.values()).filter((g) => g.items.length > 0);
    if (sinCategoria.length > 0) {
      resultado.push({
        id: 'sin-categoria',
        nombre: 'Especialidades del día',
        items: sinCategoria,
      });
    }
    return resultado;
  }, [categorias, productosFiltrados, categoriaActiva]);

  return (
    <div className="min-h-screen bg-[#f6efe6] text-[#1a0f0a]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#3f271b] bg-[#120906] text-[#f6efe6] shadow-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 overflow-hidden rounded-full border-2 border-[#d4af37] bg-[#1a0f0a] shadow-md flex items-center justify-center">
              <img src={logo} alt="CaféAfro Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-wider text-white flex items-center gap-1.5">
                Café<span className="text-[#d4af37]">Afro</span>
              </h1>
              <p className="flex items-center gap-1 text-[11px] text-[#e5c558]">
                <Sparkles className="h-3 w-3 text-[#d4af37]" />
                Menú del día · Mesa QR
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMoneda(moneda === 'CUP' ? 'USD' : 'CUP')}
              className="rounded-xl border border-[#d4af37]/60 bg-[#24130c] px-3 py-1.5 text-xs font-bold text-[#f6efe6] transition hover:bg-[#341b12]"
            >
              {moneda}
            </button>

            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#c98a4b] px-3.5 py-1.5 text-xs font-bold text-[#120906] shadow transition hover:brightness-110"
            >
              <Truck className="h-3.5 w-3.5" />
              Pedir domicilio
            </Link>

            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded-xl bg-[#24130c] border border-[#3f271b] px-3.5 py-1.5 text-xs font-semibold text-[#f6efe6] transition hover:bg-[#341b12]"
              title="Panel de Administración"
            >
              <Settings className="h-4 w-4 text-[#d4af37]" />
            </Link>
          </div>
        </div>
      </header>

      {/* Buscador y Categorías */}
      <section className="mx-auto max-w-4xl px-4 pb-4 pt-6">
        <div className="mb-4 rounded-2xl border border-[#e4d6c5] bg-white p-5 shadow-xs">
          <h2 className="text-2xl font-black text-[#1a0f0a]">
            Carta disponible hoy
          </h2>
          <p className="mt-0.5 text-sm text-[#5c4033]">
            Todo lo que se está sirviendo ahora mismo en nuestra cafetería y salón.
          </p>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c6b54]" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar en el menú de hoy..."
            className="w-full rounded-2xl border border-[#dcccb8] bg-white py-3 pl-11 pr-4 text-sm text-[#1a0f0a] placeholder-[#9c826e] outline-none shadow-sm focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/20"
          />
        </div>

        {categorias.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => setCategoriaActiva('todas')}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition shadow-sm ${
                categoriaActiva === 'todas'
                  ? 'bg-[#120906] text-[#f6efe6] border border-[#d4af37]'
                  : 'bg-white text-[#4d3324] border border-[#e2d4c3] hover:bg-[#faf5ef]'
              }`}
            >
              ☕ Todo el menú
            </button>
            {categorias.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategoriaActiva(cat.id)}
                className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition shadow-sm ${
                  categoriaActiva === cat.id
                    ? 'bg-[#120906] text-[#f6efe6] border border-[#d4af37]'
                    : 'bg-white text-[#4d3324] border border-[#e2d4c3] hover:bg-[#faf5ef]'
                }`}
              >
                {cat.nombre}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Lista del Menú */}
      <main className="mx-auto max-w-4xl space-y-8 px-4 pb-20">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-2xl bg-[#e9ddd0]"
              />
            ))}
          </div>
        ) : gruposPorCategoria.length === 0 ? (
          <div className="rounded-2xl border border-[#e0d2c1] bg-white p-12 text-center shadow-sm">
            <Coffee className="mx-auto mb-3 h-12 w-12 text-[#b08d6c]" />
            <h3 className="text-lg font-black text-[#1a0f0a]">
              No hay elementos activos en el menú
            </h3>
            <p className="mt-1 text-sm text-[#6b4d3a]">
              Vuelve a intentarlo en unos minutos o prueba con otro filtro.
            </p>
          </div>
        ) : (
          gruposPorCategoria.map((grupo) => (
            <section key={grupo.id}>
              <div className="mb-3 flex items-center justify-between border-b border-[#dcccb8] pb-2">
                <h3 className="text-base font-black text-[#120906] tracking-wide uppercase">
                  {grupo.nombre}
                </h3>
                <span className="text-xs font-bold text-[#7b5c47]">
                  {grupo.items.length}{' '}
                  {grupo.items.length === 1 ? 'opción' : 'opciones'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {grupo.items.map((prod) => (
                  <article
                    key={prod.id}
                    className="flex gap-3.5 rounded-2xl border border-[#e4d6c5] bg-white p-3.5 shadow-sm transition hover:border-[#d4af37]/60"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#efe4d6] border border-[#e2d4c3]">
                      {prod.imagen_url ? (
                        <img
                          src={prod.imagen_url}
                          alt={prod.nombre}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#b89b7e]">
                          <Coffee className="h-7 w-7" />
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-black text-[#1a0f0a]">
                            {prod.nombre}
                          </h4>
                          <span className="shrink-0 rounded-lg bg-[#120906] px-2 py-1 text-xs font-black text-[#d4af37] shadow-xs">
                            {formatearPrecio(prod.precio)}
                          </span>
                        </div>

                        {prod.descripcion && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#5c4033] leading-relaxed">
                            {prod.descripcion}
                          </p>
                        )}
                      </div>

                      {prod.disponible_domicilio && (
                        <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <ShoppingBag className="h-3 w-3" />
                          Disponible a domicilio
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}
