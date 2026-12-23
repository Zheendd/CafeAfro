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
  MapPin,
  Phone,
  User,
  CheckCircle,
  Settings,
} from 'lucide-react';
import {
  obtenerProductosDomicilio,
  obtenerCategorias,
  obtenerConfiguracion,
  crearPedido,
} from '../lib/neon';
import logo from '../assets/logo.png';

export default function Domicilio() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [config, setConfig] = useState({ whatsapp: '5350000000', tasa_usd: 1, precio_domicilio: 0 });
  const [loading, setLoading] = useState(true);

  const [categoriaActiva, setCategoriaActiva] = useState('todas');
  const [busqueda, setBusqueda] = useState('');
  const [moneda, setMoneda] = useState('CUP');

  // Carrito
  const [carrito, setCarrito] = useState(() => {
    try {
      const guardado = localStorage.getItem('cafeafro_carrito');
      return guardado ? JSON.parse(guardado) : [];
    } catch {
      return [];
    }
  });
  const [carritoAbierto, setCarritoAbierto] = useState(false);

  // Formulario pedido
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [clienteDireccion, setClienteDireccion] = useState('');
  const [clienteNota, setClienteNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [pedidoExitoso, setPedidoExitoso] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('cafeafro_carrito', JSON.stringify(carrito));
    } catch (e) {
      console.error('Error guardando carrito:', e);
    }
  }, [carrito]);

  async function cargarDatos() {
    setLoading(true);
    try {
      const [prodData, catData, confData] = await Promise.all([
        obtenerProductosDomicilio(),
        obtenerCategorias(),
        obtenerConfiguracion(),
      ]);

      if (prodData) setProductos(prodData);
      if (catData) setCategorias(catData);
      if (confData) setConfig(confData);
    } catch (err) {
      console.error('Error cargando datos de domicilio:', err);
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
      const coincideCat =
        categoriaActiva === 'todas' || p.categoria_id === categoriaActiva;
      const coincideTexto =
        p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        (p.descripcion || '').toLowerCase().includes(busqueda.toLowerCase());
      return coincideCat && coincideTexto;
    });
  }, [productos, categoriaActiva, busqueda]);

  const agregarAlCarrito = (prod) => {
    setCarrito((prev) => {
      const existe = prev.find((i) => i.id === prod.id);
      if (existe) {
        return prev.map((i) =>
          i.id === prod.id ? { ...i, cantidad: i.cantidad + 1 } : i
        );
      }
      return [...prev, { ...prod, cantidad: 1 }];
    });
  };

  const cambiarCantidad = (id, delta) => {
    setCarrito((prev) =>
      prev
        .map((i) => {
          if (i.id === id) {
            const nueva = i.cantidad + delta;
            return nueva > 0 ? { ...i, cantidad: nueva } : null;
          }
          return i;
        })
        .filter(Boolean)
    );
  };

  const eliminarDelCarrito = (id) => {
    setCarrito((prev) => prev.filter((i) => i.id !== id));
  };

  const subtotalCarrito = useMemo(() => {
    return carrito.reduce(
      (sum, item) => sum + (Number(item.precio) || 0) * item.cantidad,
      0
    );
  }, [carrito]);

  const costoDomicilio = Number(config.precio_domicilio) || 0;
  const totalFinal = subtotalCarrito + (carrito.length > 0 ? costoDomicilio : 0);
  const cantidadTotal = carrito.reduce((sum, item) => sum + item.cantidad, 0);

  const enviarPedidoWhatsApp = async (e) => {
    e.preventDefault();
    if (carrito.length === 0 || enviando) return;

    setEnviando(true);
    try {
      const payloadPedido = {
        cliente_nombre: clienteNombre.trim(),
        cliente_telefono: clienteTelefono.trim(),
        cliente_direccion: clienteDireccion.trim(),
        productos: carrito.map((i) => ({
          id: i.id,
          nombre: i.nombre,
          precio: i.precio,
          cantidad: i.cantidad,
        })),
        total: totalFinal,
        estado: 'pendiente',
        nota: clienteNota.trim() || null,
      };

      await crearPedido(payloadPedido);

      // Crear mensaje de WhatsApp
      let msj = `☕ *NUEVO PEDIDO A DOMICILIO - CAFÉ AFRO*\n\n`;
      msj += `👤 *Cliente:* ${clienteNombre.trim()}\n`;
      msj += `📞 *Teléfono:* ${clienteTelefono.trim()}\n`;
      msj += `📍 *Dirección:* ${clienteDireccion.trim()}\n`;
      if (clienteNota.trim()) {
        msj += `📝 *Nota:* ${clienteNota.trim()}\n`;
      }
      msj += `\n🛒 *Detalle del pedido:*\n`;

      carrito.forEach((item) => {
        msj += `• ${item.cantidad}x ${item.nombre} - ${formatearPrecio(
          item.precio * item.cantidad
        )}\n`;
      });

      if (costoDomicilio > 0) {
        msj += `\n🛵 *Costo de envío:* ${formatearPrecio(costoDomicilio)}`;
      }

      msj += `\n💰 *TOTAL A PAGAR:* ${formatearPrecio(totalFinal)}\n\n`;
      msj += `¡Gracias por elegir Café Afro!`;

      const numWsp = (config.whatsapp || '5350000000').replace(/\D/g, '');
      const url = `https://wa.me/${numWsp}?text=${encodeURIComponent(msj)}`;

      setCarrito([]);
      setPedidoExitoso(true);
      setCarritoAbierto(false);

      window.open(url, '_blank');
    } catch (err) {
      console.error('Error guardando pedido:', err);
      alert('Ocurrió un error al registrar tu pedido. Por favor intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6efe6] text-[#1a0f0a]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#3f271b] bg-[#120906] text-[#f6efe6] shadow-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="h-9 w-9 sm:h-11 sm:w-11 overflow-hidden rounded-full border-2 border-[#d4af37] bg-[#1a0f0a] shadow-md flex items-center justify-center shrink-0">
              <img src={logo} alt="CaféAfro Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-wider text-white flex items-center gap-1.5">
                Café<span className="text-[#d4af37]">Afro</span>
              </h1>
              <p className="flex items-center gap-1 text-[10px] sm:text-[11px] text-[#e5c558]">
                <Sparkles className="h-3 w-3 text-[#d4af37]" />
                Servicio a Domicilio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              onClick={() => setMoneda(moneda === 'CUP' ? 'USD' : 'CUP')}
              className="rounded-xl border border-[#d4af37]/60 bg-[#24130c] px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-bold text-[#f6efe6] transition hover:bg-[#341b12]"
            >
              {moneda}
            </button>

            <Link
              to="/menu"
              className="flex items-center gap-1 rounded-xl bg-[#24130c] border border-[#3f271b] px-2 py-1 sm:px-3 sm:py-1.5 text-xs font-semibold text-[#f6efe6] transition hover:bg-[#341b12]"
              title="Menú QR"
            >
              <QrCode className="h-3.5 w-3.5 text-[#d4af37]" />
              <span className="hidden sm:inline">Menú QR</span>
            </Link>

            <Link
              to="/admin"
              className="flex items-center gap-1 rounded-xl bg-[#24130c] border border-[#3f271b] p-1.5 sm:px-3 sm:py-1.5 text-xs font-semibold text-[#f6efe6] transition hover:bg-[#341b12]"
              title="Panel de Administración"
            >
              <Settings className="h-3.5 w-3.5 text-[#d4af37]" />
            </Link>

            <button
              onClick={() => setCarritoAbierto(true)}
              className="relative flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#c98a4b] px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-xs font-black text-[#120906] shadow transition hover:brightness-110"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Carrito</span>
              {cantidadTotal > 0 && (
                <span className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-[#120906] text-[9px] sm:text-[10px] font-black text-[#d4af37]">
                  {cantidadTotal}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Búsqueda & Categorías */}
        <div className="border-t border-[#24130c] bg-[#1a0f0a] px-4 py-3">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a88a6d]" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar café, refresco, postre..."
                className="w-full rounded-xl border border-[#3f271b] bg-[#24130c] pl-10 pr-4 py-2 text-xs text-[#f6efe6] placeholder-[#8a6e55] outline-none focus:border-[#d4af37]"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
              <button
                onClick={() => setCategoriaActiva('todas')}
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  categoriaActiva === 'todas'
                    ? 'bg-[#d4af37] text-[#120906]'
                    : 'bg-[#24130c] text-[#e5c558] hover:bg-[#341b12]'
                }`}
              >
                Todas
              </button>
              {categorias.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoriaActiva(cat.id)}
                  className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    categoriaActiva === cat.id
                      ? 'bg-[#d4af37] text-[#120906]'
                      : 'bg-[#24130c] text-[#e5c558] hover:bg-[#341b12]'
                  }`}
                >
                  {cat.nombre}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Grid de Productos */}
      <main className="mx-auto max-w-6xl px-4 py-8 pb-32">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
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

      {/* Botón flotante inferior */}
      {cantidadTotal > 0 && !carritoAbierto && (
        <div className="fixed bottom-6 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none">
          <button
            onClick={() => setCarritoAbierto(true)}
            className="pointer-events-auto flex items-center justify-between gap-4 rounded-2xl bg-[#120906] border-2 border-[#d4af37] px-6 py-4 text-[#f6efe6] shadow-2xl transition hover:bg-[#24130c] hover:scale-105"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d4af37] text-[#120906] font-black">
                {cantidadTotal}
              </div>
              <div className="text-left">
                <p className="text-xs text-[#d4af37] font-bold uppercase tracking-wider">Tu pedido en Café Afro</p>
                <p className="text-base font-black text-white">{formatearPrecio(totalFinal)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#c98a4b] px-4 py-2.5 text-sm font-black text-[#120906] shadow">
              <ShoppingBag className="h-4 w-4" />
              <span>Hacer pedido</span>
            </div>
          </button>
        </div>
      )}

      {/* Drawer del Carrito */}
      {carritoAbierto && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-[#f6efe6] shadow-2xl">
            {/* Header Drawer */}
            <div className="flex items-center justify-between border-b border-[#e4d6c5] bg-[#120906] px-5 py-4 text-[#f6efe6]">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#d4af37]" />
                <h2 className="text-base font-black tracking-wide text-white">Tu Pedido a Domicilio</h2>
              </div>
              <button
                onClick={() => setCarritoAbierto(false)}
                className="rounded-lg p-1 text-[#e5c558] hover:bg-[#24130c]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Contenido Drawer */}
            <div className="flex-1 overflow-y-auto p-5">
              {carrito.length === 0 ? (
                <div className="py-12 text-center text-[#6b4d3a]">
                  <ShoppingBag className="mx-auto mb-3 h-12 w-12 text-[#b08d6c]" />
                  <p className="font-bold">Tu carrito está vacío</p>
                  <p className="mt-1 text-xs text-[#8a6e55]">Agrega productos para realizar tu pedido.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Lista de Items */}
                  <div className="space-y-3">
                    {carrito.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#e4d6c5] bg-white p-3 shadow-xs"
                      >
                        <div className="flex-1">
                          <h4 className="text-xs font-black text-[#1a0f0a]">{item.nombre}</h4>
                          <p className="text-xs font-bold text-[#8a511a]">
                            {formatearPrecio(item.precio * item.cantidad)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center rounded-lg border border-[#e4d6c5] bg-[#f6efe6]">
                            <button
                              onClick={() => cambiarCantidad(item.id, -1)}
                              className="px-2 py-1 text-xs font-bold hover:bg-[#e9ddd0]"
                            >
                              -
                            </button>
                            <span className="px-2 text-xs font-black">{item.cantidad}</span>
                            <button
                              onClick={() => cambiarCantidad(item.id, 1)}
                              className="px-2 py-1 text-xs font-bold hover:bg-[#e9ddd0]"
                            >
                              +
                            </button>
                          </div>
                          <button
                            onClick={() => eliminarDelCarrito(item.id)}
                            className="text-red-600 hover:text-red-800 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Formulario Cliente */}
                  <form id="form-pedido" onSubmit={enviarPedidoWhatsApp} className="mt-6 space-y-3 rounded-2xl border border-[#e4d6c5] bg-white p-4">
                    <h3 className="text-xs font-black uppercase text-[#8a511a] tracking-wider">Datos para la entrega</h3>

                    <div className="space-y-2.5">
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a6e55]" />
                        <input
                          type="text"
                          required
                          value={clienteNombre}
                          onChange={(e) => setClienteNombre(e.target.value)}
                          placeholder="Tu nombre completo"
                          className="w-full rounded-xl border border-[#dcccb8] bg-[#fdfbf7] pl-9 pr-3 py-2 text-xs text-[#1a0f0a] outline-none focus:border-[#d4af37]"
                        />
                      </div>

                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a6e55]" />
                        <input
                          type="tel"
                          required
                          value={clienteTelefono}
                          onChange={(e) => setClienteTelefono(e.target.value)}
                          placeholder="Número de teléfono"
                          className="w-full rounded-xl border border-[#dcccb8] bg-[#fdfbf7] pl-9 pr-3 py-2 text-xs text-[#1a0f0a] outline-none focus:border-[#d4af37]"
                        />
                      </div>

                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a6e55]" />
                        <input
                          type="text"
                          required
                          value={clienteDireccion}
                          onChange={(e) => setClienteDireccion(e.target.value)}
                          placeholder="Dirección exacta de entrega"
                          className="w-full rounded-xl border border-[#dcccb8] bg-[#fdfbf7] pl-9 pr-3 py-2 text-xs text-[#1a0f0a] outline-none focus:border-[#d4af37]"
                        />
                      </div>

                      <textarea
                        rows={2}
                        value={clienteNota}
                        onChange={(e) => setClienteNota(e.target.value)}
                        placeholder="Indicaciones especiales o notas para la preparación..."
                        className="w-full rounded-xl border border-[#dcccb8] bg-[#fdfbf7] p-3 text-xs text-[#1a0f0a] outline-none focus:border-[#d4af37]"
                      />
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Footer Drawer con desglose y botón */}
            {carrito.length > 0 && (
              <div className="border-t border-[#e4d6c5] bg-white p-5 shadow-lg">
                <div className="mb-4 space-y-1.5 text-xs text-[#5c4033]">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="font-bold">{formatearPrecio(subtotalCarrito)}</span>
                  </div>
                  {costoDomicilio > 0 && (
                    <div className="flex justify-between">
                      <span>Costo de envío domicilio:</span>
                      <span className="font-bold">{formatearPrecio(costoDomicilio)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#f0e6da] pt-2 text-sm font-black text-[#1a0f0a]">
                    <span>Total a pagar:</span>
                    <span className="text-[#8a511a]">{formatearPrecio(totalFinal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  form="form-pedido"
                  disabled={enviando}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#120906] py-3.5 text-xs font-black text-[#f6efe6] border border-[#d4af37]/40 shadow transition hover:bg-[#2b1810]"
                >
                  <Send className="h-4 w-4 text-[#d4af37]" />
                  {enviando ? 'Enviando pedido...' : 'Confirmar y Enviar por WhatsApp'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
