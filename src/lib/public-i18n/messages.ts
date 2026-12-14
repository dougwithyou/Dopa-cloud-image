// Textos de la landing pública y del flujo de reserva (traídos de Dopa Booking,
// src/messages/{es,en}.json). Se usan con useTranslations/getTranslations de
// ./index.ts, que imitan la API de next-intl que usaban esos componentes.
// Generado a partir de los JSON de Booking; los textos propios de Dopa Studio
// se cambiaron por {studio} para que sirvan a cualquier estudio.

export const publicMessages = {
  "es": {
    "website": {
      "metaTitle": "{studio} · Fotografía",
      "navAbout": "Sobre mí",
      "navSessions": "Sesiones",
      "navPortfolio": "Portafolio",
      "navContact": "Contacto",
      "menuOpen": "Abrir menú",
      "menuClose": "Cerrar menú",
      "book": "Reservar",
      "seeSessions": "Ver sesiones",
      "seePortfolio": "Ver portafolio",
      "from": "Desde {price}",
      "welcome": "Bienvenidos",
      "aboutEyebrow": "Sobre mí",
      "aboutHeading": "Hola, soy {studio}",
      "sessionsEyebrow": "Sesiones",
      "sessionsHeading": "Lo que ofrezco",
      "portfolioEyebrow": "Portafolio",
      "portfolioHeading": "Trabajo reciente",
      "testimonialsEyebrow": "Testimonios",
      "testimonialsHeading": "Lo que dicen",
      "contactEyebrow": "Contacto",
      "contactHeading": "Hablemos de tu sesión",
      "contactBody": "Escríbeme o reserva directamente tu sesión.",
      "formName": "Nombre",
      "formEmail": "Correo",
      "formPhone": "Teléfono (opcional)",
      "formMessage": "Mensaje",
      "formMessagePlaceholder": "Cuéntame qué sesión te interesa, fechas posibles o cualquier pregunta.",
      "formSend": "Enviar mensaje",
      "formSending": "Enviando…",
      "formSent": "¡Gracias! Recibimos tu mensaje y te responderemos pronto.",
      "formError": "No se pudo enviar. Revisa los datos e inténtalo de nuevo.",
      "formPreview": "Vista previa: el formulario funciona en la página publicada.",
      "photos": "{count} fotos",
      "rights": "Todos los derechos reservados",
      "bookSession": "Reservar sesión",
      "upTo": "Hasta {count} personas",
      "terms": "Términos",
      "privacy": "Privacidad",
      "people": "Personas",
      "price": "Precio",
      "upToShort": "Hasta {count}",
      "faqEyebrow": "Preguntas",
      "faqHeading": "Dudas comunes",
      "all": "Todo",
      "menu": "Menú",
      "followMe": "Sígueme",
      "offerings": "Lo que hago",
      "explore": "Ver mi trabajo",
      "myWork": "Mis trabajos"
    },
    "portfolio": {
      "metaTitle": "Portafolio · {studio}",
      "metaDescription": "Fotografías de {studio}.",
      "eyebrow": "Portafolio",
      "title": "Nuestro **trabajo**",
      "all": "Todo",
      "photos": "{count} fotos",
      "open": "Ver foto",
      "close": "Cerrar",
      "prev": "Anterior",
      "next": "Siguiente",
      "ctaEyebrow": "¿Te gusta lo que ves?",
      "ctaTitle": "Reserva tu **sesión**",
      "cta": "Ver sesiones",
      "nav": "Portafolio",
      "sessions": "Sesiones"
    },
    "home": {
      "metaTitle": "{studio} — Sesiones de fotos",
      "eyebrow": "Reserva tu sesión",
      "title": "Elige tu **sesión**",
      "lead": "Sesiones de fotos para familias, parejas y los momentos que quieres guardar. Elige una, mira los detalles y aparta tu fecha en minutos.",
      "placeholderTitle": "{studio}",
      "placeholderBody": "Pronto publicaremos nuevas sesiones. Mientras tanto, cuéntanos qué sesión te gustaría abajo.",
      "discountBadge": "{value} de descuento · {code}",
      "upTo": "hasta {count} personas",
      "cta": "Ver sesión",
      "requestEyebrow": "¿No ves la que buscas?",
      "requestTitle": "Pide tu sesión **ideal**",
      "requestLead": "Cuéntanos qué tipo de sesión tienes en mente y para cuándo. Te escribimos con disponibilidad y precio.",
      "form": {
        "sessionType": "Tipo de sesión",
        "sessionTypePlaceholder": "Ej.: maternidad, cumpleaños, retrato profesional…",
        "date": "Fecha estimada",
        "firstName": "Nombre",
        "lastName": "Apellido",
        "email": "Correo",
        "phone": "Teléfono",
        "submit": "Enviar solicitud",
        "sending": "Enviando…",
        "success": "¡Gracias! Recibimos tu solicitud y te escribiremos pronto. Revisa tu correo: te enviamos una confirmación.",
        "error": "No pudimos enviar tu solicitud. Intenta de nuevo en un momento."
      }
    },
    "landing": {
      "tpl": {
        "menu": "Abrir menú",
        "close": "Cerrar menú",
        "photos": "Fotos",
        "book": "Reservar",
        "pickDate": "Elige tu fecha",
        "bookOn": "Reservar el {date}",
        "bookAt": "Reservar a las {time}",
        "pickTime": "{date} · elige la hora",
        "freeDates": "{count} fechas libres",
        "spotsLeft": "cupos libres",
        "reserveSpot": "Apartar mi cupo",
        "chooseDate": "Elegir fecha",
        "session": "Sesión",
        "withExtra": "Con {name}",
        "step1Title": "Reserva antes del nacimiento",
        "step1Body": "Con tu fecha probable de parto",
        "step2Title": "Avísanos cuando nazca",
        "step2Body": "Agendamos entre los días 5 y 14",
        "step3Title": "Una sesión tranquila",
        "step3Body": "A ritmo del bebé",
        "newbornCta": "Reservar con mi fecha de parto",
        "weekdays": "D,L,M,M,J,V,S"
      },
      "topmark": {
        "region": ""
      },
      "hero": {
        "headlineFallback": "Tu sesión, **capturada** con cuidado.",
        "ctaPrimaryDefault": "Reservar mi sesión",
        "ctaSecondaryDefault": "Ver sesiones anteriores",
        "scrollCue": "Desliza"
      },
      "gallery": {
        "eyebrow": "Últimas sesiones",
        "headingDefault": "Momentos **reales**, luz real.",
        "close": "Cerrar",
        "prev": "Anterior",
        "next": "Siguiente"
      },
      "testimonials": {
        "eyebrow": "Palabras de clientes",
        "heading": "Confianza **construida** sesión a sesión."
      },
      "about": {
        "eyebrow": "Quiénes somos",
        "signature": "{studio}"
      },
      "closer": {
        "eyebrow": "Última oportunidad",
        "headingDefault": "Tu sesión, **con descuento**.",
        "ticketLabel": "{value} de descuento · aplicado automáticamente",
        "hours": "Horas",
        "minutes": "Min",
        "seconds": "Seg",
        "cta": "Reservar mi fecha ahora",
        "useCode": "Usa el código",
        "priceUpTo": "Sesión para hasta {count} personas",
        "priceExtraPerson": "+ {price} por persona adicional",
        "includedTitle": "Qué incluye"
      },
      "footer": {
        "tagline": "",
        "terms": "Términos",
        "privacy": "Privacidad"
      },
      "music": {
        "play": "Activar música",
        "mute": "Silenciar música",
        "hint": "Toca para activar la música"
      },
      "banner": {
        "off": "{value} de descuento",
        "code": "Usa el código",
        "endsIn": "Termina en",
        "cta": "Reservar ahora"
      },
      "extras": {
        "eyebrow": "Extras",
        "heading": "Hazla aún más **especial**",
        "note": "Complementos opcionales que puedes agregar al reservar tu sesión."
      }
    },
    "booking": {
      "title": "Reserva tu sesión",
      "steps": {
        "location": "Ubicación",
        "datetime": "Fecha y hora",
        "contact": "Tus datos",
        "checkout": "Confirmar"
      },
      "location": {
        "heading": "Elige una ubicación",
        "empty": "No hay ubicaciones disponibles para esta sesión en este momento.",
        "next": "Continuar"
      },
      "datetime": {
        "heading": "Elige fecha y hora",
        "back": "Atrás",
        "loading": "Cargando horarios disponibles…",
        "empty": "No hay horarios disponibles en esta ubicación — prueba con otra ubicación.",
        "error": "No pudimos cargar la disponibilidad. Intenta de nuevo.",
        "retry": "Reintentar",
        "selectDate": "Selecciona una fecha",
        "selectTime": "Selecciona una hora",
        "next": "Continuar",
        "taken": "Ocupado",
        "tzNote": "Horarios en la hora del estudio ({tz})."
      },
      "contact": {
        "heading": "Tus datos",
        "back": "Atrás",
        "name": "Nombre completo",
        "namePlaceholder": "Ej. María López",
        "email": "Correo electrónico",
        "emailPlaceholder": "tu@correo.com",
        "phone": "Teléfono",
        "phonePlaceholder": "(555) 555-5555",
        "phoneHint": "Incluye el indicativo del país si no estás en el mismo país del estudio. Podemos enviarte recordatorios de tu sesión por SMS; responde STOP para no recibir más.",
        "submit": "Reservar mi cupo",
        "submitting": "Reservando tu cupo…",
        "errorRequired": "Por favor completa todos los campos.",
        "errorEmail": "Por favor ingresa un correo electrónico válido.",
        "errorGeneric": "Algo salió mal. Intenta de nuevo.",
        "errorConflict": "Alguien acaba de reservar ese horario — por favor elige otro."
      },
      "checkout": {
        "heading": "Ya casi",
        "holdNotice": "Tu horario está reservado por:",
        "expired": "Tu reserva temporal expiró. Por favor elige un nuevo horario.",
        "proceed": "Continuar al pago",
        "processing": "Redirigiendo al pago…",
        "chooseAgain": "Elegir un nuevo horario",
        "errorGeneric": "Algo salió mal al iniciar el pago. Intenta de nuevo.",
        "extrasTitle": "Extras opcionales",
        "extrasSubtitle": "Agrégalos ahora y paga todo junto.",
        "add": "Agregar",
        "added": "Agregado",
        "remove": "Quitar",
        "ticketTitle": "Tu pedido",
        "session": "Sesión de fotos",
        "total": "Total",
        "codePlaceholder": "Código de descuento",
        "codeApply": "Aplicar",
        "codeRemove": "Quitar",
        "codeApplied": "Código {code} aplicado ({value} de descuento)",
        "codeInvalid": "Ese código no es válido o ya expiró.",
        "partySizeTitle": "¿Cuántas personas participarán?",
        "partySizeHint": "El precio incluye hasta {included} personas. Cada persona adicional cuesta {price}.",
        "partySizeLess": "Una persona menos",
        "partySizeMore": "Una persona más",
        "person": "persona",
        "people": "personas",
        "partySizeMax": "Para más de {max} personas, escríbenos antes de reservar.",
        "partySizeRequired": "Indícanos cuántas personas participarán para continuar.",
        "extraPeople": "Personas adicionales"
      },
      "summary": {
        "location": "Ubicación",
        "when": "Cuándo"
      }
    },
    "upsell": {
      "title": "Agrega a tu sesión",
      "subtitle": "Algunos favoritos de clientes anteriores — completamente opcional.",
      "qty": "Cant.",
      "continue": "Continuar al pago",
      "processing": "Redirigiendo al pago…",
      "skip": "No, gracias, continuar sin agregar",
      "empty": "No hay extras disponibles por ahora.",
      "loading": "Cargando…",
      "errorGeneric": "Algo salió mal. Intenta de nuevo."
    },
    "questionnaire": {
      "eyebrow": "Antes de tu sesión",
      "title": "Cuéntanos un poco más",
      "lead": "Tus respuestas nos ayudan a preparar una sesión a tu medida. Toma 2 minutos.",
      "required": "Obligatoria",
      "send": "Enviar respuestas",
      "update": "Actualizar respuestas",
      "sending": "Enviando…",
      "sent": "¡Gracias! Recibimos tus respuestas.",
      "sentEdit": "Puedes cambiarlas cuando quieras desde este mismo enlace.",
      "missing": "Responde las preguntas obligatorias.",
      "error": "No se pudo enviar. Inténtalo de nuevo.",
      "cta": "Responder el cuestionario",
      "done": "Cuestionario respondido"
    },
    "confirmation": {
      "title": "¡Ya estás reservado/a!",
      "body": "Gracias — no podemos esperar a trabajar contigo. Una confirmación va en camino a tu correo, y te contactaremos con cualquier detalle que necesites antes de tu sesión.",
      "bookingLabel": "Referencia de reserva",
      "backHome": "Volver a {studio}"
    },
    "notFound": {
      "title": "Página no encontrada",
      "body": "Esta sesión pudo haber terminado, o el enlace no es correcto. Consulta con tu fotógrafo para obtener el enlace de reserva más reciente.",
      "backHome": "Volver al inicio"
    },
    "contracts": {
      "loading": "Cargando contrato…",
      "intake": {
        "subtitle": "Antes de ver el contrato, cuéntanos quién eres.",
        "continue": "Continuar",
        "edit": "Editar"
      },
      "notFound": {
        "title": "Contrato no encontrado",
        "body": "Este enlace puede ser incorrecto, o el contrato aún no está listo para verse. Consulta con tu fotógrafo el enlace vigente."
      },
      "void": {
        "title": "Este contrato ya no es válido",
        "body": "Contacta a tu fotógrafo si crees que esto es un error."
      },
      "signed": {
        "title": "Firmado",
        "body": "Este contrato fue firmado por {name} el {date}.",
        "download": "Descargar PDF firmado"
      },
      "form": {
        "heading": "Revisa y firma",
        "nameLabel": "Nombre legal completo",
        "namePlaceholder": "Jane Doe",
        "emailLabel": "Correo electrónico",
        "emailPlaceholder": "jane@example.com",
        "emailRequired": "Por favor escribe un correo electrónico válido.",
        "idLabel": "Número de identificación (opcional)",
        "idPlaceholder": "Licencia o pasaporte #",
        "signatureLabel": "Firma",
        "signatureClear": "Borrar",
        "signatureRequired": "Por favor firma arriba antes de continuar.",
        "nameRequired": "Por favor escribe tu nombre legal completo.",
        "submit": "Firmar contrato",
        "submitting": "Enviando…",
        "errorGeneric": "Algo salió mal al enviar tu firma. Intenta de nuevo.",
        "errorAlreadySigned": "Este contrato ya fue firmado.",
        "disclaimer": "Al firmar arriba, aceptas los términos de este contrato. Tu nombre, firma, dirección IP y la fecha/hora quedarán registrados como prueba del acuerdo.",
        "signHere": "Firma aquí"
      },
      "confirmationTitle": "¡Contrato firmado!",
      "confirmationBody": "Gracias — se envió una copia al estudio. Puedes descargar tu copia firmada abajo.",
      "download": "Descargar PDF firmado",
      "providerSignedBy": "Firmado por {name} en representación de {studio}"
    }
  },
  "en": {
    "website": {
      "metaTitle": "{studio} · Photography",
      "navAbout": "About",
      "navSessions": "Sessions",
      "navPortfolio": "Portfolio",
      "navContact": "Contact",
      "menuOpen": "Open menu",
      "menuClose": "Close menu",
      "book": "Book",
      "seeSessions": "See sessions",
      "seePortfolio": "See portfolio",
      "from": "From {price}",
      "welcome": "Welcome",
      "aboutEyebrow": "About",
      "aboutHeading": "Hi, I'm {studio}",
      "sessionsEyebrow": "Sessions",
      "sessionsHeading": "What I offer",
      "portfolioEyebrow": "Portfolio",
      "portfolioHeading": "Recent work",
      "testimonialsEyebrow": "Testimonials",
      "testimonialsHeading": "Kind words",
      "contactEyebrow": "Contact",
      "contactHeading": "Let's talk about your session",
      "contactBody": "Send me a message or book your session directly.",
      "formName": "Name",
      "formEmail": "Email",
      "formPhone": "Phone (optional)",
      "formMessage": "Message",
      "formMessagePlaceholder": "Tell me which session you're interested in, possible dates or any questions.",
      "formSend": "Send message",
      "formSending": "Sending…",
      "formSent": "Thank you! We got your message and will reply soon.",
      "formError": "Couldn't send it. Check your details and try again.",
      "formPreview": "Preview: the form works on the published page.",
      "photos": "{count} photos",
      "rights": "All rights reserved",
      "bookSession": "Book a session",
      "upTo": "Up to {count} people",
      "terms": "Terms",
      "privacy": "Privacy",
      "people": "People",
      "price": "Price",
      "upToShort": "Up to {count}",
      "faqEyebrow": "FAQ",
      "faqHeading": "Common questions",
      "all": "All",
      "menu": "Menu",
      "followMe": "Follow me",
      "offerings": "What I do",
      "explore": "See my work",
      "myWork": "My work"
    },
    "portfolio": {
      "metaTitle": "Portfolio · {studio}",
      "metaDescription": "Photography by {studio}.",
      "eyebrow": "Portfolio",
      "title": "Our **work**",
      "all": "All",
      "photos": "{count} photos",
      "open": "View photo",
      "close": "Close",
      "prev": "Previous",
      "next": "Next",
      "ctaEyebrow": "Like what you see?",
      "ctaTitle": "Book your **session**",
      "cta": "See sessions",
      "nav": "Portfolio",
      "sessions": "Sessions"
    },
    "home": {
      "metaTitle": "{studio} — Photo sessions",
      "eyebrow": "Book your session",
      "title": "Choose your **session**",
      "lead": "Photo sessions for families, couples and the moments you want to keep. Pick one, see the details and save your date in minutes.",
      "placeholderTitle": "{studio}",
      "placeholderBody": "New sessions are coming soon. Meanwhile, tell us below what session you'd like.",
      "discountBadge": "{value} off · {code}",
      "upTo": "up to {count} people",
      "cta": "See session",
      "requestEyebrow": "Don't see what you're looking for?",
      "requestTitle": "Request your **ideal** session",
      "requestLead": "Tell us what kind of session you have in mind and when. We'll get back to you with availability and pricing.",
      "form": {
        "sessionType": "Session type",
        "sessionTypePlaceholder": "E.g. maternity, birthday, professional headshots…",
        "date": "Estimated date",
        "firstName": "First name",
        "lastName": "Last name",
        "email": "Email",
        "phone": "Phone",
        "submit": "Send request",
        "sending": "Sending…",
        "success": "Thanks! We got your request and will be in touch soon. Check your inbox for a confirmation.",
        "error": "We couldn't send your request. Please try again in a moment."
      }
    },
    "landing": {
      "tpl": {
        "menu": "Open menu",
        "close": "Close menu",
        "photos": "Photos",
        "book": "Book",
        "pickDate": "Pick your date",
        "bookOn": "Book {date}",
        "bookAt": "Book at {time}",
        "pickTime": "{date} · pick a time",
        "freeDates": "{count} open dates",
        "spotsLeft": "spots left",
        "reserveSpot": "Save my spot",
        "chooseDate": "Choose a date",
        "session": "Session",
        "withExtra": "With {name}",
        "step1Title": "Book before the birth",
        "step1Body": "With your due date",
        "step2Title": "Let us know when baby arrives",
        "step2Body": "We schedule between days 5 and 14",
        "step3Title": "A calm session",
        "step3Body": "At baby's pace",
        "newbornCta": "Book with my due date",
        "weekdays": "S,M,T,W,T,F,S"
      },
      "topmark": {
        "region": ""
      },
      "hero": {
        "headlineFallback": "Your session, **beautifully** captured.",
        "ctaPrimaryDefault": "Book my session",
        "ctaSecondaryDefault": "See past sessions",
        "scrollCue": "Scroll"
      },
      "gallery": {
        "eyebrow": "Latest sessions",
        "headingDefault": "Real **moments**, real light.",
        "close": "Close",
        "prev": "Previous",
        "next": "Next"
      },
      "testimonials": {
        "eyebrow": "Client words",
        "heading": "Trust **built** session by session."
      },
      "about": {
        "eyebrow": "Who we are",
        "signature": "{studio}"
      },
      "closer": {
        "eyebrow": "Last chance",
        "headingDefault": "Your session, **with a discount**.",
        "ticketLabel": "{value} off · applied automatically",
        "hours": "Hours",
        "minutes": "Min",
        "seconds": "Sec",
        "cta": "Book my date now",
        "useCode": "Use code",
        "priceUpTo": "Session for up to {count} people",
        "priceExtraPerson": "+ {price} per additional person",
        "includedTitle": "What's included"
      },
      "footer": {
        "tagline": "",
        "terms": "Terms",
        "privacy": "Privacy"
      },
      "music": {
        "play": "Play music",
        "mute": "Mute music",
        "hint": "Tap to play music"
      },
      "banner": {
        "off": "{value} off",
        "code": "Use code",
        "endsIn": "Ends in",
        "cta": "Book now"
      },
      "extras": {
        "eyebrow": "Extras",
        "heading": "Make it even more **special**",
        "note": "Optional add-ons you can include when you book your session."
      }
    },
    "booking": {
      "title": "Book your session",
      "steps": {
        "location": "Location",
        "datetime": "Date & time",
        "contact": "Your info",
        "checkout": "Confirm"
      },
      "location": {
        "heading": "Choose a location",
        "empty": "No locations are available for this session right now.",
        "next": "Continue"
      },
      "datetime": {
        "heading": "Pick a date & time",
        "back": "Back",
        "loading": "Loading available times…",
        "empty": "No open times at this location right now — try another location.",
        "error": "We couldn't load availability. Please try again.",
        "retry": "Retry",
        "selectDate": "Select a date",
        "selectTime": "Select a time",
        "next": "Continue",
        "taken": "Taken",
        "tzNote": "Times are in the studio's time zone ({tz})."
      },
      "contact": {
        "heading": "Your info",
        "back": "Back",
        "name": "Full name",
        "namePlaceholder": "Jane Doe",
        "email": "Email",
        "emailPlaceholder": "you@example.com",
        "phone": "Phone",
        "phonePlaceholder": "(555) 555-5555",
        "phoneHint": "Include your country code if you're not in the studio's country. We may text you reminders about your session; reply STOP to opt out.",
        "submit": "Hold my spot",
        "submitting": "Holding your spot…",
        "errorRequired": "Please fill in all fields.",
        "errorEmail": "Please enter a valid email address.",
        "errorGeneric": "Something went wrong. Please try again.",
        "errorConflict": "Someone just booked that time — please pick another."
      },
      "checkout": {
        "heading": "Almost there",
        "holdNotice": "Your time is held for:",
        "expired": "Your hold has expired. Please pick a new time.",
        "proceed": "Proceed to payment",
        "processing": "Redirecting to payment…",
        "chooseAgain": "Choose a new time",
        "errorGeneric": "Something went wrong starting checkout. Please try again.",
        "extrasTitle": "Optional extras",
        "extrasSubtitle": "Add them now and pay for everything together.",
        "add": "Add",
        "added": "Added",
        "remove": "Remove",
        "ticketTitle": "Your order",
        "session": "Photo session",
        "total": "Total",
        "codePlaceholder": "Discount code",
        "codeApply": "Apply",
        "codeRemove": "Remove",
        "codeApplied": "Code {code} applied ({value} off)",
        "codeInvalid": "That code isn’t valid or has expired.",
        "partySizeTitle": "How many people are coming?",
        "partySizeHint": "The price includes up to {included} people. Each additional person is {price}.",
        "partySizeLess": "One fewer person",
        "partySizeMore": "One more person",
        "person": "person",
        "people": "people",
        "partySizeMax": "For more than {max} people, contact us before booking.",
        "partySizeRequired": "Tell us how many people are coming to continue.",
        "extraPeople": "Additional people"
      },
      "summary": {
        "location": "Location",
        "when": "When"
      }
    },
    "upsell": {
      "title": "Add to your session",
      "subtitle": "A few favorites from past clients — entirely optional.",
      "qty": "Qty",
      "continue": "Continue to payment",
      "processing": "Redirecting to payment…",
      "skip": "No thanks, skip this",
      "empty": "No add-ons available right now.",
      "loading": "Loading…",
      "errorGeneric": "Something went wrong. Please try again."
    },
    "questionnaire": {
      "eyebrow": "Before your session",
      "title": "Tell us a bit more",
      "lead": "Your answers help us plan a session that fits you. It takes 2 minutes.",
      "required": "Required",
      "send": "Send answers",
      "update": "Update answers",
      "sending": "Sending…",
      "sent": "Thank you! We got your answers.",
      "sentEdit": "You can change them anytime from this same link.",
      "missing": "Please answer the required questions.",
      "error": "Couldn't send it. Please try again.",
      "cta": "Answer the questionnaire",
      "done": "Questionnaire answered"
    },
    "confirmation": {
      "title": "You're booked!",
      "body": "Thank you — we can't wait to work with you. A confirmation is on its way to your inbox, and we'll be in touch with any details you need before your session.",
      "bookingLabel": "Booking reference",
      "backHome": "Back to {studio}"
    },
    "notFound": {
      "title": "Page not found",
      "body": "This session may have wrapped up, or the link is off. Check back with your photographer for the latest booking link.",
      "backHome": "Back home"
    },
    "contracts": {
      "loading": "Loading contract…",
      "intake": {
        "subtitle": "Before you view the contract, let us know who you are.",
        "continue": "Continue",
        "edit": "Edit"
      },
      "notFound": {
        "title": "Contract not found",
        "body": "This link may be incorrect, or the contract isn't ready to view yet. Check with your photographer for the current link."
      },
      "void": {
        "title": "This contract is no longer valid",
        "body": "Reach out to your photographer if you believe this is a mistake."
      },
      "signed": {
        "title": "Signed",
        "body": "This contract was signed by {name} on {date}.",
        "download": "Download signed PDF"
      },
      "form": {
        "heading": "Review & sign",
        "nameLabel": "Full legal name",
        "namePlaceholder": "Jane Doe",
        "emailLabel": "Email address",
        "emailPlaceholder": "jane@example.com",
        "emailRequired": "Please enter a valid email address.",
        "idLabel": "ID number (optional)",
        "idPlaceholder": "Driver's license or passport #",
        "signatureLabel": "Signature",
        "signatureClear": "Clear",
        "signatureRequired": "Please sign above before submitting.",
        "nameRequired": "Please enter your full legal name.",
        "submit": "Sign contract",
        "submitting": "Submitting…",
        "errorGeneric": "Something went wrong submitting your signature. Please try again.",
        "errorAlreadySigned": "This contract has already been signed.",
        "disclaimer": "By signing above, you agree to the terms of this contract. Your name, signature, IP address, and the date/time will be recorded as proof of agreement.",
        "signHere": "Sign here"
      },
      "confirmationTitle": "Contract signed!",
      "confirmationBody": "Thank you — a copy has been sent to the studio. You can download your signed copy below.",
      "download": "Download signed PDF",
      "providerSignedBy": "Signed by {name} on behalf of {studio}"
    }
  }
} as const;
