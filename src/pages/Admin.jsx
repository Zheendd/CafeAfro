import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Coffee,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Download,
  QrCode,
  Settings,
  Tag,
  Save,
  X,
  ExternalLink,
  ClipboardList,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import logo from '../assets/logo.png';

const PRODUCTO_VACIO = {
  nombre: '',
  descripcion: '',
  precio: '',
  categoria_id: '',
  imagen_url: '',
  activo_hoy: true,
  disponible_domicilio: false,
};

const ESTADOS_PEDIDO = [
  { id: 'pendiente', label: 'Pendiente', color: 'bg-amber-100 text-amber-800' },
  { id: 'en_camino', label: 'En camino', color: 'bg-blue-100 text-blue-800' },
  { id: 'entregado', label: 'Entregado', color: 'bg-emerald-100 text-emerald-800' },
  { id: 'cancelado', label: 'Cancelado', color: 'bg-red-100 text-red-700' },
];

export default function Admin() {
  const [sesion, setSesion] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState('productos'); // productos | pedidos | categorias | qr | config
  const [productos, setProductos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [config, setConfig] = useState({ whatsapp: '5350000000', tasa_usd: 1, precio_domicilio: 0 });
  const [loadingData, setLoadingData] = useState(false);
  const [aviso, setAviso] = useState('');

  // Modal / formulario producto
  const [editandoId, setEditandoId] = useState(null);
  const [formProd, setFormProd] = useState(PRODUCTO_VACIO);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [guardandoProd, setGuardandoProd] = useState(false);
  const bloqueandoEnvioRef = useRef(false);

  // Categorías
  const [nuevaCatNombre, setNuevaCatNombre] = useState('');
  const [nuevaCatOrden, setNuevaCatOrden] = useState(0);

  // QR
  const qrCanvasRef = useRef(null);
  const urlMenuQR =
    typeof window !== 'undefined' ? `${window.location.origin}/menu` : '/menu';

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session ?? null);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSesion(session ?? null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (sesion) {
      cargarTodo();
    }
  }, [sesion]);

  function mostrarAviso(texto) {
    setAviso(texto);
    setTimeout(() => setAviso(''), 3500);
  }

  async function cargarTodo() {
    setLoadingData(true);
    try {
      const [prodRes, catRes, confRes, pedRes] = await Promise.all([
        supabase
          .from('afro_productos')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('afro_categorias')
          .select('*')
          .order('orden', { ascending: true }),
        supabase.from('afro_configuracion').select('*').eq('id', 1).single(),
        supabase
          .from('afro_pedidos')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

      if (prodRes.data) setProductos(prodRes.data);
      if (catRes.data) setCategorias(catRes.data);
      if (pedRes.data) setPedidos(pedRes.data);
      if (confRes.data) {
        setConfig({
          whatsapp: confRes.data.whatsapp ?? '5350000000',
          tasa_usd: confRes.data.tasa_usd ?? 1,
          precio_domicilio: confRes.data.precio_domicilio ?? 0,
        });
      }
    } catch (err) {
      console.error('Error cargando panel admin:', err);
    } finally {
      setLoadingData(false);
    }
  }

  async function iniciarSesion(e) {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setAuthError('Credenciales inválidas o usuario sin acceso.');
    }
  }

  async function cerrarSesion() {
    await supabase.auth.signOut();
  }

  async function toggleSwitch(producto, campo) {
    const nuevoValor = !producto[campo];

    setProductos((prev) =>
      prev.map((p) => (p.id === producto.id ? { ...p, [campo]: nuevoValor } : p))
    );

    const { error } = await supabase
      .from('afro_productos')
      .update({ [campo]: nuevoValor })
      .eq('id', producto.id);

    if (error) {
      setProductos((prev) =>
        prev.map((p) =>
          p.id === producto.id ? { ...p, [campo]: !nuevoValor } : p
        )
      );
      mostrarAviso('Error al actualizar el interruptor.');
    } else {
      mostrarAviso('Disponibilidad actualizada.');
    }
  }

  function prepararNuevoProducto() {
    setEditandoId(null);
    setFormProd({
      ...PRODUCTO_VACIO,
      categoria_id: categorias[0]?.id ?? '',
    });
  }

  function prepararEditarProducto(prod) {
    setEditandoId(prod.id);
    setFormProd({
      nombre: prod.nombre ?? '',
      descripcion: prod.descripcion ?? '',
      precio: prod.precio ?? '',
      categoria_id: prod.categoria_id ?? '',
      imagen_url: prod.imagen_url ?? '',
      activo_hoy: Boolean(prod.activo_hoy),
      disponible_domicilio: Boolean(prod.disponible_domicilio),
    });
  }

  async function subirImagen(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    setSubiendoFoto(true);
    try {
      const ext = archivo.name.split('.').pop() || 'jpg';
      const ruta = `items/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('afro_productos')
        .upload(ruta, archivo, { upsert: false });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('afro_productos')
        .getPublicUrl(ruta);

      setFormProd((prev) => ({ ...prev, imagen_url: data.publicUrl }));
      mostrarAviso('Foto subida correctamente.');
    } catch (err) {
      console.error('Error subiendo imagen:', err);
      mostrarAviso('No se pudo subir la imagen.');
    } finally {
      setSubiendoFoto(false);
    }
  }

  async function guardarProducto(e) {
    e.preventDefault();

    if (bloqueandoEnvioRef.current || guardandoProd) return;

    const nombreLimpio = formProd.nombre.trim();
    if (!nombreLimpio) return;

    if (!editandoId) {
      const yaExiste = productos.some(
        (p) => p.nombre.trim().toLowerCase() === nombreLimpio.toLowerCase()
      );
      if (yaExiste) {
        const confirmar = window.confirm(
          `Ya existe un producto llamado "${nombreLimpio}". ¿Seguro que quieres crear otra copia?`
        );
        if (!confirmar) return;
      }
    }

    bloqueandoEnvioRef.current = true;
    setGuardandoProd(true);

    const payload = {
      nombre: nombreLimpio,
      descripcion: formProd.descripcion.trim() || null,
      precio: Number(formProd.precio) || 0,
      categoria_id: formProd.categoria_id || null,
      imagen_url: formProd.imagen_url.trim() || null,
      activo_hoy: Boolean(formProd.activo_hoy),
      disponible_domicilio: Boolean(formProd.disponible_domicilio),
    };

    try {
      if (editandoId) {
        const { data, error } = await supabase
          .from('afro_productos')
          .update(payload)
          .eq('id', editandoId)
          .select()
          .single();
        if (error) throw error;
        setProductos((prev) =>
          prev.map((p) => (p.id === editandoId ? data : p))
        );
        mostrarAviso('Producto actualizado.');
      } else {
        const { data, error } = await supabase
          .from('afro_productos')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        setProductos((prev) => [data, ...prev]);
        mostrarAviso('Producto creado.');
      }
      setEditandoId(null);
      setFormProd(PRODUCTO_VACIO);
    } catch (err) {
      console.error('Error guardando producto:', err);
      mostrarAviso('Error al guardar el producto.');
    } finally {
      setGuardandoProd(false);
      bloqueandoEnvioRef.current = false;
    }
  }

  async function eliminarProducto(id) {
    if (!window.confirm('¿Eliminar este producto de CaféAfro?')) return;
    const { error } = await supabase
      .from('afro_productos')
      .delete()
      .eq('id', id);
    if (!error) {
      setProductos((prev) => prev.filter((p) => p.id !== id));
      mostrarAviso('Producto eliminado.');
    }
  }

  async function cambiarEstadoPedido(pedidoId, nuevoEstado) {
    setPedidos((prev) =>
      prev.map((p) => (p.id === pedidoId ? { ...p, estado: nuevoEstado } : p))
    );
    const { error } = await supabase
      .from('afro_pedidos')
      .update({ estado: nuevoEstado })
      .eq('id', pedidoId);
    if (error) {
      mostrarAviso('Error actualizando estado del pedido.');
      cargarTodo();
    } else {
      mostrarAviso('Estado del pedido actualizado.');
    }
  }

  async function eliminarPedido(pedidoId) {
    if (!window.confirm('¿Eliminar este registro de pedido?')) return;
    const { error } = await supabase
      .from('afro_pedidos')
      .delete()
      .eq('id', pedidoId);
    if (!error) {
      setPedidos((prev) => prev.filter((p) => p.id !== pedidoId));
      mostrarAviso('Pedido eliminado.');
    }
  }

  async function crearCategoria(e) {
    e.preventDefault();
    if (!nuevaCatNombre.trim()) return;
    const { data, error } = await supabase
      .from('afro_categorias')
      .insert({
        nombre: nuevaCatNombre.trim(),
        orden: Number(nuevaCatOrden) || 0,
      })
      .select()
      .single();

    if (!error && data) {
      setCategorias((prev) =>
        [...prev, data].sort((a, b) => a.orden - b.orden)
      );
      setNuevaCatNombre('');
      setNuevaCatOrden(0);
      mostrarAviso('Categoría añadida.');
    }
  }

  async function eliminarCategoria(id) {
    if (!window.confirm('¿Eliminar esta categoría?')) return;
    const { error } = await supabase
      .from('afro_categorias')
      .delete()
      .eq('id', id);
    if (!error) {
      setCategorias((prev) => prev.filter((c) => c.id !== id));
      mostrarAviso('Categoría eliminada.');
    }
  }

  async function guardarConfig(e) {
    e.preventDefault();
    const { error } = await supabase
      .from('afro_configuracion')
      .upsert({
        id: 1,
        whatsapp: config.whatsapp.replace(/\D/g, ''),
        tasa_usd: Number(config.tasa_usd) || 1,
        precio_domicilio: Number(config.precio_domicilio) || 0,
      });

    if (!error) {
      mostrarAviso('Configuración guardada.');
    } else {
      mostrarAviso('Error al guardar configuración.');
    }
  }

  function descargarQR() {
    const canvas = qrCanvasRef.current?.querySelector('canvas');
    if (!canvas) return;
    const enlace = document.createElement('a');
    enlace.download = 'cafeafro-menu-qr.png';
    enlace.href = canvas.toDataURL('image/png');
    enlace.click();
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#120906] text-[#d4af37] font-bold">
        Cargando sesión...
      </div>
    );
  }

  if (!sesion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#120906] p-4">
        <form
          onSubmit={iniciarSesion}
          className="w-full max-w-sm rounded-2xl border border-[#3f271b] bg-[#f6efe6] p-6 text-[#1a0f0a] shadow-2xl"
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#d4af37] bg-[#120906] text-[#d4af37] overflow-hidden shadow">
              <img src={logo} alt="Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-base font-black tracking-wide">Café<span className="text-[#d4af37]">Afro</span> Admin</h1>
              <p className="text-xs text-[#6b4d3a]">Panel de Gestión Exclusivo</p>
            </div>
          </div>

          <div className="space-y-3.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Correo del administrador"
              className="w-full rounded-xl border border-[#d6c5b1] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña"
              className="w-full rounded-xl border border-[#d6c5b1] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
            />
          </div>

          {authError && (
            <p className="mt-3 text-xs font-bold text-red-600">
              {authError}
            </p>
          )}

          <button
            type="submit"
            className="mt-5 w-full rounded-xl bg-[#120906] py-3 text-sm font-black text-[#f6efe6] transition hover:bg-[#2b1810] border border-[#d4af37]/40 shadow-md"
          >
            Entrar al panel
          </button>
        </form>
      </div>
    );
  }

  const nombreCategoria = (id) =>
    categorias.find((c) => c.id === id)?.nombre || 'Sin categoría';

  const pedidosPendientes = pedidos.filter((p) => p.estado === 'pendiente').length;

  return (
    <div className="min-h-screen bg-[#f6efe6] text-[#1a0f0a]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#3f271b] bg-[#120906] text-[#f6efe6]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 overflow-hidden rounded-full border-2 border-[#d4af37] bg-[#1a0f0a] shadow flex items-center justify-center">
              <img src={logo} alt="Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-base font-black tracking-wide text-white">
                Café<span className="text-[#d4af37]">Afro</span> Admin
              </h1>
              <p className="text-[11px] text-[#e5c558]">{sesion.user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="rounded-xl bg-[#24130c] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#341b12] border border-[#3f271b] text-white"
            >
              Domicilio
            </Link>
            <Link
              to="/menu"
              className="rounded-xl bg-[#24130c] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#341b12] border border-[#3f271b] text-white"
            >
              Menú QR
            </Link>
            <button
              onClick={cerrarSesion}
              className="flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-700 shadow"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {aviso && (
          <div className="mb-5 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-xs flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            {aviso}
          </div>
        )}

        {/* Pestañas */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: 'productos', label: 'Productos & Switches', icon: Coffee },
            {
              id: 'pedidos',
              label:
                pedidosPendientes > 0
                  ? `Pedidos (${pedidosPendientes})`
                  : 'Pedidos',
              icon: ClipboardList,
            },
            { id: 'categorias', label: 'Categorías', icon: Tag },
            { id: 'qr', label: 'Código QR Menú', icon: QrCode },
            { id: 'config', label: 'WhatsApp & Tasa', icon: Settings },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black transition shadow-xs ${
                tab === id
                  ? 'bg-[#120906] text-[#f6efe6] border border-[#d4af37]'
                  : 'bg-white text-[#4d3324] border border-[#e2d4c3] hover:bg-[#faf5ef]'
              }`}
            >
              <Icon className={`h-4 w-4 ${tab === id ? 'text-[#d4af37]' : ''}`} />
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: PRODUCTOS */}
        {tab === 'productos' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Formulario Alta / Edición */}
            <form
              onSubmit={guardarProducto}
              className="h-fit rounded-2xl border border-[#e2d4c3] bg-white p-5 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-black text-[#1a0f0a]">
                  {editandoId ? 'Editar producto' : 'Nuevo producto'}
                </h2>
                {editandoId && (
                  <button
                    type="button"
                    onClick={prepararNuevoProducto}
                    className="rounded-lg p-1.5 text-[#6b4d3a] hover:bg-[#f3e9dc]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="space-y-3.5">
                <input
                  type="text"
                  required
                  value={formProd.nombre}
                  onChange={(e) =>
                    setFormProd((p) => ({ ...p, nombre: e.target.value }))
                  }
                  placeholder="Nombre (ej. Café Afro Especial)"
                  className="w-full rounded-xl border border-[#dcccb8] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
                />

                <textarea
                  rows={2}
                  value={formProd.descripcion}
                  onChange={(e) =>
                    setFormProd((p) => ({ ...p, descripcion: e.target.value }))
                  }
                  placeholder="Descripción breve..."
                  className="w-full rounded-xl border border-[#dcccb8] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formProd.precio}
                    onChange={(e) =>
                      setFormProd((p) => ({ ...p, precio: e.target.value }))
                    }
                    placeholder="Precio (CUP)"
                    className="w-full rounded-xl border border-[#dcccb8] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
                  />

                  <select
                    value={formProd.categoria_id}
                    onChange={(e) =>
                      setFormProd((p) => ({
                        ...p,
                        categoria_id: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#dcccb8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#d4af37]"
                  >
                    <option value="">Sin categoría</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Foto */}
                <div className="rounded-xl border border-dashed border-[#cbb8a1] bg-[#faf5ef] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs font-black text-[#1a0f0a]">
                      <Upload className="h-4 w-4 text-[#d4af37]" />
                      {subiendoFoto ? 'Subiendo...' : 'Subir foto'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={subirImagen}
                        className="hidden"
                      />
                    </label>
                    {formProd.imagen_url && (
                      <img
                        src={formProd.imagen_url}
                        alt="Vista previa"
                        className="h-10 w-10 rounded-lg object-cover border border-[#d4af37]"
                      />
                    )}
                  </div>
                  <input
                    type="url"
                    value={formProd.imagen_url}
                    onChange={(e) =>
                      setFormProd((p) => ({ ...p, imagen_url: e.target.value }))
                    }
                    placeholder="O pega URL de imagen"
                    className="mt-2.5 w-full rounded-xl border border-[#e0d2c1] bg-white px-3 py-2 text-xs outline-none focus:border-[#d4af37]"
                  />
                </div>

                {/* Switches */}
                <label className="flex items-center justify-between rounded-xl bg-[#f6efe6] px-3.5 py-2.5 text-xs font-bold border border-[#e2d4c3]">
                  <span>En menú hoy (QR)</span>
                  <input
                    type="checkbox"
                    checked={formProd.activo_hoy}
                    onChange={(e) =>
                      setFormProd((p) => ({
                        ...p,
                        activo_hoy: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#120906]"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl bg-[#f6efe6] px-3.5 py-2.5 text-xs font-bold border border-[#e2d4c3]">
                  <span>Disponible a domicilio</span>
                  <input
                    type="checkbox"
                    checked={formProd.disponible_domicilio}
                    onChange={(e) =>
                      setFormProd((p) => ({
                        ...p,
                        disponible_domicilio: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#d4af37]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={guardandoProd || subiendoFoto}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#120906] py-3 text-sm font-black text-[#f6efe6] hover:bg-[#2b1810] disabled:cursor-not-allowed disabled:opacity-60 border border-[#d4af37]/40 shadow"
                >
                  <Save className="h-4 w-4 text-[#d4af37]" />
                  {guardandoProd
                    ? 'Guardando...'
                    : editandoId
                    ? 'Guardar cambios'
                    : 'Agregar producto'}
                </button>
              </div>
            </form>

            {/* Tabla / Lista con switches rápidos */}
            <div className="space-y-3.5 lg:col-span-2">
              {loadingData ? (
                <div className="rounded-2xl bg-white p-8 text-center text-sm">
                  Cargando productos...
                </div>
              ) : productos.length === 0 ? (
                <div className="rounded-2xl border border-[#e2d4c3] bg-white p-8 text-center text-sm text-[#6b4d3a]">
                  Aún no hay productos registrados.
                </div>
              ) : (
                productos.map((prod) => (
                  <div
                    key={prod.id}
                    className="flex flex-col justify-between gap-3.5 rounded-2xl border border-[#e2d4c3] bg-white p-4 shadow-sm sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#efe4d6] border border-[#e2d4c3]">
                        {prod.imagen_url ? (
                          <img
                            src={prod.imagen_url}
                            alt={prod.nombre}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#b08d6c]">
                            <Coffee className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-[#1a0f0a]">
                          {prod.nombre}
                        </h3>
                        <p className="text-xs text-[#6b4d3a]">
                          {nombreCategoria(prod.categoria_id)} ·{' '}
                          <span className="font-bold text-[#8a511a]">
                            {Number(prod.precio).toFixed(0)} CUP
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSwitch(prod, 'activo_hoy')}
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                          prod.activo_hoy
                            ? 'bg-[#120906] text-[#f6efe6] border border-[#d4af37]'
                            : 'bg-[#ebe2d7] text-[#7b6352]'
                        }`}
                      >
                        Menú hoy: {prod.activo_hoy ? 'ON' : 'OFF'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          toggleSwitch(prod, 'disponible_domicilio')
                        }
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                          prod.disponible_domicilio
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-[#ebe2d7] text-[#7b6352]'
                        }`}
                      >
                        Domicilio: {prod.disponible_domicilio ? 'ON' : 'OFF'}
                      </button>

                      <button
                        type="button"
                        onClick={() => prepararEditarProducto(prod)}
                        className="rounded-xl bg-[#f5ebe0] p-2 text-[#1a0f0a] hover:bg-[#ead8c3] transition border border-[#e2d4c3]"
                        title="Editar"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => eliminarProducto(prod.id)}
                        className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100 transition border border-red-200"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PEDIDOS A DOMICILIO */}
        {tab === 'pedidos' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-[#1a0f0a]">
                Registro de pedidos a domicilio
              </h2>
              <button
                onClick={cargarTodo}
                className="flex items-center gap-1.5 rounded-xl bg-white border border-[#e2d4c3] px-3.5 py-2 text-xs font-bold text-[#1a0f0a] hover:bg-[#faf5ef] shadow-xs"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#d4af37]" />
                Actualizar
              </button>
            </div>

            {pedidos.length === 0 ? (
              <div className="rounded-2xl border border-[#e2d4c3] bg-white p-12 text-center text-sm text-[#6b4d3a]">
                Todavía no hay pedidos registrados.
              </div>
            ) : (
              <div className="space-y-3.5">
                {pedidos.map((ped) => {
                  const infoEstado =
                    ESTADOS_PEDIDO.find((e) => e.id === ped.estado) ||
                    ESTADOS_PEDIDO[0];
                  const fecha = ped.created_at
                    ? new Date(ped.created_at).toLocaleString('es-ES', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })
                    : '';

                  return (
                    <div
                      key={ped.id}
                      className="rounded-2xl border border-[#e2d4c3] bg-white p-4.5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f0e6da] pb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-black text-[#1a0f0a]">
                              {ped.cliente_nombre}
                            </h3>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${infoEstado.color}`}
                            >
                              {infoEstado.label}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#5c4033]">
                            📍 {ped.cliente_direccion}
                          </p>
                          {ped.notas && (
                            <p className="mt-1 text-xs italic text-[#8c6b54]">
                              Nota: {ped.notas}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-[#9c826e]">
                            {fecha}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={ped.estado}
                            onChange={(e) =>
                              cambiarEstadoPedido(ped.id, e.target.value)
                            }
                            className="rounded-xl border border-[#dcccb8] bg-[#faf5ef] px-3 py-1.5 text-xs font-bold outline-none"
                          >
                            {ESTADOS_PEDIDO.map((est) => (
                              <option key={est.id} value={est.id}>
                                {est.label}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => eliminarPedido(ped.id)}
                            className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100 transition border border-red-200"
                            title="Eliminar pedido"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3.5 flex flex-wrap items-end justify-between gap-2">
                        <ul className="space-y-1 text-xs text-[#4d3324]">
                          {(Array.isArray(ped.items) ? ped.items : []).map(
                            (item, idx) => (
                              <li key={idx}>
                                • <strong>{item.cantidad}x</strong> {item.nombre}{' '}
                                ({Number(item.subtotal || 0).toFixed(0)} CUP)
                              </li>
                            )
                          )}
                        </ul>
                        <p className="text-sm font-black text-[#8a511a]">
                          Total: {Number(ped.total || 0).toFixed(0)} CUP
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CATEGORÍAS */}
        {tab === 'categorias' && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <form
              onSubmit={crearCategoria}
              className="h-fit rounded-2xl border border-[#e2d4c3] bg-white p-5 shadow-sm"
            >
              <h2 className="mb-3 text-base font-black text-[#1a0f0a]">Nueva categoría</h2>
              <div className="space-y-3.5">
                <input
                  type="text"
                  required
                  value={nuevaCatNombre}
                  onChange={(e) => setNuevaCatNombre(e.target.value)}
                  placeholder="Ej. Cafés de especialidad"
                  className="w-full rounded-xl border border-[#dcccb8] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
                />
                <input
                  type="number"
                  value={nuevaCatOrden}
                  onChange={(e) => setNuevaCatOrden(e.target.value)}
                  placeholder="Orden (0, 1, 2...)"
                  className="w-full rounded-xl border border-[#dcccb8] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
                />
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#120906] py-3 text-sm font-black text-[#f6efe6] hover:bg-[#2b1810] border border-[#d4af37]/40 shadow"
                >
                  <Plus className="h-4 w-4 text-[#d4af37]" />
                  Añadir categoría
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {categorias.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between rounded-xl border border-[#e2d4c3] bg-white px-4 py-3 shadow-xs"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1a0f0a]">{cat.nombre}</p>
                    <p className="text-xs text-[#7b5c47]">Orden: {cat.orden}</p>
                  </div>
                  <button
                    onClick={() => eliminarCategoria(cat.id)}
                    className="rounded-xl p-2 text-red-600 hover:bg-red-50 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: QR */}
        {tab === 'qr' && (
          <div className="mx-auto max-w-md rounded-2xl border border-[#e2d4c3] bg-white p-6 text-center shadow-sm">
            <h2 className="text-lg font-black text-[#1a0f0a]">Código QR del Menú del Día</h2>
            <p className="mt-1 text-xs text-[#6b4d3a]">
              Ideal para imprimir y colocar en las mesas de CaféAfro.
            </p>
            <a
              href={urlMenuQR}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#9a5f24] underline"
            >
              {urlMenuQR}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <div
              ref={qrCanvasRef}
              className="mx-auto my-6 flex w-fit items-center justify-center rounded-2xl border-2 border-[#d4af37] bg-[#faf5ef] p-5 shadow-inner"
            >
              <QRCodeCanvas
                value={urlMenuQR}
                size={220}
                bgColor="#faf5ef"
                fgColor="#120906"
                level="H"
              />
            </div>

            <button
              onClick={descargarQR}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#120906] py-3.5 text-sm font-black text-[#f6efe6] hover:bg-[#2b1810] border border-[#d4af37]/40 shadow"
            >
              <Download className="h-4 w-4 text-[#d4af37]" />
              Descargar QR (PNG)
            </button>
          </div>
        )}

        {/* TAB 5: CONFIG */}
        {tab === 'config' && (
          <form
            onSubmit={guardarConfig}
            className="mx-auto max-w-md rounded-2xl border border-[#e2d4c3] bg-white p-6 shadow-sm"
          >
            <h2 className="mb-4 text-lg font-black text-[#1a0f0a]">
              Configuración de CaféAfro
            </h2>
            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4d3324]">
                  WhatsApp (con código de país, sin +)
                </label>
                <input
                  type="text"
                  required
                  value={config.whatsapp}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, whatsapp: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#dcccb8] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#4d3324]">
                  Tasa de cambio (CUP por 1 USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={config.tasa_usd}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, tasa_usd: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#dcccb8] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#4d3324]">
                  Precio del Domicilio (CUP)
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={config.precio_domicilio}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, precio_domicilio: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#dcccb8] px-3.5 py-2.5 text-sm outline-none focus:border-[#d4af37]"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#120906] py-3 text-sm font-black text-[#f6efe6] hover:bg-[#2b1810] border border-[#d4af37]/40 shadow mt-2"
              >
                <Save className="h-4 w-4 text-[#d4af37]" />
                Guardar configuración
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
