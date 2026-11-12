import Link from "next/link";

export default function Options() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-20">
      <h1 className="font-display text-center text-5xl text-bordo">Elige tu diseño</h1>
      <p className="mx-auto mt-3 max-w-md text-center text-beige">Seis demos para comparar diseños: mismo catálogo, carrito y WhatsApp. Las fotos finales de las prendas se cargan al elegir.</p>
      <div className="mt-12 grid gap-5 md:grid-cols-3 lg:grid-cols-3">
        {[
          ["A", "/version-a", "Boutique cálida", "Crema, serif elegante, cálida y cercana. Historia + producto."],
          ["B", "/opciones/b", "Noche editorial", "Oscura y cinematográfica, estilo casa de moda de lujo."],
          ["C", "/opciones/c", "Shop fresh", "Clara y directa. Compra rápida desde la tarjeta."],
          ["P", "/demo-perchero", "Perchero virtual", "Prendas colgadas de una barra; la elegida crece con sus etiquetas."],
          ["E", "/demo-escaparate", "Escaparate de producto", "Una pieza a la vez con la modelo recortada y nombre grande."],
          ["★", "/demo-armador", "Armador de outfits", "Una modelo a la que se le combinan prendas y colores. Es el que está en el inicio."],
        ].map(([l, h, t, d]) => (
          <Link key={l} href={h} className="rounded-3xl border border-linea bg-papel p-8 transition hover:-translate-y-1 hover:shadow-xl">
            <span className="bg-metal flex h-12 w-12 items-center justify-center rounded-full text-xl font-bold text-bordo">{l}</span>
            <h2 className="mt-5 text-lg font-semibold text-bordo">{t}</h2>
            <p className="mt-2 text-sm text-beige">{d}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
