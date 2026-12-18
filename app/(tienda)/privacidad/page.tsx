"use client";

import Link from "next/link";
import { useData } from "@/lib/state/data";

export default function PrivacyPage() {
  const { settings } = useData();

  return (
    <main className="mx-auto max-w-4xl px-6 py-16 md:py-24">
      <p className="eyebrow text-center">Tu información, con transparencia</p>
      <h1 className="font-display mt-3 text-center text-5xl text-bordo md:text-6xl">Política de privacidad</h1>
      <p className="mt-4 text-center text-sm text-beige">Última actualización: 18 de diciembre de 2026</p>
      <div className="hairline-metal mx-auto mt-6 w-24" />

      <div className="mt-12 space-y-10 text-sm leading-7 text-beige md:text-base">
        <Section title="1. Responsable del tratamiento">
          <p>
            AMOLÍ, marca de activewear con operación en Costa Rica, es responsable del tratamiento de los datos personales
            recopilados mediante este sitio. Para consultas o para ejercer tus derechos puedes escribir a{" "}
            <a className="font-medium text-bordo underline underline-offset-4" href={`mailto:${settings.email}`}>{settings.email}</a>
            {" "}o utilizar nuestros canales oficiales de contacto.
          </p>
        </Section>

        <Section title="2. Datos que recopilamos">
          <ul className="list-disc space-y-2 pl-5">
            <li>Nombre completo y número de teléfono o WhatsApp.</li>
            <li>Provincia, cantón, distrito, dirección y referencias necesarias para la entrega.</li>
            <li>Productos, tallas, colores, cantidades, forma de entrega y método de pago seleccionado.</li>
            <li>Notas que decidas agregar voluntariamente al pedido.</li>
            <li>Eventos técnicos básicos de uso, como visitas a productos y el inicio del proceso de compra, sin crear perfiles publicitarios.</li>
          </ul>
          <p className="mt-3">El sitio no solicita ni almacena números de tarjeta, claves bancarias ni datos sensibles.</p>
        </Section>

        <Section title="3. Para qué usamos tus datos">
          <ul className="list-disc space-y-2 pl-5">
            <li>Crear, confirmar, preparar, entregar y dar seguimiento a tu pedido.</li>
            <li>Contactarte por WhatsApp cuando sea necesario para coordinar pago, disponibilidad, cambios o entrega.</li>
            <li>Atender consultas, garantías, cambios y solicitudes posteriores a la compra.</li>
            <li>Administrar inventario, prevenir errores y mantener registros comerciales y contables.</li>
            <li>Analizar de forma básica el funcionamiento de la tienda y mejorar la experiencia de compra.</li>
          </ul>
          <p className="mt-3">No vendemos tus datos ni los utilizamos para finalidades incompatibles con las aquí descritas.</p>
        </Section>

        <Section title="4. Consentimiento y datos obligatorios">
          <p>
            Antes de enviar un pedido te informamos sobre este tratamiento y solicitamos tu aceptación expresa. Los campos
            identificados como necesarios permiten procesar y entregar la compra; si decides no suministrarlos, no podremos
            completar el pedido. Las notas son opcionales. Puedes revocar tu consentimiento, sin efecto retroactivo, cuando el
            tratamiento dependa de este.
          </p>
        </Section>

        <Section title="5. Almacenamiento local y tecnologías del sitio">
          <p>
            Guardamos en tu dispositivo el contenido del carrito y los datos del formulario de compra para evitar que los pierdas
            al recargar la página. Este almacenamiento es funcional y puedes eliminarlo desde la configuración de tu navegador.
            Actualmente AMOLÍ no utiliza cookies publicitarias ni crea perfiles de comportamiento para anuncios. Si esto cambia,
            actualizaremos esta política y solicitaremos el consentimiento que corresponda.
          </p>
        </Section>

        <Section title="6. Proveedores y transferencias">
          <p>
            Para operar la tienda utilizamos proveedores tecnológicos que tratan información únicamente para prestar sus servicios:
            Supabase para base de datos y almacenamiento, Netlify para alojamiento del sitio y WhatsApp/Meta cuando decides enviar
            el pedido o escribirnos. Estos proveedores pueden procesar datos en servidores ubicados fuera de Costa Rica y aplican sus
            propias políticas y medidas de seguridad. Solo compartimos la información necesaria para operar la tienda, cumplir el
            pedido, atender obligaciones legales o proteger derechos legítimos.
          </p>
        </Section>

        <Section title="7. Conservación y seguridad">
          <p>
            Conservamos la información durante el tiempo necesario para gestionar la relación comercial y cumplir obligaciones
            legales, contables, tributarias o de atención de reclamos. Después será eliminada, anonimizada o bloqueada cuando
            corresponda. Aplicamos controles de acceso, autenticación administrativa y medidas técnicas razonables; aun así, ningún
            sistema conectado a Internet puede garantizar seguridad absoluta.
          </p>
        </Section>

        <Section title="8. Tus derechos">
          <p>
            Puedes solicitar gratuitamente acceso a tus datos, conocer su finalidad y uso, pedir su rectificación, actualización o
            supresión cuando proceda, y revocar el consentimiento. Envía tu solicitud a{" "}
            <a className="font-medium text-bordo underline underline-offset-4" href={`mailto:${settings.email}`}>{settings.email}</a>.
            Podremos pedirte información razonable para verificar tu identidad. Atenderemos la solicitud en el plazo aplicable,
            incluyendo el plazo de cinco días hábiles previsto por la Ley N.° 8968 cuando corresponda. También puedes acudir a la
            Agencia de Protección de Datos de los Habitantes (PRODHAB).
          </p>
        </Section>

        <Section title="9. Personas menores de edad">
          <p>
            La tienda no está dirigida a recopilar deliberadamente datos de personas menores de edad sin la intervención de su
            representante legal. Si consideras que recibimos dichos datos de forma indebida, contáctanos para revisarlos y eliminarlos.
          </p>
        </Section>

        <Section title="10. Cambios a esta política">
          <p>
            Podemos actualizar esta política para reflejar cambios legales, técnicos o comerciales. Publicaremos la versión vigente
            en esta página e indicaremos su fecha de actualización. Los cambios sustanciales se comunicarán de forma visible cuando
            corresponda.
          </p>
        </Section>
      </div>

      <div className="mt-14 flex flex-wrap justify-center gap-3">
        <Link href="/tienda" className="btn btn-primary">Volver a la tienda</Link>
        <Link href="/envios-y-cambios" className="btn btn-outline">Envíos y cambios</Link>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-[0.85rem] font-semibold uppercase tracking-[0.18em] text-bordo">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
