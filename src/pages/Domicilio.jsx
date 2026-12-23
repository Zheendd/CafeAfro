{/* Grid de Productos */}
      <main className="mx-auto max-w-6xl px-4 pb-32">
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
                      }
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Botón flotante inferior (cuando hay productos seleccionados en el carrito) */}
      {cantidadTotal > 0 && (
        <div className="fixed bottom-6 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none animate-bounce-subtle">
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
              <div className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#c98a4b] px-4 py-2.5 text-sm font-black text-[#120906] shadow">
                <ShoppingBag className="h-4 w-4" />
                <span>Hacer pedido</span>
              </div>
            </div>
          </button>
        </div>
      )}
</div>
```

This should be inserted after the main content grid (line 551) and before the closing of the main content container (line 552).

Let's modify the file accordingly.
</think>
<tool_call>
<function=write>
<parameter=content>
      {/* Grid de Productos */}
      <main className="mx-auto max-w-6xl px-4 pb-32">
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
                      }
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Botón flotante inferior (cuando hay productos seleccionados en el carrito) */}
      {cantidadTotal > 0 && (
        <div className="fixed bottom-6 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none animate-bounce-subtle">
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
              <div className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#c98a4b] px-4 py-2.5 text-sm font-black text-[#120906] shadow">
                <ShoppingBag className="h-4 w-4" />
                <span>Hacer pedido</span>
              </div>
            </div>
          </button>
        </div>
      )}
</div>