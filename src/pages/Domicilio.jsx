import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  X,
  Search,
  Coffee,
  QrCode,
  Send,
  Sparkles,
  Settings,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import logo from '../assets/logo.png';

export default function Domicilio() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [config, setConfig] = useState({ whatsapp: '5350000000', tasa_usd: 1, precio_domicilio: 0 });
  const [loading, setLoading] = useState(true);
  const [enviandoPedido, setEnviandoPedido] = useState(false);

  const [categoriaActiva, setCategoriaActiva] = useState('todas');
  const [busqueda, setBusqueda] = useState('');
  const [moneda, setMoneda] = useState('CUP');

  const [carrito, setCarrito] = useState([]);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [nombreCliente, setNombreCliente] = useState('');
  const [direccion, setDireccion] = useState('');
  const [notas, setNotas] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  async function cargarDatos() {
    setLoading(true);
    try {
      const [prodRes, catRes, confRes] = await Promise.all([
        supabase
          .from('afro_productos')
          .select('*')
          .eq('activo_hoy', true)
          .eq('disponible_domicilio', true)
          .order('nombre', { ascending: true }),
        supabase
          .from('afro_categorias')
          .select('*')
          .order('orden', { ascending: true }),
        supabase.from('afro_configuracion').select('*').eq('id', 1).single(),
      ]);

      if (prodRes.data) setProductos(prodRes.data);
      if (catRes.data) setCategorias(catRes.data);
      if (confRes.data) {
        setConfig({
          whatsapp: confRes.data.whatsapp ?? '5350000000',
          tasa_usd: confRes.data.tasa_usd ?? 1,
          precio_domicilio: confRes.data.precio_domicilio ?? 0,
        });
      }
    } catch (err) {
      console.error('Error cargando CaféAfro:', err);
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

  const agregarAlCarrito = (producto) => {
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id === producto.id);
      if (existe) {
        return prev.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const cambiarCantidad = (id, delta) => {
    setCarrito((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, cantidad: item.cantidad + delta } : item
        )
        .filter((item) => item.cantidad > 0)
    );
  };

  const eliminarItem = (id) => {
    setCarrito((prev) => prev.filter((item) => item.id !== id));
  };

  const cantidadTotal = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  const totalBase = carrito.reduce(
    (acc, item) => acc + Number(item.precio) * item.cantidad,
    0
  );
  const costoEnvio = Number(config.precio_domicilio) || 0;
  const totalFinal = totalBase + costoEnvio;

  const enviarPorWhatsApp = async (e) => {
    e.preventDefault();
    if (carrito.length === 0 || enviandoPedido) return;

    setEnviandoPedido(true);
    try {
      const itemsParaGuardar = carrito.map((item) => ({
        id: item.id,
        nombre: item.nombre,
        cantidad: item.cantidad,
        precio_unitario: Number(item.precio),
        subtotal: Number(item.precio) * item.cantidad,
      }));

      // 1. Registrar pedido en Supabase con el total final (incluyendo domicilio)
      await supabase.from('afro_pedidos').insert({
        cliente_nombre: nombreCliente.trim() || 'No especificado',
        cliente_direccion: direccion.trim() || 'No especificada',
        notas: notas.trim() || null,
        items: itemsParaGuardar,
        total: totalFinal,
        moneda,
        estado: 'pendiente',
      });

      // 2. Armar mensaje y abrir WhatsApp
      const lineasProductos = carrito
        .map(
          (item) =>
            `• ${item.cantidad}x ${item.nombre} (${formatearPrecio(
              item.precio * item.cantidad
            )})`
        )
        .join('\n');

      const mensaje = [
        `Hola *CaféAfro* ☕, quiero hacer un pedido a domicilio:`,
        ``,
        lineasProductos,
        ``,
        `*Subtotal productos:* ${formatearPrecio(totalBase)}`,
        `*Costo domicilio:* ${formatearPrecio(costoEnvio)}`,
        `*Total a Pagar:* ${formatearPrecio(totalFinal)}`,
        `*Cliente:* ${nombreCliente.trim() || 'No especificado'}`,
        `*Dirección:* ${direccion.trim() || 'No especificada'}`,
        notas.trim() ? `*Notas:* ${notas.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const telefono = (config.whatsapp || '').replace(/\D/g, '');
      const url = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
      window.open(url, '_blank');

      // Limpiar carrito después de registrar
      setCarrito([]);
      setNombreCliente('');
      setDireccion('');
      setNotas('');
      setCarritoAbierto(false);
    } catch (err) {
      console.error('Error registrando el pedido:', err);
    } finally {
      setEnviandoPedido(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6efe6] text-[#1a0f0a]">
      {/* Header con identidad CaféAfro, negro, dorado y madera */}
      <header className="sticky top-0 z-30 border-b border-[#3f271b] bg-[#120906] text-[#f6efe6] shadow-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 overflow-hidden rounded-full border-2 border-[#d4af37] bg-[#1a0f0a] shadow-md flex items-center justify-center">
              <img src={logo} alt="CaféAfro Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-wider text-white flex items-center gap-1.5">
                Café<span className="text-[#d4af37]">Afro</span>
              </h1>
              <p className="text-[11px] text-[#e5c558] flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-[#d4af37]" />
                Cafetería & Servicio a Domicilio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Toggle Moneda */}
            <button
              onClick={() => setMoneda(moneda === 'CUP' ? 'USD' : 'CUP')}
              className="rounded-xl border border-[#d4af37]/60 bg-[#24130c] px-3 py-1.5 text-xs font-bold text-[#f6efe6] transition hover:bg-[#341b12] hover:border-[#d4af37]"
            >
              {moneda}
            </button>

            {/* Ir al menú QR */}
            <Link
              to="/menu"
              className="hidden items-center gap-1.5 rounded-xl bg-[#24130c] border border-[#3f271b] px-3 py-1.5 text-xs font-semibold text-[#f6efe6] transition hover:bg-[#341b12] sm:flex"
            >
              <QrCode className="h-4 w-4 text-[#d4af37]" />
              Menú QR Mesa
            </Link>

            {/* Panel Admin */}
            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded-xl bg-[#24130c] border border-[#3f271b] px-3.5 py-1.5 text-xs font-semibold text-[#f6efe6] transition hover:bg-[#341b12]"
              title="Panel de Administración"
            >
              <Settings className="h-4 w-4 text-[#d4af37]" />
              <span className="hidden sm:inline">Admin</span>
            </Link>

            {/* Botón Carrito */}
            <button
              onClick={() => setCarritoAbierto(true)}
              className="relative flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#c98a4b] px-3.5 py-1.5 text-sm font-bold text-[#120906] shadow-md transition hover:brightness-110"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Pedido</span>
              {cantidadTotal > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[11px] font-black text-white shadow">
                  {cantidadTotal}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero / Buscador */}
      <section className="mx-auto max-w-6xl px-4 pb-4 pt-8">
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#e4d6c5] bg-gradient-to-br from-white to-[#faf5ef] p-6 shadow-sm sm:flex-row sm:items-center">
          <div>
            <span className="inline-block rounded-full bg-[#120906] px-3 py-1 text-[11px] font-bold text-[#d4af37] uppercase tracking-wider mb-2">
              Café de Especialidad & Sabor Auténtico
            </span>
            <h2 className="text-2xl font-black text-[#1a0f0a] sm:text-3xl">
              Disfruta CaféAfro en la comodidad de tu hogar
            </h2>
            <p className="mt-1.5 text-sm text-[#5c4033]">
              Selección exclusiva de cafés, bebidas y delicias disponibles hoy para entrega rápida a domicilio.
            </p>
          </div>
          <Link
            to="/menu"
            className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-[#120906] px-4 py-2.5 text-xs font-bold text-[#f6efe6] transition hover:bg-[#24130c] sm:hidden"
          >
            <QrCode className="h-4 w-4 text-[#d4af37]" />
            Ver menú completo de la cafetería
          </Link>
        </div>

        {/* Barra de búsqueda */}
        <div className="relative mb-5">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c6b54]" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar café, capuchino, dulces, postres..."
            className="w-full rounded-2xl border border-[#dcccb8] bg-white py-3 pl-11 pr-4 text-sm text-[#1a0f0a] placeholder-[#9c826e] outline-none shadow-sm focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/20"
          />
        </div>

        {/* Categorías */}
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

      {/* Grid de Productos */}
      <main className="mx-auto max-w-6xl px-4 pb-24">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl bg-[#e9ddd0]"
              />
            ))}
          </div>
        ) : productosFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-[#e0d2c1] bg-white p-12 text-center shadow-sm">
            <Coffee className="mx-auto mb-3 h-12 w-12 text-[#b08d6c]" />
            <h3 className="text-lg font-black text-[#1a0f0a]">
              No hay productos disponibles para domicilio
            </h3>
            <p className="mt-1 text-sm text-[#6b4d3a]">
              Intenta con otra búsqueda o consulta nuestra carta general en el menú QR.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {productosFiltrados.map((prod) => {
              const enCarrito = carrito.find((i) => i.id === prod.id);
              return (
                <article
                  key={prod.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#e4d6c5] bg-white shadow-sm transition hover:shadow-md hover:border-[#d4af37]/60 group"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#efe4d6] relative">
                    {prod.imagen_url ? (
                      <img
                        src={prod.imagen_url}
                        alt={prod.nombre}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#b89b7e]">
                        <Coffee className="h-12 w-12" />
                      </div>
                    )}
                    <span className="absolute top-3 right-3 rounded-full bg-[#120906]/80 backdrop-blur-sm px-3 py-1 text-xs font-black text-[#d4af37] border border-[#d4af37]/40 shadow">
                      {formatearPrecio(prod.precio)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-black text-[#1a0f0a]">
                        {prod.nombre}
                      </h3>
                    </div>

                    {prod.descripcion && (
                      <p className="mt-1.5 line-clamp-2 flex-1 text-xs text-[#5c4033] leading-relaxed">
                        {prod.descripcion}
                      </p>
                    )}

                    <div className="mt-5">
                      {enCarrito ? (
                        <div className="flex items-center justify-between rounded-xl bg-[#120906] p-1.5 text-[#f6efe6] border border-[#d4af37]/40">
                          <button
                            onClick={() => cambiarCantidad(prod.id, -1)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2b1810] hover:bg-[#3d2319] transition"
                          >
                            <Minus className="h-4 w-4 text-[#d4af37]" />
                          </button>
                          <span className="text-xs font-black tracking-wide text-white">
                            {enCarrito.cantidad} en pedido
                          </span>
                          <button
                            onClick={() => cambiarCantidad(prod.id, 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d4af37] text-[#120906] hover:bg-[#e5c558] transition font-bold"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => agregarAlCarrito(prod)}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#120906] py-3 text-xs font-bold text-[#f6efe6] transition hover:bg-[#2b1810] border border-[#3f271b]"
                        >
                          <Plus className="h-4 w-4 text-[#d4af37]" />
                          Agregar al pedido
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Drawer del Carrito */}
      {carritoAbierto && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-[#f6efe6] shadow-2xl border-l border-[#dcccb8]">
            <div className="flex items-center justify-between border-b border-[#3f271b] bg-[#120906] px-5 py-4 text-[#f6efe6]">
              <h3 className="flex items-center gap-2 text-base font-black">
                <ShoppingBag className="h-5 w-5 text-[#d4af37]" />
                Tu pedido en CaféAfro ({cantidadTotal})
              </h3>
              <button
                onClick={() => setCarritoAbierto(false)}
                className="rounded-xl p-1.5 hover:bg-[#2b1810] text-[#f6efe6] transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {carrito.length === 0 ? (
                <div className="py-20 text-center text-[#6b4d3a]">
                  <ShoppingBag className="mx-auto mb-3 h-12 w-12 opacity-30 text-[#d4af37]" />
                  <p className="text-sm font-semibold">Tu carrito está vacío.</p>
                  <p className="text-xs text-[#8c6b54] mt-1">Agrega deliciosos cafés y productos para continuar.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {carrito.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#e2d4c3] bg-white p-3.5 shadow-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#1a0f0a]">
                          {item.nombre}
                        </p>
                        <p className="text-xs font-black text-[#8a511a]">
                          {formatearPrecio(item.precio * item.cantidad)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => cambiarCantidad(item.id, -1)}
                          className="rounded-lg bg-[#efe4d6] p-1.5 text-[#1a0f0a] hover:bg-[#e2d2be] transition"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-black">
                          {item.cantidad}
                        </span>
                        <button
                          onClick={() => cambiarCantidad(item.id, 1)}
                          className="rounded-lg bg-[#efe4d6] p-1.5 text-[#1a0f0a] hover:bg-[#e2d2be] transition"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => eliminarItem(item.id)}
                          className="ml-1 rounded-lg p-1.5 text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {carrito.length > 0 && (
              <form
                onSubmit={enviarPorWhatsApp}
                className="border-t border-[#e0d2c1] bg-white p-5 shadow-lg space-y-4"
              >
                <div className="space-y-2.5">
                  <h4 className="text-xs font-black text-[#120906] uppercase tracking-wider">Datos para el domicilio</h4>
                  <input
                    type="text"
                    required
                    value={nombreCliente}
                    onChange={(e) => setNombreCliente(e.target.value)}
                    placeholder="Tu nombre completo"
                    className="w-full rounded-xl border border-[#dcccb8] bg-[#faf5ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37] focus:bg-white transition"
                  />
                  <input
                    type="text"
                    required
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    placeholder="Dirección exacta de entrega"
                    className="w-full rounded-xl border border-[#dcccb8] bg-[#faf5ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37] focus:bg-white transition"
                  />
                  <input
                    type="text"
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    placeholder="Notas (ej. poco azúcar, timbre dañado...)"
                    className="w-full rounded-xl border border-[#dcccb8] bg-[#faf5ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37] focus:bg-white transition"
                  />
                </div>

                <div className="space-y-1.5 border-t border-[#f0e6da] pt-3 text-sm">
                  <div className="flex items-center justify-between text-[#5c4033]">
                    <span>Subtotal productos:</span>
                    <span className="font-bold">{formatearPrecio(totalBase)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#5c4033]">
                    <span>Costo de domicilio:</span>
                    <span className="font-bold">{formatearPrecio(costoEnvio)}</span>
                  </div>
                  <div className="flex items-center justify-between text-base font-black text-[#1a0f0a] pt-2 border-t border-[#f0e6da]">
                    <span>Total a pagar:</span>
                    <span className="text-[#8a511a] text-lg">{formatearPrecio(totalFinal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={enviandoPedido}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-black text-white transition hover:bg-emerald-700 shadow-md disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {enviandoPedido ? 'Enviando pedido...' : 'Enviar pedido por WhatsApp'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
