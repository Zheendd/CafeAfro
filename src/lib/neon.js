import { neon } from '@neondatabase/serverless';

const connectionString =
  import.meta.env.VITE_DATABASE_URL ||
  'postgresql://neondb_owner:npg_xKwiU6cb4LGy@ep-sweet-heart-bnthxggo-pooler.c-10.us-east-2.aws.neon.tech/neondb?sslmode=require';

export const sql = neon(connectionString);

function generarId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ----------------------------------------------------
// PRODUCTOS
// ----------------------------------------------------
export async function obtenerProductos() {
  const rows = await sql`
    SELECT id, nombre, descripcion, precio::float as precio, categoria_id, imagen_url, activo_hoy, disponible_domicilio, created_at
    FROM afro_productos
    ORDER BY created_at DESC
  `;
  return rows;
}

export async function obtenerProductosDomicilio() {
  const rows = await sql`
    SELECT id, nombre, descripcion, precio::float as precio, categoria_id, imagen_url, activo_hoy, disponible_domicilio, created_at
    FROM afro_productos
    WHERE disponible_domicilio = true AND activo_hoy = true
    ORDER BY nombre ASC
  `;
  return rows;
}

export async function obtenerProductosMenu() {
  const rows = await sql`
    SELECT id, nombre, descripcion, precio::float as precio, categoria_id, imagen_url, activo_hoy, disponible_domicilio, created_at
    FROM afro_productos
    WHERE activo_hoy = true
    ORDER BY nombre ASC
  `;
  return rows;
}

export async function crearProducto(prod) {
  const id = prod.id || generarId('prod');
  const nombre = prod.nombre;
  const descripcion = prod.descripcion || null;
  const precio = Number(prod.precio) || 0;
  const categoria_id = prod.categoria_id || null;
  const imagen_url = prod.imagen_url || null;
  const activo_hoy = Boolean(prod.activo_hoy);
  const disponible_domicilio = Boolean(prod.disponible_domicilio);

  const rows = await sql`
    INSERT INTO afro_productos (id, nombre, descripcion, precio, categoria_id, imagen_url, activo_hoy, disponible_domicilio)
    VALUES (${id}, ${nombre}, ${descripcion}, ${precio}, ${categoria_id}, ${imagen_url}, ${activo_hoy}, ${disponible_domicilio})
    RETURNING id, nombre, descripcion, precio::float as precio, categoria_id, imagen_url, activo_hoy, disponible_domicilio, created_at
  `;
  return rows[0];
}

export async function actualizarProducto(id, prod) {
  const nombre = prod.nombre;
  const descripcion = prod.descripcion || null;
  const precio = Number(prod.precio) || 0;
  const categoria_id = prod.categoria_id || null;
  const imagen_url = prod.imagen_url || null;
  const activo_hoy = Boolean(prod.activo_hoy);
  const disponible_domicilio = Boolean(prod.disponible_domicilio);

  const rows = await sql`
    UPDATE afro_productos
    SET nombre = ${nombre},
        descripcion = ${descripcion},
        precio = ${precio},
        categoria_id = ${categoria_id},
        imagen_url = ${imagen_url},
        activo_hoy = ${activo_hoy},
        disponible_domicilio = ${disponible_domicilio}
    WHERE id = ${id}
    RETURNING id, nombre, descripcion, precio::float as precio, categoria_id, imagen_url, activo_hoy, disponible_domicilio, created_at
  `;
  return rows[0];
}

export async function toggleCampoProducto(id, campo, nuevoValor) {
  if (campo === 'activo_hoy') {
    await sql`UPDATE afro_productos SET activo_hoy = ${nuevoValor} WHERE id = ${id}`;
  } else if (campo === 'disponible_domicilio') {
    await sql`UPDATE afro_productos SET disponible_domicilio = ${nuevoValor} WHERE id = ${id}`;
  }
}

export async function eliminarProducto(id) {
  await sql`DELETE FROM afro_productos WHERE id = ${id}`;
}

// ----------------------------------------------------
// CATEGORÍAS
// ----------------------------------------------------
export async function obtenerCategorias() {
  const rows = await sql`
    SELECT id, nombre, orden
    FROM afro_categorias
    ORDER BY orden ASC, nombre ASC
  `;
  return rows;
}

export async function crearCategoria(cat) {
  const id = cat.id || generarId('cat');
  const nombre = cat.nombre;
  const orden = Number(cat.orden) || 0;

  const rows = await sql`
    INSERT INTO afro_categorias (id, nombre, orden)
    VALUES (${id}, ${nombre}, ${orden})
    RETURNING id, nombre, orden
  `;
  return rows[0];
}

export async function eliminarCategoria(id) {
  await sql`DELETE FROM afro_categorias WHERE id = ${id}`;
}

// ----------------------------------------------------
// CONFIGURACIÓN
// ----------------------------------------------------
export async function obtenerConfiguracion() {
  const rows = await sql`
    SELECT id, whatsapp, tasa_usd::float as tasa_usd, precio_domicilio::float as precio_domicilio, password_admin
    FROM afro_configuracion
    WHERE id = 1
  `;
  if (rows.length === 0) {
    return { id: 1, whatsapp: '5350000000', tasa_usd: 1, precio_domicilio: 0, password_admin: 'admin123' };
  }
  return rows[0];
}

export async function guardarConfiguracion(config) {
  const whatsapp = (config.whatsapp || '5350000000').replace(/\D/g, '');
  const tasa_usd = Number(config.tasa_usd) || 1;
  const precio_domicilio = Number(config.precio_domicilio) || 0;
  const password_admin = config.password_admin ? config.password_admin.trim() : 'admin123';

  await sql`
    INSERT INTO afro_configuracion (id, whatsapp, tasa_usd, precio_domicilio, password_admin)
    VALUES (1, ${whatsapp}, ${tasa_usd}, ${precio_domicilio}, ${password_admin})
    ON CONFLICT (id) DO UPDATE
    SET whatsapp = EXCLUDED.whatsapp,
        tasa_usd = EXCLUDED.tasa_usd,
        precio_domicilio = EXCLUDED.precio_domicilio,
        password_admin = EXCLUDED.password_admin
  `;
}

export async function verificarPasswordAdmin(passwordInput) {
  const conf = await obtenerConfiguracion();
  const passValida = conf.password_admin || 'admin123';
  return passwordInput.trim() === passValida.trim();
}

// ----------------------------------------------------
// PEDIDOS
// ----------------------------------------------------
export async function obtenerPedidos() {
  const rows = await sql`
    SELECT id, cliente_nombre, cliente_telefono, cliente_direccion, productos, total::float as total, estado, nota, created_at
    FROM afro_pedidos
    ORDER BY created_at DESC
  `;
  return rows.map((r) => ({
    ...r,
    productos: typeof r.productos === 'string' ? JSON.parse(r.productos) : r.productos,
  }));
}

export async function crearPedido(pedido) {
  const id = pedido.id || generarId('ped');
  const cliente_nombre = pedido.cliente_nombre || '';
  const cliente_telefono = pedido.cliente_telefono || '';
  const cliente_direccion = pedido.cliente_direccion || '';
  const productosJson = JSON.stringify(pedido.productos || []);
  const total = Number(pedido.total) || 0;
  const estado = pedido.estado || 'pendiente';
  const nota = pedido.nota || '';

  const rows = await sql`
    INSERT INTO afro_pedidos (id, cliente_nombre, cliente_telefono, cliente_direccion, productos, total, estado, nota)
    VALUES (${id}, ${cliente_nombre}, ${cliente_telefono}, ${cliente_direccion}, ${productosJson}::jsonb, ${total}, ${estado}, ${nota})
    RETURNING id, cliente_nombre, cliente_telefono, cliente_direccion, productos, total::float as total, estado, nota, created_at
  `;
  const result = rows[0];
  return {
    ...result,
    productos: typeof result.productos === 'string' ? JSON.parse(result.productos) : result.productos,
  };
}

export async function actualizarEstadoPedido(id, estado) {
  await sql`UPDATE afro_pedidos SET estado = ${estado} WHERE id = ${id}`;
}

export async function eliminarPedido(id) {
  await sql`DELETE FROM afro_pedidos WHERE id = ${id}`;
}
