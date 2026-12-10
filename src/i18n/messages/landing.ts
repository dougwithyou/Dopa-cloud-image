import { defineMessages } from "@/i18n/define";

export const landing = defineMessages(
  {
    title: "Reservas, contratos, facturas y entregas para tu estudio",
    metaDescription:
      "Agenda y cobra tus sesiones, firma contratos, factura en línea y entrega fotos, videos y copies en una galería con tu marca. Todo en un solo lugar.",
    navLabel: "Secciones",
    menu: "Menú",
    closeMenu: "Cerrar menú",
    nav: { features: "Funciones", bookings: "Reservas", content: "Contenido", ai: "IA", how: "Cómo funciona", pricing: "Precios", faq: "Preguntas" },
    signIn: "Entrar",
    tryFree: "Probar gratis",
    hero: {
      badge: "Nuevo: reservas, contratos y facturas",
      titleA: "Tu estudio completo,",
      titleB: "en un solo lugar.",
      lead: "Agenda y cobra tus sesiones, firma contratos, factura y entrega las fotos en una galería con tu marca. Todo desde el celular.",
      emailLabel: "Tu correo",
      emailPlaceholder: "Tu correo",
      cta: "Probar gratis",
      note: (days: number) => `${days} días gratis · Sin cobros durante la prueba · Cancela cuando quieras`,
      chips: { booked: "Reserva pagada", signed: "Contrato firmado", delivered: "Galería entregada" },
    },
    pills: [
      "Páginas de reserva",
      "Pagos con tarjeta",
      "Contratos con firma",
      "Facturas en línea",
      "Galerías con tu marca",
      "Feed de Instagram",
      "Tienda de impresiones",
      "IA para tus textos",
      "Clientes y solicitudes",
      "Extras y descuentos",
    ],
    statement: {
      titleA: "Todo tu estudio.",
      titleB: "Una sola app.",
      lead: "Desde que alguien ve tu sesión hasta que descarga sus fotos, todo pasa aquí. Sin saltar entre cinco herramientas.",
      cta: "Empezar gratis",
    },
    how: {
      title: "Del primer clic a la entrega.",
      lead: "Así se ve una sesión de principio a fin, sin perseguir a nadie por WhatsApp.",
      steps: [
        { title: "Publica tu sesión", text: "Elige una plantilla (hay una de Navidad), pon tus fotos, el precio y tus horarios." },
        { title: "Tu cliente reserva y paga", text: "Elige locación, fecha y hora desde el celular y paga con tarjeta. El horario queda apartado mientras paga." },
        { title: "Firma el contrato", text: "Le envías un enlace y firma con el dedo. Tú recibes el aviso y el PDF firmado." },
        { title: "Entrega las fotos", text: "Publica su galería privada: descarga todo en un clic y pide impresiones sin salir." },
      ],
    },
    mock: {
      published: "Publicada",
    },
    bookings: {
      tag: "Nuevo · Reservas",
      titleA: "Reservas que",
      titleB: "se cobran solas.",
      lead: "Cada sesión tiene su propia página de reserva con tu marca. Tu cliente elige el horario y paga; a ti solo te llega el aviso.",
      points: [
        { title: "Tu calendario", text: "Locaciones y horarios en la zona horaria de tu estudio." },
        { title: "Cobro con tarjeta", text: "El pago llega directo a tu cuenta de Stripe, y reembolsas con un clic." },
        { title: "Extras y descuentos", text: "Personas adicionales, extras y códigos de descuento con contador." },
        { title: "Recordatorios", text: "Si alguien aparta un horario y no paga, le llega un recordatorio." },
        { title: "Estadísticas", text: "Píxel de Meta y visitas por página, para saber cuál vende más." },
      ],
      cta: "Crear mi página de reserva",
    },
    content: {
      tag: "Contenido para redes",
      titleA: "Adiós a la carpeta de Drive.",
      titleB: "Entrega un feed.",
      lead: "Si haces el contenido mensual de tus clientes, ya no les mandes una carpeta de Google Drive o Dropbox llena de archivos sueltos y un documento aparte con los copies. Entrégales su mes tal como se verá en Instagram, en una plataforma visual y fácil de usar.",
      before: {
        label: "Antes",
        title: "Contenido diciembre (compartida)",
        files: ["IMG_4821.JPG", "IMG_4822 (1).JPG", "reel_final_v3.mp4", "carrusel-menu (2).zip", "copies_dic_FINAL_ok.docx"],
        doubts: ["¿Cuál va primero?", "¿Qué copy es de cuál?", "¿Cuándo lo publico?"],
      },
      after: {
        label: "Con Hi Dopa Cloud",
      },
      points: [
        { title: "Cada copy junto a su post", text: "Tu cliente abre el post y copia el texto en un clic. Nada de buscar en otro documento." },
        { title: "Carruseles como en Instagram", text: "Se deslizan en el orden exacto en que se publican y se guardan todos juntos." },
        { title: "Fecha y hora de cada post", text: "Programas cuándo sale cada publicación y tu cliente ve su mes en modo calendario." },
        { title: "Fácil para tu cliente", text: "Sin apps ni contraseñas: lo abre en el celular y guarda en Fotos o descarga todo en un ZIP." },
      ],
      cta: "Entregar mi primer feed",
      srSummary:
        "En lugar de una carpeta de Drive o Dropbox con archivos sueltos y un documento de copies aparte, tu cliente recibe su feed: cada post con su copy, los carruseles en orden y un calendario con la fecha y hora de publicación.",
    },
    ai: {
      tag: "IA incluida",
      titleA: "Describe tu sesión.",
      titleB: "La IA escribe tu página.",
      lead: "Cada sesión tiene su propia página de reserva con tu marca y su enlace para compartir. Tú escribes la idea en una frase; la IA redacta los textos en español e inglés.",
      landing: {
        title: "Tu página de reserva, lista en un minuto",
        text: "Elige una plantilla, sube tus fotos y pulsa “Rellenar con IA”. El título, la descripción y lo que incluye quedan listos para revisar y publicar.",
        points: [
          "Plantillas listas, incluida una de Navidad",
          "Tus colores, tus fotos y tu música",
          "Precio por persona, extras y descuentos",
          "Enlace propio y píxel de Meta",
        ],
      },
      contract: {
        title: "Contratos redactados con IA",
        text: "Cuenta en una frase qué incluye la sesión y la IA arma el borrador con sus cláusulas. Lo revisas, lo envías y tu cliente firma con el dedo.",
        points: ["Servicios, pago, entrega y cancelación", "Lo que falta queda marcado entre [corchetes]", "PDF firmado para los dos"],
      },
      note: "La IA usa los datos que tú le das: no inventa precios ni fechas. Tú revisas todo antes de publicar.",
      cta: "Pruébalo gratis",
      srSummary:
        "Ejemplo: escribes “Mini sesiones de Navidad para familias, 20 minutos, $150” y la IA escribe la página de reserva completa. Para contratos, describes la sesión y la IA redacta el borrador con sus cláusulas.",
    },
    features: {
      title: "Todo lo que incluye",
      lead: "Lo que necesitas para vender, cobrar y entregar, en todos los planes.",
      new: "Nuevo",
      cards: [
        {
          title: "Galerías de fotos con tu marca",
          text: "Tu cliente ve su sesión en una galería elegante, con tu diseño, y la descarga completa sin complicaciones.",
          points: ["Descarga todo en un ZIP", "Se guarda directo en Fotos del iPhone", "Tienda de impresiones opcional"],
        },
        {
          title: "Contratos con firma electrónica",
          text: "Plantilla en español o inglés, o un borrador escrito con IA. Tu cliente firma con el dedo y los dos quedan con el PDF.",
          points: [],
        },
        {
          title: "Facturas que se pagan en línea",
          text: "Crea la factura, envíala por correo y tu cliente paga con tarjeta. Los pagos en efectivo también se registran.",
          points: [],
        },
        {
          title: "IA para tus textos",
          text: "Describe la sesión y la IA escribe los textos de tu página de reserva o el borrador de tu contrato. Con créditos incluidos en tu plan.",
          points: [],
        },
        {
          title: "Clientes y solicitudes",
          text: "Cada cliente con sus reservas, facturas y notas. Quien busca otra sesión te deja su solicitud.",
          points: [],
        },
        {
          title: "Extras y pedidos",
          text: "Vende álbumes o impresiones al reservar o después, y marca cada pedido cuando lo entregas.",
          points: [],
        },
        {
          title: "Enlace para compartir",
          text: "Comparte la galería con un enlace: quien entra deja su nombre y correo, y tú sumas contactos.",
          points: [],
        },
        {
          title: "Visitas y conversión",
          text: "Cuántas personas ven cada página, cuántas abren la reserva y cuántas pagan.",
          points: [],
        },
      ],
    },
    notNeeded: {
      title: "Lo que ya no necesitas",
      items: [
        "Agendar por WhatsApp",
        "Perseguir transferencias",
        "Contratos por correo",
        "Enlaces de descarga que vencen",
        "Hojas de cálculo de clientes",
        "Cinco apps distintas",
        "Facturas hechas a mano",
        "Escribir textos desde cero",
        "Recordar quién no pagó",
      ],
    },
    prints: {
      tag: "Sesiones de fotos",
      titleA: "Tus fotos,",
      titleB: "también impresas.",
      lead: "Cada galería de fotos puede tener su propia tienda. Tus clientes eligen las fotos de la sesión y piden impresiones, photobooks o tarjetas sin salir de la galería.",
      points: [
        "Un laboratorio profesional imprime y envía a casa de tu cliente.",
        "Tú pones tu margen sobre cada producto y recibes la ganancia en tu cuenta.",
        "Tus clientes usan las fotos que ya están en la galería: no tienen que volver a subirlas.",
      ],
      products: [
        { name: "Impresiones", detail: "Papel fotográfico, de 4×6 a 20×30" },
        { name: "Canvas", detail: "Listo para colgar, de 8×10 a 24×36" },
        { name: "Photobooks", detail: "Tapa dura, tapa blanda o layflat" },
        { name: "Tarjetas", detail: "Planas o dobladas, para cada ocasión" },
      ],
      note: "Envíos dentro de Estados Unidos.",
      cta: "Activa tu tienda",
    },
    audience: {
      title: "Hecho para como trabajas",
      lead: "Una sola herramienta, sea una sesión al mes o el contenido de diez marcas.",
      cta: "Probar",
    },
    audiences: [
      { tag: "Fotógrafos", title: "Sesiones de fotos", text: "Reserva, contrato y galería con tu marca: bodas, quinceañeras, retratos y temporadas." },
      { tag: "Creadores", title: "Contenido mensual", text: "El feed del mes de cada cliente, con sus copies listos para publicar." },
      { tag: "Agencias", title: "Varias marcas", text: "Todos tus clientes en un solo lugar, cada uno en su portal privado." },
    ],
    planTab: { entry: "Para empezar", medium: "Recomendado", high: "Para agencias" },
    pricing: {
      title: "Planes",
      lead: (days: number, months: number) =>
        `Todos traen reservas, contratos, facturas y galerías con ${days} días gratis. Precio de lanzamiento los primeros ${months} meses.`,
      perMonth: " /mes",
      trial: (days: number) => `${days} días de prueba`,
      cta: "Empezar prueba gratis",
    },
    faq: { title: "Preguntas frecuentes", lead: "Lo que más nos preguntan antes de empezar." },
    faqs: (trialDays: number, graceDays: number, promoMonths: number) => [
      {
        q: "¿Necesito tarjeta para la prueba?",
        a: `Sí. Son ${trialDays} días gratis y no se cobra nada hasta que terminan. Puedes cancelar antes desde Configuración.`,
      },
      {
        q: `¿Qué pasa después de los ${promoMonths} meses de promoción?`,
        a: `Tus primeros ${promoMonths} cobros, después de la prueba, van a precio de lanzamiento. Desde el siguiente se cobra el precio normal del plan; te avisamos antes y puedes cambiar de plan o cancelar cuando quieras.`,
      },
      {
        q: "¿Cómo recibo el pago de las reservas?",
        a: "Conectas tu cuenta de Stripe una vez. Tus clientes pagan con tarjeta y el dinero llega directo a tu cuenta; Stripe cobra su comisión por cada pago. En Starter se suma un 12 % por reserva; en Pro y Agencia, 0 %.",
      },
      {
        q: "¿Qué no incluye Starter?",
        a: "Starter trae todo, con límites: una página de reserva, 25 GB y solo cobros con tarjeta (sin reservas ni pagos manuales en efectivo). Tus clientes te ven en tu-estudio.hidopacloud.com; tu propio dominio está en Pro. Pro quita esos límites.",
      },
      {
        q: "¿Cómo firma mi cliente el contrato?",
        a: "Le envías un enlace. Lo lee, escribe su nombre y firma con el dedo. Se guarda un PDF con la firma, la fecha y la hora, y te avisamos por correo.",
      },
      {
        q: "¿Cómo me ayuda la IA?",
        a: "Escribe los textos de tu página de reserva a partir de una descripción corta, en español e inglés, y redacta borradores de contratos. Viene en todos los planes con créditos al mes: 10 en Starter, 50 en Pro y 200 en Agencia (5 durante la prueba gratis). Cada uso gasta 1 crédito.",
      },
      {
        q: "¿Puedo cambiar lo que escribe la IA?",
        a: "Sí. Todo queda en el editor para que lo cambies antes de publicar. La IA usa solo los datos que le das y deja entre [corchetes] lo que falta.",
      },
      {
        q: "¿La página de reserva lleva mi marca?",
        a: "Sí. Usa tus fotos, tus colores y tu nombre, y cada sesión tiene su propio enlace para compartir en Instagram o WhatsApp.",
      },
      {
        q: "¿Puedo tener sesiones con precios distintos?",
        a: "Sí. Cada sesión tiene su propia página con su precio, horarios, locaciones y extras, y todas aparecen en tu catálogo.",
      },
      {
        q: "¿Mis clientes tienen que crear una cuenta?",
        a: "No. Reservan y pagan sin cuenta, y para ver su galería reciben un enlace de acceso por correo.",
      },
      {
        q: "¿Qué archivos puedo subir?",
        a: "Fotos JPG, PNG, HEIC, WebP o AVIF de hasta 50 MB y videos MP4, MOV o WebM de hasta 5 GB.",
      },
      {
        q: "¿Un cliente puede ver el trabajo de otro?",
        a: "No. Cada cliente solo ve sus proyectos publicados. Tus borradores los ves solo tú.",
      },
      {
        q: "¿Cómo funciona la tienda de impresiones?",
        a: "Actívala en una galería de fotos y define tu margen. Tus clientes compran impresiones, canvas, photobooks o tarjetas; el laboratorio los produce y envía, y tú recibes tu ganancia.",
      },
      {
        q: "¿Qué pasa si cancelo?",
        a: `Tus clientes conservan el acceso a su portal durante ${graceDays} días para descargar su material.`,
      },
    ],
    final: {
      title: "Tu próxima sesión empieza aquí.",
      lead: (app: string, days: number) => `Crea tu cuenta y prueba ${app} gratis durante ${days} días con todas las funciones.`,
      cta: "Crear mi cuenta",
    },
    footer: {
      tagline: "Reservas, contratos, facturas y entregas para fotógrafos y creadores.",
      product: "Producto",
      account: "Cuenta",
      signIn: "Entrar",
      signUp: "Crear cuenta",
      language: "Idioma",
    },
  },
  {
    title: "Bookings, contracts, invoices and deliveries for your studio",
    metaDescription:
      "Book and get paid for your sessions, sign contracts, invoice online and deliver photos, videos and captions in a gallery with your brand. All in one place.",
    navLabel: "Sections",
    menu: "Menu",
    closeMenu: "Close menu",
    nav: { features: "Features", bookings: "Bookings", content: "Content", ai: "AI", how: "How it works", pricing: "Pricing", faq: "FAQ" },
    signIn: "Sign in",
    tryFree: "Try it free",
    hero: {
      badge: "New: bookings, contracts and invoices",
      titleA: "Your whole studio,",
      titleB: "in one place.",
      lead: "Book and get paid for your sessions, sign contracts, send invoices and deliver photos in a gallery with your brand. All from your phone.",
      emailLabel: "Your email",
      emailPlaceholder: "Your email",
      cta: "Try it free",
      note: (days: number) => `${days} days free · No charges during the trial · Cancel anytime`,
      chips: { booked: "Booking paid", signed: "Contract signed", delivered: "Gallery delivered" },
    },
    pills: [
      "Booking pages",
      "Card payments",
      "Signed contracts",
      "Online invoices",
      "Branded galleries",
      "Instagram feed",
      "Print shop",
      "AI for your copy",
      "Clients & requests",
      "Extras & discounts",
    ],
    statement: {
      titleA: "Your whole studio.",
      titleB: "One app.",
      lead: "From the moment someone sees your session until they download their photos, it all happens here. No jumping between five tools.",
      cta: "Start for free",
    },
    how: {
      title: "From first click to delivery.",
      lead: "Here's a session from start to finish, without chasing anyone on WhatsApp.",
      steps: [
        { title: "Publish your session", text: "Pick a template (there's a Christmas one), add your photos, price and time slots." },
        { title: "Your client books and pays", text: "They pick a location, date and time on their phone and pay by card. The slot is held while they pay." },
        { title: "Sign the contract", text: "Send a link and they sign with their finger. You get a notice and the signed PDF." },
        { title: "Deliver the photos", text: "Publish their private gallery: they download everything in one click and order prints." },
      ],
    },
    mock: {
      published: "Published",
    },
    bookings: {
      tag: "New · Bookings",
      titleA: "Bookings that",
      titleB: "collect themselves.",
      lead: "Every session gets its own booking page with your brand. Your client picks a time and pays; you just get the notification.",
      points: [
        { title: "Your calendar", text: "Locations and time slots in your studio's time zone." },
        { title: "Card payments", text: "Payments go straight to your Stripe account, and refunds take one click." },
        { title: "Extras and discounts", text: "Additional people, extras and discount codes with usage counts." },
        { title: "Reminders", text: "If someone holds a slot and doesn't pay, they get a reminder." },
        { title: "Analytics", text: "Meta Pixel and visits per page, so you know which one sells best." },
      ],
      cta: "Create my booking page",
    },
    content: {
      tag: "Social media content",
      titleA: "Goodbye, Drive folder.",
      titleB: "Deliver a feed.",
      lead: "If you create monthly content for clients, stop sending a Google Drive or Dropbox folder full of loose files plus a separate captions doc. Deliver their month exactly as it will look on Instagram, on a visual platform that's easy to use.",
      before: {
        label: "Before",
        title: "December content (shared)",
        files: ["IMG_4821.JPG", "IMG_4822 (1).JPG", "reel_final_v3.mp4", "menu-carousel (2).zip", "captions_dec_FINAL_ok.docx"],
        doubts: ["Which one goes first?", "Which caption goes where?", "When do I post it?"],
      },
      after: {
        label: "With Hi Dopa Cloud",
      },
      points: [
        { title: "Each caption with its post", text: "Your client opens the post and copies the text in one tap. No digging through another doc." },
        { title: "Carousels like on Instagram", text: "They swipe in the exact order they'll be posted, and save all together." },
        { title: "Date and time for every post", text: "Schedule when each post goes live, and your client sees their month in calendar view." },
        { title: "Easy for your client", text: "No apps or passwords: they open it on their phone and save to Photos or download it all as a ZIP." },
      ],
      cta: "Deliver my first feed",
      srSummary:
        "Instead of a Drive or Dropbox folder with loose files and a separate captions doc, your client gets their feed: every post with its caption, carousels in order, and a calendar with each post's date and time.",
    },
    ai: {
      tag: "AI included",
      titleA: "Describe your session.",
      titleB: "AI writes your page.",
      lead: "Every session gets its own booking page with your brand and a link to share. You write the idea in one sentence; AI writes the copy in English and Spanish.",
      landing: {
        title: "Your booking page, ready in a minute",
        text: "Pick a template, upload your photos and click “Fill with AI”. The title, description and what's included are ready to review and publish.",
        points: [
          "Ready-made templates, including Christmas",
          "Your colors, your photos and your music",
          "Per-person pricing, add-ons and discounts",
          "Its own link and Meta pixel",
        ],
      },
      contract: {
        title: "Contracts drafted with AI",
        text: "Say in one sentence what the session includes and AI drafts the contract with its clauses. You review it, send it and your client signs with their finger.",
        points: ["Services, payment, delivery and cancellation", "Anything missing is marked in [brackets]", "A signed PDF for both of you"],
      },
      note: "AI uses the details you give it: it doesn't make up prices or dates. You review everything before publishing.",
      cta: "Try it free",
      srSummary:
        "Example: you type “Christmas mini sessions for families, 20 minutes, $150” and AI writes the whole booking page. For contracts, you describe the session and AI drafts it with its clauses.",
    },
    features: {
      title: "Everything included",
      lead: "What you need to sell, get paid and deliver, on every plan.",
      new: "New",
      cards: [
        {
          title: "Branded photo galleries",
          text: "Your client sees their session in an elegant gallery with your design, and downloads it all without hassle.",
          points: ["Download everything as a ZIP", "Saves straight to iPhone Photos", "Optional print shop"],
        },
        {
          title: "Contracts with e-signature",
          text: "A template in English or Spanish, or an AI-written draft. Your client signs with their finger and you both keep the PDF.",
          points: [],
        },
        {
          title: "Invoices paid online",
          text: "Create the invoice, email it and your client pays by card. Cash payments are recorded too.",
          points: [],
        },
        {
          title: "AI for your copy",
          text: "Describe the session and AI writes your booking page copy or your contract draft. Credits included in your plan.",
          points: [],
        },
        {
          title: "Clients and requests",
          text: "Every client with their bookings, invoices and notes. People looking for another session leave you a request.",
          points: [],
        },
        {
          title: "Extras and orders",
          text: "Sell albums or prints at booking or later, and mark each order when you deliver it.",
          points: [],
        },
        {
          title: "Share link",
          text: "Share the gallery with a link: visitors leave their name and email, and you grow your contacts.",
          points: [],
        },
        {
          title: "Visits and conversion",
          text: "How many people see each page, how many open the booking flow and how many pay.",
          points: [],
        },
      ],
    },
    notNeeded: {
      title: "What you no longer need",
      items: [
        "Booking over WhatsApp",
        "Chasing bank transfers",
        "Contracts by email",
        "Download links that expire",
        "Client spreadsheets",
        "Five different apps",
        "Handmade invoices",
        "Writing copy from scratch",
        "Remembering who didn't pay",
      ],
    },
    prints: {
      tag: "Photo sessions",
      titleA: "Your photos,",
      titleB: "in print too.",
      lead: "Every photo gallery can have its own shop. Your clients pick photos from the session and order prints, photo books or cards without leaving the gallery.",
      points: [
        "A professional lab prints and ships to your client's home.",
        "You set your markup on each product and receive the earnings in your account.",
        "Your clients use the photos already in the gallery: no need to upload them again.",
      ],
      products: [
        { name: "Prints", detail: "Photo paper, from 4×6 to 20×30" },
        { name: "Canvas", detail: "Ready to hang, from 8×10 to 24×36" },
        { name: "Photo books", detail: "Hardcover, softcover or layflat" },
        { name: "Cards", detail: "Flat or folded, for every occasion" },
      ],
      note: "Shipping within the United States.",
      cta: "Turn on your shop",
    },
    audience: {
      title: "Made for the way you work",
      lead: "One tool, whether it's one session a month or content for ten brands.",
      cta: "Try it",
    },
    audiences: [
      { tag: "Photographers", title: "Photo sessions", text: "Booking, contract and a branded gallery: weddings, portraits and seasonal minis." },
      { tag: "Creators", title: "Monthly content", text: "Each client's monthly feed, with captions ready to post." },
      { tag: "Agencies", title: "Multiple brands", text: "All your clients in one place, each in their own private portal." },
    ],
    planTab: { entry: "To get started", medium: "Recommended", high: "For agencies" },
    pricing: {
      title: "Plans",
      lead: (days: number, months: number) =>
        `Every plan has bookings, contracts, invoices and galleries, with ${days} days free. Launch price for the first ${months} months.`,
      perMonth: " /mo",
      trial: (days: number) => `${days}-day trial`,
      cta: "Start free trial",
    },
    faq: { title: "Frequently asked questions", lead: "What people ask us most before getting started." },
    faqs: (trialDays: number, graceDays: number, promoMonths: number) => [
      {
        q: "Do I need a card for the trial?",
        a: `Yes. You get ${trialDays} free days and nothing is charged until they end. You can cancel before then from Settings.`,
      },
      {
        q: `What happens after the ${promoMonths}-month promo?`,
        a: `Your first ${promoMonths} charges after the trial are at launch price. From the next one on, the plan's regular price applies; we let you know ahead of time, and you can switch plans or cancel anytime.`,
      },
      {
        q: "How do I get paid for bookings?",
        a: "Connect your Stripe account once. Your clients pay by card and the money goes straight to your account; Stripe charges its fee per payment. Starter adds a 12% fee per booking; Pro and Agency, 0%.",
      },
      {
        q: "What does Starter leave out?",
        a: "Starter has everything, with limits: one booking page, 25 GB and card payments only (no manual bookings or cash payments). Your clients find you at your-studio.hidopacloud.com; your own domain is on Pro. Pro removes those limits.",
      },
      {
        q: "How does my client sign the contract?",
        a: "You send them a link. They read it, type their name and sign with their finger. A PDF with the signature, date and time is saved, and we email you.",
      },
      {
        q: "How does AI help me?",
        a: "It writes your booking page copy from a short description, in English and Spanish, and drafts your contracts. Every plan includes monthly credits: 10 on Starter, 50 on Pro and 200 on Agency (5 during the free trial). Each use spends 1 credit.",
      },
      {
        q: "Can I change what AI writes?",
        a: "Yes. Everything stays in the editor so you can change it before publishing. AI only uses the details you give it and leaves anything missing in [brackets].",
      },
      {
        q: "Does the booking page carry my brand?",
        a: "Yes. It uses your photos, your colors and your name, and each session has its own link to share on Instagram or WhatsApp.",
      },
      {
        q: "Can I have sessions with different prices?",
        a: "Yes. Each session has its own page with its price, time slots, locations and extras, and they all show up in your catalog.",
      },
      {
        q: "Do my clients need to create an account?",
        a: "No. They book and pay without an account, and to see their gallery they get an access link by email.",
      },
      {
        q: "What files can I upload?",
        a: "JPG, PNG, HEIC, WebP or AVIF photos up to 50 MB and MP4, MOV or WebM videos up to 5 GB.",
      },
      {
        q: "Can one client see another client's work?",
        a: "No. Each client only sees their published projects. Only you can see your drafts.",
      },
      {
        q: "How does the print shop work?",
        a: "Turn it on in a photo gallery and set your markup. Your clients buy prints, canvas, photo books or cards; the lab produces and ships them, and you receive your earnings.",
      },
      {
        q: "What happens if I cancel?",
        a: `Your clients keep access to their portal for ${graceDays} days to download their content.`,
      },
    ],
    final: {
      title: "Your next session starts here.",
      lead: (app: string, days: number) => `Create your account and try ${app} free for ${days} days with every feature.`,
      cta: "Create my account",
    },
    footer: {
      tagline: "Bookings, contracts, invoices and deliveries for photographers and creators.",
      product: "Product",
      account: "Account",
      signIn: "Sign in",
      signUp: "Create account",
      language: "Language",
    },
  },
);
