// Textos de la landing pública y del flujo de reserva (traídos de Dopa Booking,
// src/messages/{es,en}.json). Se usan con useTranslations/getTranslations de
// ./index.ts, que imitan la API de next-intl que usaban esos componentes.
// Generado a partir de los JSON de Booking; los textos propios de Dopa Studio
// se cambiaron por {studio} para que sirvan a cualquier estudio.

export const publicMessages = {
  "es": {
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
        "tagline": ""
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
    }
  },
  "en": {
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
        "tagline": ""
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
    }
  }
} as const;
