import { defineMessages } from "@/i18n/define";
import type { LegalDoc, LegalFacts } from "@/lib/legal";

// Términos y condiciones y Política de privacidad de Hi Dopa Cloud.
// Los datos que cambian (precios, comisiones, créditos, plazos) llegan en
// `f` desde src/lib/legal.ts, para que el texto nunca quede desactualizado.

const opEs = (f: LegalFacts) => (f.operator ? `${f.app} (un servicio de ${f.operator})` : f.app);
const opEn = (f: LegalFacts) => (f.operator ? `${f.app} (a service of ${f.operator})` : f.app);

export const legal = defineMessages(
  {
    updated: (date: string) => `Última actualización: ${date}`,
    contents: "Contenido",
    terms: "Términos y condiciones",
    termsShort: "Términos",
    privacy: "Política de privacidad",
    privacyShort: "Privacidad",
    back: "Volver al inicio",
    contact: "¿Dudas? Escríbenos a",
    alsoPrivacy: "Lee también nuestra",
    alsoTerms: "Lee también nuestros",
    termsDoc: (f: LegalFacts): LegalDoc => ({
      title: "Términos y condiciones",
      lead: `Estas son las reglas para usar ${f.app}. Las escribimos en lenguaje claro: si algo no se entiende, escríbenos.`,
      sections: [
        {
          id: "quienes-somos",
          title: "1. Quiénes somos y a quién aplican",
          paragraphs: [
            `${opEs(f)} es una plataforma en línea (${f.site}) para que fotógrafos y creadores de contenido ("tú" o "el fotógrafo") reserven sesiones, cobren, firmen contratos, envíen facturas y entreguen fotos, videos y contenido a sus clientes.`,
            `Al crear una cuenta o usar ${f.app}, aceptas estos términos y nuestra Política de privacidad. Si usas ${f.app} en nombre de un negocio, confirmas que puedes aceptarlos por ese negocio.`,
            `Si eres cliente de un fotógrafo (reservas, pagas, firmas o ves una galería sin crear cuenta), lee la sección 12: tu acuerdo principal es con el fotógrafo.`,
          ],
        },
        {
          id: "cuenta",
          title: "2. Tu cuenta",
          paragraphs: ["Para abrir una cuenta de fotógrafo:"],
          items: [
            "Debes tener al menos 18 años.",
            "Los datos que nos das deben ser reales y estar al día.",
            "Cuidas tu contraseña y eres responsable de lo que se haga desde tu cuenta. Si crees que alguien entró sin permiso, avísanos enseguida.",
          ],
        },
        {
          id: "planes",
          title: "3. Plan gratis, prueba, planes y cobros",
          paragraphs: [
            `Puedes usar ${f.app} gratis, sin tarjeta, con el plan Gratis: ${f.free.storageGb} GB de almacenamiento, una página de reserva y la marca de ${f.app} visible en lo que ven tus clientes.`,
            `La prueba gratis de los planes pagos dura ${f.trialDays} días y pide una tarjeta. No cobramos nada durante la prueba. Si no cancelas antes de que termine, empieza tu suscripción en el plan y la modalidad que elegiste (mensual, o anual con 2 meses gratis).`,
            `Los primeros ${f.promoMonths} cobros después de la prueba van con precio de lanzamiento. Desde el siguiente se cobra el precio normal del plan, que mostramos en la página de precios antes de que te registres.`,
            "La suscripción se renueva sola cada mes y se cobra a tu tarjeta por medio de Stripe. Los precios están en dólares estadounidenses (USD) y pueden sumar impuestos según dónde estés.",
            "Puedes cambiar de plan cuando quieras desde Facturación. Stripe ajusta el cobro de forma proporcional y desde ese momento aplican los límites del plan nuevo.",
            "Si un cobro falla, Stripe lo vuelve a intentar y te avisamos por correo. Si el pago sigue sin hacerse, podemos limitar o pausar tu cuenta hasta que se regularice.",
            "Podemos cambiar los precios de los planes. Si cambia el precio de tu plan, te avisamos por correo al menos 30 días antes; si no estás de acuerdo, puedes cancelar antes de que aplique.",
          ],
        },
        {
          id: "cancelar",
          title: "4. Cancelar y reembolsos",
          paragraphs: [
            "Puedes cancelar cuando quieras desde Facturación. La cancelación aplica al final del mes ya pagado: hasta ese día sigues usando todo.",
            `Cuando cancelas o termina tu prueba sin que se haga el cobro, tu cuenta pasa al plan Gratis. Desde ese día tienes ${f.free.graceDays} días para quedar dentro de sus ${f.free.storageGb} GB: mientras uses más, no puedes subir archivos nuevos y solo queda publicada una página de reserva. Si al terminar ese plazo sigues usando más de ${f.free.storageGb} GB, borramos los archivos que sobren, empezando por los más antiguos. Te avisamos por correo antes de borrar nada.`,
            "Los cobros de la suscripción no se reembolsan, tampoco por los días que no uses, salvo cuando la ley lo exija.",
            `Puedes pedirnos que borremos tu cuenta y tus datos escribiendo a ${f.email}. Lo hacemos en un plazo de 30 días, salvo lo que debamos guardar por ley (por ejemplo, registros de pagos).`,
          ],
        },
        {
          id: "cobros-clientes",
          title: "5. Cobros a tus clientes (Stripe)",
          paragraphs: [
            "Para cobrar reservas, facturas y extras conectas tu propia cuenta de Stripe. Tus clientes te pagan a ti: el dinero llega a tu cuenta de Stripe y tú eres el vendedor ante ellos.",
            "Al conectar Stripe aceptas también los términos de Stripe, incluido su acuerdo de cuentas conectadas (Stripe Connected Account Agreement). Stripe cobra su propia comisión por cada pago.",
            `De cada pago con tarjeta que te hacen tus clientes (anticipo, saldo, factura o extra) se descuenta la comisión de procesamiento que cobre Stripe (con tarjetas locales o extranjeras) y, según tu plan, la de ${f.app}: ${f.free.bookingFee} % en Gratis, ${f.starterBookingFee} % en Starter y 0 % en Pro y Agencia. Todo se descuenta automáticamente del pago.`,
            "Tú decides tus precios, tus políticas de cancelación y reembolso, y eres responsable de cumplirlas con tus clientes, de entregar el servicio que vendes y de declarar y pagar tus impuestos.",
            "Si haces un reembolso desde el panel, las comisiones (la de Stripe y la nuestra) no se devuelven. Al reembolsar eliges quién las asume: tú (el cliente recibe el total y se descuentan de tu saldo de Stripe) o el cliente (recibe el pago menos las comisiones). Las disputas y contracargos se resuelven según las reglas de Stripe y te corresponden como vendedor.",
          ],
        },
        {
          id: "tienda",
          title: "6. Tienda de impresiones",
          paragraphs: [
            "Puedes activar una tienda en tus galerías para que tus clientes compren impresiones, canvas, álbumes y otros productos. Los produce y los envía un laboratorio externo.",
            `En estas compras, ${f.app} cobra al comprador, paga al laboratorio y te transfiere tu ganancia a tu cuenta de Stripe. Nuestra comisión depende de tu plan: ${f.free.storeFee} % en Gratis, ${f.storeFees.starter} % en Starter, ${f.storeFees.pro} % en Pro y ${f.storeFees.agency} % en Agencia.`,
            "Los plazos de producción y de envío dependen del laboratorio y de la empresa de transporte.",
          ],
        },
        {
          id: "contenido",
          title: "7. Tu contenido",
          paragraphs: [
            "Las fotos, videos, textos y demás material que subes siguen siendo tuyos. Solo nos das el permiso necesario para guardarlos, procesarlos (por ejemplo, crear miniaturas) y mostrarlos a las personas que tú eliges, únicamente para darte el servicio.",
            "Al subir contenido confirmas que tienes los derechos para hacerlo y, cuando aparecen personas, su permiso. Si aparecen menores, el de su madre, padre o tutor.",
            `Guarda siempre una copia de tus archivos originales. ${f.app} no es un servicio de respaldo.`,
          ],
        },
        {
          id: "uso",
          title: "8. Lo que no está permitido",
          paragraphs: ["No puedes usar el servicio para:"],
          items: [
            "Subir o vender contenido ilegal, o contenido que infrinja derechos de autor, de marca o de imagen de otras personas.",
            "Contenido sexual que involucre a menores, o imágenes íntimas de alguien sin su consentimiento. Lo eliminamos y lo denunciamos a las autoridades.",
            "Engañar a tus clientes, cobrar por servicios que no vas a dar o enviar correos no deseados (spam).",
            "Intentar entrar a cuentas o datos de otros, saltarse los límites del plan, copiar el servicio de forma automatizada o sobrecargarlo.",
            "Subir virus o código dañino.",
          ],
        },
        {
          id: "contratos",
          title: "9. Contratos y firma electrónica",
          paragraphs: [
            `${f.app} te da una herramienta para escribir contratos, enviarlos y que tu cliente los firme en línea. Guardamos el PDF firmado con el nombre, la fecha, la hora y la dirección IP de quien firma.`,
            `${f.app} no es parte de esos contratos y no da asesoría legal. Tú eres responsable de su contenido y de que sirvan para tu país y tu negocio. Si tienes dudas, consulta con un abogado.`,
          ],
        },
        {
          id: "ia",
          title: "10. Inteligencia artificial",
          paragraphs: [
            `La IA te ayuda a escribir los textos de tus páginas de reserva y borradores de contratos. Cada uso gasta un crédito. Tu plan incluye ${f.ai.starter} créditos al mes en Starter, ${f.ai.pro} en Pro y ${f.ai.agency} en Agencia, y ${f.ai.trial} durante la prueba gratis.`,
            "Los créditos se renuevan cada mes, no se acumulan, no tienen valor en dinero y no se reembolsan. Si la IA falla, el crédito no se gasta.",
            "La IA puede equivocarse. Revisa siempre lo que escribe antes de publicarlo o enviarlo: tú eres responsable del resultado.",
          ],
        },
        {
          id: "servicio",
          title: "11. Disponibilidad y cambios del servicio",
          paragraphs: [
            `Trabajamos para que ${f.app} funcione siempre, pero puede haber pausas por mantenimiento, fallas o problemas de proveedores externos. No garantizamos que el servicio esté disponible sin interrupciones.`,
            "Podemos mejorar, cambiar o quitar funciones. Si quitamos algo importante de tu plan, te avisamos antes.",
          ],
        },
        {
          id: "clientes",
          title: "12. Si eres cliente de un fotógrafo",
          paragraphs: [
            `Cuando reservas, pagas, firmas un contrato o ves una galería, lo haces con el fotógrafo. ${f.app} solo le da la plataforma. El precio, lo que incluye la sesión, la entrega y las políticas de cancelación y reembolso las decide el fotógrafo: ante cualquier duda o reclamo, escríbele primero a él.`,
            "Tus pagos los procesa Stripe de forma segura; nosotros nunca vemos ni guardamos los datos completos de tu tarjeta.",
            `En la tienda de impresiones: si el laboratorio no puede producir o enviar tu pedido, te devolvemos el dinero. Si llega dañado o con un defecto de producción, escríbenos a ${f.email} y lo revisamos con el laboratorio para reponerlo o devolverte el dinero.`,
          ],
        },
        {
          id: "suspension",
          title: "13. Suspensión y cierre de cuentas",
          paragraphs: [
            "Podemos suspender o cerrar una cuenta si no cumple estos términos, si hay pagos sin hacer, si lo pide una autoridad o si su uso pone en riesgo a otras personas o al servicio. Cuando sea posible, avisamos antes y explicamos el motivo.",
          ],
        },
        {
          id: "responsabilidad",
          title: "14. Responsabilidad",
          paragraphs: [
            `El servicio se ofrece "tal como está". En la medida en que la ley lo permita, ${f.app} no responde por daños indirectos, pérdida de ganancias, de clientes o de datos, ni por lo que pase entre tú y tus clientes.`,
            "En cualquier caso, nuestra responsabilidad total se limita a lo que nos pagaste en los 12 meses anteriores al reclamo.",
            `Si alguien reclama a ${f.app} por tu contenido, por tus servicios o por no cumplir estos términos, te haces responsable de ese reclamo y de sus costos.`,
            "Nada de esto limita los derechos que te da la ley como consumidor y que no se pueden renunciar.",
          ],
        },
        {
          id: "cambios",
          title: "15. Cambios en estos términos",
          paragraphs: [
            "Podemos actualizar estos términos. Si el cambio es importante, te avisamos por correo o en el panel al menos 15 días antes de que aplique. Si sigues usando el servicio después, aceptas la versión nueva; si no estás de acuerdo, puedes cancelar.",
          ],
        },
        {
          id: "ley",
          title: "16. Ley aplicable y contacto",
          paragraphs: [
            f.jurisdiction
              ? `Estos términos se rigen por las leyes de ${f.jurisdiction}. Antes de cualquier reclamo formal, escríbenos para intentar resolverlo de buena fe.`
              : `Estos términos se rigen por las leyes del lugar donde ${f.app} tiene su domicilio, sin perjuicio de los derechos que te dé la ley de tu país. Antes de cualquier reclamo formal, escríbenos para intentar resolverlo de buena fe.`,
            `Contacto: ${f.email}.`,
          ],
        },
      ],
    }),
    privacyDoc: (f: LegalFacts): LegalDoc => ({
      title: "Política de privacidad",
      lead: `Qué datos guarda ${f.app}, para qué los usa, con quién los comparte y qué puedes hacer con ellos.`,
      sections: [
        {
          id: "responsable",
          title: "1. Quién es responsable de tus datos",
          paragraphs: [
            `${opEs(f)} es responsable de los datos de las cuentas de fotógrafos y de las visitas a ${f.site}.`,
            `Los datos de los clientes de cada fotógrafo (por ejemplo, sus reservas, contratos y galerías) los decide y controla ese fotógrafo. ${f.app} los guarda y los procesa por cuenta del fotógrafo, solo para darle el servicio. Si eres cliente de un fotógrafo, él es tu primer contacto para cualquier tema de tus datos.`,
          ],
        },
        {
          id: "datos",
          title: "2. Qué datos guardamos",
          paragraphs: ["De los fotógrafos:"],
          items: [
            "Cuenta: correo, contraseña (guardada cifrada, nunca la vemos), nombre del negocio, idioma y ajustes.",
            "Suscripción: plan, estado y fechas. Los datos de tarjeta los guarda Stripe, no nosotros.",
            "Cobros: el identificador de tu cuenta de Stripe y si ya puede recibir pagos. Tus datos bancarios y de identidad los pide y los guarda Stripe.",
            "Contenido: fotos, videos, textos, páginas de reserva, contratos, facturas y lo que escribas a la IA.",
            "De los clientes del fotógrafo: nombre, correo, teléfono, reservas, pagos, mensajes de solicitud, número de identificación si el contrato lo pide, firma, dirección IP al firmar, dirección de envío en la tienda y las fotos o videos donde aparecen.",
            "De las visitas: páginas vistas y clics en las páginas de reserva (para el embudo del fotógrafo), con un identificador anónimo; y datos técnicos como la dirección IP y el navegador en los registros del servidor.",
          ],
        },
        {
          id: "usos",
          title: "3. Para qué los usamos",
          paragraphs: ["Usamos los datos solo para:"],
          items: [
            "Dar el servicio: guardar y mostrar tu contenido, gestionar reservas, contratos, facturas y entregas.",
            "Procesar pagos y suscripciones con Stripe.",
            "Enviar correos del servicio: confirmaciones, recibos, avisos de pago, accesos a galerías y recuperación de contraseña.",
            "Mantener la seguridad, evitar fraudes y abusos, y corregir errores.",
            "Cumplir obligaciones legales, como guardar registros de pagos.",
          ],
        },
        {
          id: "no-vendemos",
          title: "4. Lo que no hacemos",
          paragraphs: [
            `No vendemos datos personales. No mostramos publicidad en ${f.app} y no usamos el contenido de tus galerías para entrenar inteligencia artificial.`,
          ],
        },
        {
          id: "proveedores",
          title: "5. Con quién los compartimos",
          paragraphs: ["Solo con los proveedores que necesitamos para que el servicio funcione, y solo lo necesario:"],
          items: [
            "Supabase: base de datos e inicio de sesión.",
            "Vercel: alojamiento de la aplicación.",
            "Cloudflare R2: almacenamiento de fotos y videos.",
            "Stripe: pagos, suscripciones y cuentas de cobro de los fotógrafos.",
            "Resend: envío de correos.",
            "Google (Gemini): escribe los textos cuando usas la IA. Recibe solo lo que escribes en la instrucción y los datos de la sesión que le das.",
            "Laboratorio de impresión (WHCC): recibe las fotos del pedido, el nombre y la dirección de envío.",
            "Meta: solo si el fotógrafo agrega su píxel de Meta a sus páginas de reserva. En ese caso, Meta recibe las visitas y las compras de esas páginas para la publicidad del fotógrafo.",
          ],
        },
        {
          id: "ia",
          title: "6. Inteligencia artificial",
          paragraphs: [
            "Cuando usas la IA, enviamos tu instrucción a Google (Gemini) para que escriba el texto. Mientras usemos el nivel gratuito de Gemini, Google puede revisar y usar esas instrucciones para mejorar sus productos. Por eso, no escribas en la instrucción datos personales de tus clientes.",
          ],
        },
        {
          id: "transferencias",
          title: "7. Dónde se guardan",
          paragraphs: [
            "Nuestros proveedores pueden guardar y procesar los datos en Estados Unidos y en otros países. Elegimos proveedores que protegen los datos con medidas de seguridad y contratos adecuados.",
          ],
        },
        {
          id: "conservacion",
          title: "8. Cuánto tiempo los guardamos",
          paragraphs: [
            "Mientras tu cuenta esté activa. Si pides que la borremos, eliminamos tus datos y tu contenido en un plazo de 30 días, salvo lo que debamos guardar por ley (por ejemplo, los registros de pagos y facturas) o para resolver un reclamo.",
            "Los datos de los clientes de un fotógrafo los borramos cuando él nos lo pide o cuando se borra su cuenta.",
            "Los registros técnicos del servidor se borran solos en poco tiempo.",
          ],
        },
        {
          id: "derechos",
          title: "9. Tus derechos",
          paragraphs: [
            `Puedes pedirnos ver, corregir, descargar o borrar tus datos, o que dejemos de usarlos para algo concreto. Escríbenos a ${f.email} desde el correo de tu cuenta y te respondemos en un plazo de 30 días.`,
            "Si eres cliente de un fotógrafo, pídeselo primero a él. Si nos escribes a nosotros, le pasamos tu pedido.",
            "También puedes reclamar ante la autoridad de protección de datos de tu país.",
          ],
        },
        {
          id: "seguridad",
          title: "10. Seguridad",
          paragraphs: [
            "Usamos conexiones cifradas (HTTPS), contraseñas cifradas y reglas en la base de datos para que cada fotógrafo vea solo lo suyo y cada cliente solo sus proyectos. Los archivos privados se abren con enlaces temporales.",
            "Ningún sistema es 100 % seguro. Si ocurre un problema de seguridad que afecte tus datos, te avisamos como indica la ley.",
          ],
        },
        {
          id: "menores",
          title: "11. Menores de edad",
          paragraphs: [
            "Las cuentas de fotógrafo son solo para mayores de 18 años. Si un fotógrafo sube fotos donde aparecen menores, debe tener el permiso de su madre, padre o tutor.",
          ],
        },
        {
          id: "cookies",
          title: "12. Cookies",
          paragraphs: ["Usamos pocas cookies, y solo las necesarias para que el servicio funcione:"],
          items: [
            "Sesión (sb-…): mantiene iniciada tu sesión.",
            "hdc_lang: recuerda el idioma que elegiste.",
            "hd_vid: identificador anónimo para contar visitantes únicos en las páginas de reserva. Dura un año.",
            "hdc_g_…: recuerda que ya te registraste para ver una galería compartida.",
            "Si el fotógrafo agrega su píxel de Meta, Meta pone sus propias cookies (como _fbp) en esas páginas de reserva.",
          ],
        },
        {
          id: "cambios",
          title: "13. Cambios y contacto",
          paragraphs: [
            "Si cambiamos esta política de forma importante, avisamos por correo o en el panel antes de que aplique.",
            `Para cualquier pregunta sobre privacidad: ${f.email}.`,
          ],
        },
      ],
    }),
  },
  {
    updated: (date: string) => `Last updated: ${date}`,
    contents: "Contents",
    terms: "Terms and conditions",
    termsShort: "Terms",
    privacy: "Privacy policy",
    privacyShort: "Privacy",
    back: "Back to home",
    contact: "Questions? Write to us at",
    alsoPrivacy: "See also our",
    alsoTerms: "See also our",
    termsDoc: (f: LegalFacts): LegalDoc => ({
      title: "Terms and conditions",
      lead: `These are the rules for using ${f.app}. We wrote them in plain language: if something isn't clear, write to us.`,
      sections: [
        {
          id: "quienes-somos",
          title: "1. Who we are and who these terms apply to",
          paragraphs: [
            `${opEn(f)} is an online platform (${f.site}) that lets photographers and content creators ("you" or "the photographer") book sessions, take payments, sign contracts, send invoices and deliver photos, videos and content to their clients.`,
            `By creating an account or using ${f.app}, you accept these terms and our Privacy policy. If you use ${f.app} on behalf of a business, you confirm you can accept them for that business.`,
            "If you are a photographer's client (you book, pay, sign or view a gallery without an account), read section 12: your main agreement is with the photographer.",
          ],
        },
        {
          id: "cuenta",
          title: "2. Your account",
          paragraphs: ["To open a photographer account:"],
          items: [
            "You must be at least 18 years old.",
            "The information you give us must be real and up to date.",
            "You keep your password safe and you are responsible for what happens in your account. If you think someone got in without permission, tell us right away.",
          ],
        },
        {
          id: "planes",
          title: "3. Free plan, trial, plans and billing",
          paragraphs: [
            `You can use ${f.app} for free, with no card, on the Free plan: ${f.free.storageGb} GB of storage, one booking page and ${f.app} branding shown to your clients.`,
            `The free trial of the paid plans lasts ${f.trialDays} days and requires a card. We charge nothing during the trial. If you don't cancel before it ends, your subscription starts on the plan and billing period you chose (monthly, or yearly with 2 months free).`,
            `Your first ${f.promoMonths} charges after the trial are at the launch price. From the next one on, you pay the plan's regular price, shown on the pricing page before you sign up.`,
            "Your subscription renews automatically every month and is charged to your card through Stripe. Prices are in US dollars (USD) and may include taxes depending on where you are.",
            "You can change plans at any time from Billing. Stripe prorates the charge and the new plan's limits apply from then on.",
            "If a charge fails, Stripe retries it and we email you. If the payment still isn't made, we may limit or pause your account until it's settled.",
            "We may change plan prices. If your plan's price changes, we'll email you at least 30 days in advance; if you don't agree, you can cancel before it applies.",
          ],
        },
        {
          id: "cancelar",
          title: "4. Cancelling and refunds",
          paragraphs: [
            "You can cancel at any time from Billing. Cancellation takes effect at the end of the month you already paid for: until then you keep using everything.",
            `When you cancel, or your trial ends without a successful charge, your account moves to the Free plan. From that day you have ${f.free.graceDays} days to get within its ${f.free.storageGb} GB: while you use more, you can't upload new files and only one booking page stays published. If you still use more than ${f.free.storageGb} GB when that period ends, we delete the extra files, oldest first. We email you before deleting anything.`,
            "Subscription charges are not refunded, including for unused days, except where the law requires it.",
            `You can ask us to delete your account and data by writing to ${f.email}. We do it within 30 days, except for what we must keep by law (for example, payment records).`,
          ],
        },
        {
          id: "cobros-clientes",
          title: "5. Charging your clients (Stripe)",
          paragraphs: [
            "To charge for bookings, invoices and add-ons you connect your own Stripe account. Your clients pay you: the money goes to your Stripe account and you are the seller to them.",
            "By connecting Stripe you also accept Stripe's terms, including the Stripe Connected Account Agreement. Stripe charges its own fee on each payment.",
            `Each card payment your clients make (deposit, balance, invoice or add-on) has whatever processing fee Stripe charges deducted (local or foreign cards) and, depending on your plan, ${f.app}'s fee: ${f.free.bookingFee}% on Free, ${f.starterBookingFee}% on Starter and 0% on Pro and Agency. Everything is deducted automatically from the payment.`,
            "You set your prices and your cancellation and refund policies, and you are responsible for honoring them with your clients, delivering the service you sell, and reporting and paying your taxes.",
            "If you refund from the dashboard, fees (Stripe's and ours) aren't refunded. When refunding you choose who covers them: you (the client gets the full amount and the fees come out of your Stripe balance) or the client (they get the payment minus the fees). Disputes and chargebacks follow Stripe's rules and are yours as the seller.",
          ],
        },
        {
          id: "tienda",
          title: "6. Print store",
          paragraphs: [
            "You can turn on a store in your galleries so your clients can buy prints, canvases, albums and other products. An outside lab produces and ships them.",
            `For these purchases, ${f.app} charges the buyer, pays the lab and transfers your earnings to your Stripe account. Our fee depends on your plan: ${f.free.storeFee}% on Free, ${f.storeFees.starter}% on Starter, ${f.storeFees.pro}% on Pro and ${f.storeFees.agency}% on Agency.`,
            "Production and shipping times depend on the lab and the carrier.",
          ],
        },
        {
          id: "contenido",
          title: "7. Your content",
          paragraphs: [
            "The photos, videos, text and other material you upload remain yours. You only give us the permission we need to store them, process them (for example, to create thumbnails) and show them to the people you choose, solely to provide the service.",
            "By uploading content you confirm you have the rights to do so and, when people appear in it, their permission. If minors appear, that of their parent or guardian.",
            `Always keep a copy of your original files. ${f.app} is not a backup service.`,
          ],
        },
        {
          id: "uso",
          title: "8. What isn't allowed",
          paragraphs: ["You may not use the service to:"],
          items: [
            "Upload or sell illegal content, or content that infringes other people's copyright, trademark or image rights.",
            "Sexual content involving minors, or intimate images of someone without their consent. We remove it and report it to the authorities.",
            "Deceive your clients, charge for services you won't provide, or send unwanted email (spam).",
            "Try to access other people's accounts or data, get around plan limits, copy the service in an automated way or overload it.",
            "Upload viruses or harmful code.",
          ],
        },
        {
          id: "contratos",
          title: "9. Contracts and e-signatures",
          paragraphs: [
            `${f.app} gives you a tool to write contracts, send them and have your client sign them online. We keep the signed PDF with the signer's name, date, time and IP address.`,
            `${f.app} is not a party to those contracts and does not give legal advice. You are responsible for their content and for making sure they work for your country and business. If in doubt, ask a lawyer.`,
          ],
        },
        {
          id: "ia",
          title: "10. Artificial intelligence",
          paragraphs: [
            `AI helps you write your booking page copy and contract drafts. Each use spends one credit. Your plan includes ${f.ai.starter} credits a month on Starter, ${f.ai.pro} on Pro and ${f.ai.agency} on Agency, and ${f.ai.trial} during the free trial.`,
            "Credits renew every month, don't roll over, have no cash value and aren't refundable. If the AI fails, the credit isn't spent.",
            "AI can get things wrong. Always review what it writes before you publish or send it: you are responsible for the result.",
          ],
        },
        {
          id: "servicio",
          title: "11. Availability and changes to the service",
          paragraphs: [
            `We work to keep ${f.app} running at all times, but there may be pauses for maintenance, failures or problems with outside providers. We don't guarantee uninterrupted availability.`,
            "We may improve, change or remove features. If we remove something important from your plan, we'll tell you in advance.",
          ],
        },
        {
          id: "clientes",
          title: "12. If you are a photographer's client",
          paragraphs: [
            `When you book, pay, sign a contract or view a gallery, you do so with the photographer. ${f.app} only provides the platform. The price, what the session includes, delivery, and cancellation and refund policies are set by the photographer: for any question or complaint, contact them first.`,
            "Your payments are processed securely by Stripe; we never see or store your full card details.",
            `In the print store: if the lab can't produce or ship your order, we refund you. If it arrives damaged or with a production defect, write to ${f.email} and we'll review it with the lab to replace it or refund you.`,
          ],
        },
        {
          id: "suspension",
          title: "13. Suspending and closing accounts",
          paragraphs: [
            "We may suspend or close an account if it doesn't follow these terms, has unpaid charges, an authority requests it, or its use puts other people or the service at risk. When possible, we'll tell you beforehand and explain why.",
          ],
        },
        {
          id: "responsabilidad",
          title: "14. Liability",
          paragraphs: [
            `The service is provided "as is". To the extent the law allows, ${f.app} is not liable for indirect damages, lost profits, clients or data, or for what happens between you and your clients.`,
            "In any case, our total liability is limited to what you paid us in the 12 months before the claim.",
            `If someone makes a claim against ${f.app} because of your content, your services or your breach of these terms, you are responsible for that claim and its costs.`,
            "None of this limits the consumer rights the law gives you that cannot be waived.",
          ],
        },
        {
          id: "cambios",
          title: "15. Changes to these terms",
          paragraphs: [
            "We may update these terms. If the change is significant, we'll tell you by email or in the dashboard at least 15 days before it applies. If you keep using the service afterwards, you accept the new version; if you don't agree, you can cancel.",
          ],
        },
        {
          id: "ley",
          title: "16. Governing law and contact",
          paragraphs: [
            f.jurisdiction
              ? `These terms are governed by the laws of ${f.jurisdiction}. Before any formal claim, write to us so we can try to resolve it in good faith.`
              : `These terms are governed by the laws of the place where ${f.app} is based, without prejudice to the rights your own country's law gives you. Before any formal claim, write to us so we can try to resolve it in good faith.`,
            `Contact: ${f.email}.`,
          ],
        },
      ],
    }),
    privacyDoc: (f: LegalFacts): LegalDoc => ({
      title: "Privacy policy",
      lead: `What data ${f.app} keeps, what it's used for, who it's shared with and what you can do about it.`,
      sections: [
        {
          id: "responsable",
          title: "1. Who is responsible for your data",
          paragraphs: [
            `${opEn(f)} is responsible for photographer account data and for visits to ${f.site}.`,
            `Data about each photographer's clients (for example, their bookings, contracts and galleries) is decided on and controlled by that photographer. ${f.app} stores and processes it on the photographer's behalf, only to provide the service. If you are a photographer's client, they are your first contact for anything about your data.`,
          ],
        },
        {
          id: "datos",
          title: "2. What data we keep",
          paragraphs: ["About photographers:"],
          items: [
            "Account: email, password (stored encrypted, we never see it), business name, language and settings.",
            "Subscription: plan, status and dates. Card details are kept by Stripe, not by us.",
            "Payments: your Stripe account ID and whether it can receive payouts. Your bank and identity details are collected and kept by Stripe.",
            "Content: photos, videos, text, booking pages, contracts, invoices and what you write to the AI.",
            "About the photographer's clients: name, email, phone, bookings, payments, request messages, ID number if the contract asks for it, signature, IP address when signing, shipping address in the store, and the photos or videos they appear in.",
            "About visits: page views and clicks on booking pages (for the photographer's funnel), with an anonymous ID; and technical data such as IP address and browser in server logs.",
          ],
        },
        {
          id: "usos",
          title: "3. What we use it for",
          paragraphs: ["We only use data to:"],
          items: [
            "Provide the service: store and show your content, manage bookings, contracts, invoices and deliveries.",
            "Process payments and subscriptions with Stripe.",
            "Send service emails: confirmations, receipts, payment notices, gallery access and password recovery.",
            "Keep things secure, prevent fraud and abuse, and fix errors.",
            "Meet legal obligations, such as keeping payment records.",
          ],
        },
        {
          id: "no-vendemos",
          title: "4. What we don't do",
          paragraphs: [
            `We don't sell personal data. We don't show ads in ${f.app} and we don't use your gallery content to train artificial intelligence.`,
          ],
        },
        {
          id: "proveedores",
          title: "5. Who we share it with",
          paragraphs: ["Only with the providers we need to run the service, and only what's necessary:"],
          items: [
            "Supabase: database and sign-in.",
            "Vercel: application hosting.",
            "Cloudflare R2: photo and video storage.",
            "Stripe: payments, subscriptions and photographers' payout accounts.",
            "Resend: sending email.",
            "Google (Gemini): writes text when you use the AI. It only receives what you write in the prompt and the session details you give it.",
            "Print lab (WHCC): receives the order's photos, the name and the shipping address.",
            "Meta: only if the photographer adds their Meta pixel to their booking pages. In that case Meta receives visits and purchases on those pages for the photographer's advertising.",
          ],
        },
        {
          id: "ia",
          title: "6. Artificial intelligence",
          paragraphs: [
            "When you use the AI, we send your prompt to Google (Gemini) to write the text. While we use Gemini's free tier, Google may review and use those prompts to improve its products. So don't put your clients' personal data in the prompt.",
          ],
        },
        {
          id: "transferencias",
          title: "7. Where it's stored",
          paragraphs: [
            "Our providers may store and process data in the United States and other countries. We choose providers that protect data with appropriate security measures and contracts.",
          ],
        },
        {
          id: "conservacion",
          title: "8. How long we keep it",
          paragraphs: [
            "For as long as your account is active. If you ask us to delete it, we erase your data and content within 30 days, except for what we must keep by law (for example, payment and invoice records) or to resolve a claim.",
            "We delete a photographer's client data when they ask us to or when their account is deleted.",
            "Technical server logs are deleted automatically after a short time.",
          ],
        },
        {
          id: "derechos",
          title: "9. Your rights",
          paragraphs: [
            `You can ask us to see, correct, download or delete your data, or to stop using it for something specific. Write to ${f.email} from your account email and we'll reply within 30 days.`,
            "If you are a photographer's client, ask them first. If you write to us, we'll pass your request on to them.",
            "You can also complain to the data protection authority in your country.",
          ],
        },
        {
          id: "seguridad",
          title: "10. Security",
          paragraphs: [
            "We use encrypted connections (HTTPS), encrypted passwords and database rules so each photographer sees only their own data and each client only their own projects. Private files open through temporary links.",
            "No system is 100% secure. If a security problem affects your data, we'll notify you as the law requires.",
          ],
        },
        {
          id: "menores",
          title: "11. Minors",
          paragraphs: [
            "Photographer accounts are only for people 18 and over. If a photographer uploads photos in which minors appear, they must have permission from the minor's parent or guardian.",
          ],
        },
        {
          id: "cookies",
          title: "12. Cookies",
          paragraphs: ["We use few cookies, and only the ones the service needs to work:"],
          items: [
            "Session (sb-…): keeps you signed in.",
            "hdc_lang: remembers the language you chose.",
            "hd_vid: anonymous ID to count unique visitors on booking pages. Lasts one year.",
            "hdc_g_…: remembers that you already registered to view a shared gallery.",
            "If the photographer adds their Meta pixel, Meta sets its own cookies (such as _fbp) on those booking pages.",
          ],
        },
        {
          id: "cambios",
          title: "13. Changes and contact",
          paragraphs: [
            "If we change this policy in a significant way, we'll tell you by email or in the dashboard before it applies.",
            `For any privacy question: ${f.email}.`,
          ],
        },
      ],
    }),
  },
);
