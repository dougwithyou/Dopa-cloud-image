import "server-only";
import { defineMessages } from "@/i18n/define";
import type { Locale } from "@/i18n/config";

// Textos de los correos (solo servidor). Las funciones `…Html` reciben valores
// ya escapados; las de texto plano, valores sin escapar.
const emails = defineMessages(
  {
    access: {
      subject: (creator: string) => `${creator} compartió contenido contigo`,
      title: (client: string) => `Hola ${client}`,
      bodyHtml: (creator: string) => `${creator} preparó tus fotos, videos y textos listos para publicar en un portal privado.`,
      button: "Ver mi contenido",
      noteHtml: (creator: string) => `El enlace es personal y caduca en 24 horas. Si caducó, pide a ${creator} que te reenvíe el acceso.`,
      text: (client: string, creator: string, link: string) =>
        `Hola ${client}:\n\n${creator} preparó tu contenido en un portal privado.\nEntra aquí: ${link}\n\nEl enlace es personal y caduca en 24 horas.`,
    },
    recovery: {
      subject: (studio: string) => `Cambia tu contraseña · ${studio}`,
      title: "Cambia tu contraseña",
      bodyHtml: (studio: string) => `Pediste cambiar la contraseña con la que entras a tus galerías de ${studio}.`,
      button: "Elegir contraseña nueva",
      note: "El enlace caduca en 1 hora. Si no lo pediste, ignora este correo: tu contraseña sigue igual.",
      text: (studio: string, link: string) =>
        `Pediste cambiar la contraseña con la que entras a tus galerías de ${studio}.\nElige una nueva aquí: ${link}\n\nEl enlace caduca en 1 hora. Si no lo pediste, ignora este correo.`,
    },
    trial: {
      subject: (app: string, date: string) => `Tu prueba de ${app} termina el ${date}`,
      title: "Tu prueba gratuita termina pronto",
      bodyHtml: (name: string, date: string, price: string, plan: string) =>
        `Hola ${name}, tu prueba termina el <strong>${date}</strong>. Ese día se cobrará <strong>${price} USD</strong> del plan <strong>${plan}</strong> a la tarjeta registrada.`,
      changeHtml: "Si quieres cambiar de plan o cancelar, puedes hacerlo antes de esa fecha.",
      button: "Gestionar suscripción",
      text: (name: string, date: string, price: string, plan: string, link: string) =>
        `Hola ${name}: tu prueba termina el ${date}. Ese día se cobrará ${price} USD del plan ${plan}. Gestiona tu suscripción en ${link}`,
    },
    domainActive: {
      subject: (domain: string) => `Tu dominio ${domain} ya está activo`,
      title: "Tu dominio está listo",
      bodyHtml: (name: string, domain: string) =>
        `Hola ${name}, <strong>${domain}</strong> ya está conectado. Desde ahora, las galerías, el portal y las reservas que envíes a tus clientes se abren en tu dominio, con tu marca.`,
      button: "Ver Marca y dirección",
      text: (name: string, domain: string, link: string) =>
        `Hola ${name}: ${domain} ya está conectado. Los enlaces nuevos que envíes a tus clientes usan tu dominio. Revisa tu configuración en ${link}`,
    },
    waitlistJoined: {
      subject: (app: string) => `Estás en la lista de espera de ${app}`,
      title: "¡Ya tienes tu lugar!",
      bodyHtml: (name: string, position: number) =>
        `Hola ${name}, gracias por sumarte. Hoy estás en el lugar <strong>#${position}</strong>. Vamos abriendo cuentas por tandas y te escribiremos en cuanto sea tu turno.`,
      shareHtml: (days: number) =>
        `¿Quieres entrar antes? Comparte tu enlace con otros fotógrafos: cada persona que se sume con él te adelanta ${days} días en la lista.`,
      button: "Ver mi lugar y mi enlace",
      text: (name: string, position: number, link: string) =>
        `Hola ${name}: estás en el lugar #${position} de la lista de espera. Comparte tu enlace para subir de lugar: ${link}`,
    },
    waitlistInvite: {
      subject: (app: string) => `Tu invitación a ${app} está lista`,
      title: "Es tu turno",
      bodyHtml: (name: string) =>
        `Hola ${name}, ya puedes crear tu cuenta. Como entras entre los primeros, eres <strong>fundador</strong>:`,
      perksHtml: (days: number) =>
        `<ul style="line-height:1.7;padding-left:20px"><li>${days} días de prueba gratis.</li><li>El precio de lanzamiento para siempre, mientras mantengas tu suscripción.</li><li>Acceso directo para darnos ideas y comentarios.</li></ul>`,
      button: "Crear mi cuenta",
      note: "La invitación es personal y funciona con este correo.",
      text: (name: string, days: number, link: string) =>
        `Hola ${name}: ya puedes crear tu cuenta. Como fundador tienes ${days} días gratis y el precio de lanzamiento para siempre. Crea tu cuenta aquí: ${link}`,
    },
    ambassadorReceived: {
      subject: (app: string) => `Recibimos tu solicitud de embajador de ${app}`,
      title: "Gracias por tu solicitud",
      bodyHtml: (name: string) =>
        `Hola ${name}, revisaremos tu perfil y te responderemos por correo en unos días. Mientras tanto, sigue creando: eso es justo lo que buscamos.`,
      text: (name: string) =>
        `Hola ${name}: recibimos tu solicitud para ser embajador. La revisaremos y te responderemos por correo en unos días.`,
    },
    ambassadorApproved: {
      subject: (app: string) => `¡Bienvenido al programa de embajadores de ${app}!`,
      title: "Ya eres parte del equipo",
      bodyHtml: (name: string, tier: string, plan: string, percent: number) =>
        `Hola ${name}, te aprobamos como <strong>${tier}</strong>: tienes el plan ${plan} gratis mientras participes y ganas el ${percent} % de lo que paguen los fotógrafos que se sumen con tu código durante sus primeros 12 meses.`,
      codeHtml: (code: string) => `Tu código es <strong style="font-size:18px;letter-spacing:1px">${code}</strong>.`,
      rulesHtml:
        `<p style="line-height:1.6">Lo que te pedimos:</p><ul style="line-height:1.7;padding-left:20px"><li>Un reel al mes y algunas historias mostrando cómo usas la plataforma.</li><li>Indicar siempre que es una colaboración (por ejemplo "Colaboración pagada" o #ad).</li><li>Revisamos el programa cada 90 días.</li></ul>`,
      button: "Abrir mi panel",
      newAccountNote: "Si aún no tienes cuenta, te llega otro correo con tu invitación para crearla.",
      text: (name: string, tier: string, code: string, percent: number, link: string) =>
        `Hola ${name}: te aprobamos como ${tier}. Tu código es ${code} y ganas el ${percent} % de los pagos de tus referidos durante 12 meses. Te pedimos un reel al mes, historias e indicar siempre que es una colaboración pagada. Tu panel: ${link}`,
    },
    referralReward: {
      subject: "Ganaste un mes gratis",
      title: "¡Gracias por recomendarnos!",
      bodyHtml: (name: string, amount: string) =>
        `Hola ${name}, un fotógrafo que invitaste ya es cliente. Sumamos <strong>${amount}</strong> de saldo a tu cuenta: se descuenta solo de tu próximo cobro.`,
      button: "Ver mis referidos",
      text: (name: string, amount: string, link: string) =>
        `Hola ${name}: un fotógrafo que invitaste ya es cliente. Sumamos ${amount} de saldo a tu cuenta para tu próximo cobro. ${link}`,
    },
    freePlan: {
      downSubject: "Tu cuenta pasó al plan Gratis",
      downTitle: "Ahora estás en el plan Gratis",
      downBodyHtml: (name: string) =>
        `Hola ${name}, tu suscripción terminó y tu cuenta pasó al plan Gratis. Tus galerías y clientes siguen funcionando, con 5 GB de espacio y 1 página de reservas publicada.`,
      overHtml: (used: string, limit: string, date: string) =>
        `Hoy usas <strong>${used}</strong> y el plan Gratis incluye ${limit}. Hasta el <strong>${date}</strong> no puedes subir archivos nuevos; puedes borrar lo que no necesites o volver a un plan de pago. Si después de esa fecha sigues por encima de ${limit}, borraremos automáticamente los archivos más antiguos hasta quedar en ${limit}. Te avisaremos antes.`,
      fitsHtml: "Tus archivos caben en el plan Gratis, así que no tienes que hacer nada.",
      downButton: "Ver mi plan",
      downText: (name: string, over: string, link: string) =>
        `Hola ${name}: tu suscripción terminó y tu cuenta pasó al plan Gratis (5 GB, 1 página de reservas). ${over} Revisa tu plan en ${link}`,
      overText: (used: string, limit: string, date: string) =>
        `Usas ${used} y el plan incluye ${limit}. Si el ${date} sigues por encima, borraremos los archivos más antiguos hasta quedar en ${limit}.`,
      warnSubject: (date: string) => `El ${date} borraremos archivos de tu cuenta`,
      warnTitle: "Tu cuenta sigue por encima de 5 GB",
      warnBodyHtml: (name: string, used: string, limit: string, extra: string, date: string) =>
        `Hola ${name}, usas <strong>${used}</strong> y el plan Gratis incluye ${limit}. El <strong>${date}</strong> borraremos automáticamente unos <strong>${extra}</strong> de tus archivos más antiguos (originales y versiones) para quedar en ${limit}. No se puede deshacer.`,
      warnActionsHtml: "Para evitarlo, descarga y borra lo que no necesites o elige un plan de pago.",
      warnButton: "Elegir un plan",
      warnText: (name: string, used: string, limit: string, extra: string, date: string, link: string) =>
        `Hola ${name}: usas ${used} y el plan Gratis incluye ${limit}. El ${date} borraremos unos ${extra} de tus archivos más antiguos. Para evitarlo, borra archivos o elige un plan de pago: ${link}`,
      doneSubject: "Borramos archivos antiguos de tu cuenta",
      doneTitle: "Tu cuenta quedó dentro de 5 GB",
      doneBodyHtml: (name: string, count: number, freed: string, limit: string) =>
        `Hola ${name}, como pasaron 30 días en el plan Gratis y la cuenta seguía por encima de ${limit}, borramos ${count} ${count === 1 ? "archivo" : "archivos"} (los más antiguos, ${freed} en total). Ya puedes volver a subir archivos.`,
      doneButton: "Ver mi cuenta",
      doneText: (name: string, count: number, freed: string, limit: string, link: string) =>
        `Hola ${name}: borramos ${count} archivos antiguos (${freed}) para que tu cuenta quede dentro de ${limit}. ${link}`,
    },
    paymentFailed: {
      subject: (app: string) => `No pudimos procesar tu pago en ${app}`,
      title: "Problema con tu pago",
      bodyHtml: (name: string, days: number) =>
        `Hola ${name}, el último cobro de tu suscripción falló. Mientras no se resuelva, las subidas nuevas quedan bloqueadas. Tus clientes conservan acceso a sus portales durante ${days} días.`,
      button: "Actualizar método de pago",
      text: (name: string, days: number, link: string) =>
        `Hola ${name}: el último cobro falló. Las subidas están bloqueadas y tus clientes conservan acceso ${days} días. Actualiza tu pago en ${link}`,
    },
    order: {
      viewOrder: "Ver mi pedido",
      confirmSubject: (ref: string) => `Pedido ${ref} recibido`,
      confirmTitle: "¡Gracias por tu pedido!",
      confirmHelloHtml: (buyer: string, business: string) =>
        `Hola ${buyer}, recibimos tu pedido de impresiones de <strong>${business}</strong>.`,
      orderRefHtml: (ref: string) => `Pedido <strong>${ref}</strong>`,
      totalHtml: (total: string) => `<strong>Total: ${total}</strong>`,
      confirmNext: "Lo enviaremos a producción en el laboratorio y te avisaremos cuando salga, con su número de seguimiento.",
      confirmText: (ref: string, business: string, total: string, link: string) =>
        `Recibimos tu pedido ${ref} de ${business}. Total: ${total}. Míralo aquí: ${link}`,
      package: "Paquete",
      shippedSubject: (ref: string) => `Tu pedido ${ref} va en camino`,
      shippedTitle: "Tu pedido va en camino",
      shippedHtml: (buyer: string, ref: string) => `Hola ${buyer}, tu pedido <strong>${ref}</strong> salió del laboratorio.`,
      shippedText: (ref: string, tracking: string) => `Tu pedido ${ref} va en camino. Seguimiento: ${tracking}`,
      refunded: "No pudimos producir tu pedido y te devolvimos el dinero completo. Puede tardar de 5 a 10 días en verse en tu tarjeta.",
      reviewing: "Tuvimos un problema con tu pedido. Lo estamos revisando y te escribiremos pronto.",
      problemSubject: (ref: string, refunded: boolean) => `Pedido ${ref}: ${refunded ? "reembolso" : "estamos revisándolo"}`,
      problemTitle: "Novedades de tu pedido",
      hello: (buyer: string) => `Hola ${buyer}, `,
      problemText: (ref: string, msg: string) => `Pedido ${ref}: ${msg}`,
    },
    sale: {
      subject: (ref: string) => `Nueva venta de impresiones (${ref})`,
      title: "¡Vendiste impresiones!",
      bodyHtml: (business: string, gallery: string) => `${business}, recibiste un pedido en la galería <strong>${gallery}</strong>.`,
      amountsHtml: (total: string, earnings: string) =>
        `Total pagado: <strong>${total}</strong><br>Tu ganancia: <strong>${earnings}</strong>`,
      next: "El laboratorio lo produce y lo envía directo a tu cliente. Recibes tu ganancia cuando el pedido se envía.",
      button: "Ver mis ventas",
      yourGallery: "tu galería",
      text: (ref: string, gallery: string, total: string, earnings: string) =>
        `Nueva venta ${ref} en ${gallery}. Total ${total}, tu ganancia ${earnings}.`,
    },
    // Avisos al fotógrafo sobre disputas, fraude y pausa de cobros. Texto plano (se escapa al enviar).
    risk: {
      source: {
        booking: "una reserva",
        booking_upsell: "los extras de una reserva",
        invoice: "una factura",
        print_order: "un pedido de impresiones",
      },
      hello: (business: string) => `Hola, ${business}:`,
      disputeSubject: (amount: string) => `Un cliente disputó un pago de ${amount}`,
      disputeTitle: "Un cliente abrió una disputa",
      disputeBody: (source: string, amount: string) =>
        `Un cliente le dijo a su banco que no reconoce el pago de ${source} por ${amount}. El banco retuvo ese dinero mientras revisa el caso.`,
      disputeReversed: (amount: string) => `Se descontaron ${amount} de tu saldo de Stripe. Si ganamos la disputa, te los devolvemos automáticamente.`,
      disputeHeld: "Si este pago todavía no te había llegado, se queda retenido hasta que se resuelva la disputa.",
      disputeEvidence: (date: string) =>
        `Ayúdanos a ganarla: responde a este correo antes del ${date} con todo lo que pruebe el servicio (contrato firmado, factura, fotos entregadas, mensajes con el cliente).`,
      disputeEvidenceNoDate: "Ayúdanos a ganarla: responde a este correo lo antes posible con todo lo que pruebe el servicio (contrato firmado, factura, fotos entregadas, mensajes con el cliente).",
      wonSubject: (amount: string) => `Ganamos la disputa de ${amount}`,
      wonTitle: "Disputa ganada",
      wonBody: (source: string, amount: string) => `El banco falló a tu favor en la disputa del pago de ${source} por ${amount}.`,
      wonRestored: (amount: string) => `Te devolvimos ${amount} a tu saldo de Stripe.`,
      lostSubject: (amount: string) => `Se perdió la disputa de ${amount}`,
      lostTitle: "Disputa perdida",
      lostBody: (source: string, amount: string) =>
        `El banco falló a favor del cliente en la disputa del pago de ${source} por ${amount}. El dinero vuelve al cliente.`,
      fraudSubject: (amount: string) => `Reembolsamos un pago de ${amount} por posible fraude`,
      fraudTitle: "Pago reembolsado por posible fraude",
      fraudBody: (source: string, amount: string) =>
        `El banco nos avisó que la tarjeta usada para pagar ${source} (${amount}) podría ser robada. Para evitar un contracargo y su comisión, reembolsamos el pago completo.`,
      fraudReversed: (amount: string) => `Se descontaron ${amount} de tu saldo de Stripe (lo que habías recibido por ese pago).`,
      fraudBookingCancelled: "La reserva quedó cancelada y el horario volvió a estar disponible. No se le envió ningún aviso al cliente.",
      fraudAdvice: "Si el cliente te contacta, pídele que pague de nuevo con otra tarjeta a su nombre.",
      pausedSubject: "Pausamos los cobros de tu estudio",
      pausedTitle: "Cobros pausados",
      pausedBody:
        "Tu estudio recibió varias disputas en poco tiempo, así que pausamos los cobros nuevos (reservas, extras, facturas y tienda) mientras lo revisamos. Lo que ya cobraste no cambia.",
      pausedNext: "Responde a este correo para contarnos qué pasó y reanudarlos lo antes posible.",
      resumedSubject: "Reanudamos los cobros de tu estudio",
      resumedTitle: "Cobros reanudados",
      resumedBody: "Tus clientes ya pueden volver a pagar reservas, extras, facturas y pedidos de la tienda. Gracias por tu paciencia.",
      button: "Abrir mi panel",
    },
  },
  {
    access: {
      subject: (creator: string) => `${creator} shared content with you`,
      title: (client: string) => `Hi ${client}`,
      bodyHtml: (creator: string) => `${creator} prepared your photos, videos and captions, ready to post, in a private portal.`,
      button: "View my content",
      noteHtml: (creator: string) => `This link is personal and expires in 24 hours. If it expired, ask ${creator} to send you access again.`,
      text: (client: string, creator: string, link: string) =>
        `Hi ${client},\n\n${creator} prepared your content in a private portal.\nOpen it here: ${link}\n\nThis link is personal and expires in 24 hours.`,
    },
    recovery: {
      subject: (studio: string) => `Reset your password · ${studio}`,
      title: "Reset your password",
      bodyHtml: (studio: string) => `You asked to change the password you use to see your galleries from ${studio}.`,
      button: "Choose a new password",
      note: "This link expires in 1 hour. If you didn't ask for it, ignore this email: your password stays the same.",
      text: (studio: string, link: string) =>
        `You asked to change the password you use to see your galleries from ${studio}.\nChoose a new one here: ${link}\n\nThis link expires in 1 hour. If you didn't ask for it, ignore this email.`,
    },
    trial: {
      subject: (app: string, date: string) => `Your ${app} trial ends on ${date}`,
      title: "Your free trial ends soon",
      bodyHtml: (name: string, date: string, price: string, plan: string) =>
        `Hi ${name}, your trial ends on <strong>${date}</strong>. That day, <strong>${price} USD</strong> for the <strong>${plan}</strong> plan will be charged to your card on file.`,
      changeHtml: "If you'd like to change plans or cancel, you can do it before that date.",
      button: "Manage subscription",
      text: (name: string, date: string, price: string, plan: string, link: string) =>
        `Hi ${name}: your trial ends on ${date}. That day, ${price} USD for the ${plan} plan will be charged. Manage your subscription at ${link}`,
    },
    domainActive: {
      subject: (domain: string) => `Your domain ${domain} is now active`,
      title: "Your domain is ready",
      bodyHtml: (name: string, domain: string) =>
        `Hi ${name}, <strong>${domain}</strong> is now connected. From now on, the galleries, portal and bookings you send to your clients open on your domain, with your brand.`,
      button: "Open Brand and address",
      text: (name: string, domain: string, link: string) =>
        `Hi ${name}: ${domain} is now connected. New links you send to your clients use your domain. See your settings at ${link}`,
    },
    waitlistJoined: {
      subject: (app: string) => `You're on the ${app} waitlist`,
      title: "You've got your spot!",
      bodyHtml: (name: string, position: number) =>
        `Hi ${name}, thanks for joining. Today you're at spot <strong>#${position}</strong>. We're opening accounts in batches and we'll email you as soon as it's your turn.`,
      shareHtml: (days: number) =>
        `Want in sooner? Share your link with other photographers: every person who joins with it moves you up ${days} days.`,
      button: "See my spot and link",
      text: (name: string, position: number, link: string) =>
        `Hi ${name}: you're at spot #${position} on the waitlist. Share your link to move up: ${link}`,
    },
    waitlistInvite: {
      subject: (app: string) => `Your ${app} invitation is ready`,
      title: "It's your turn",
      bodyHtml: (name: string) =>
        `Hi ${name}, you can now create your account. Since you're among the first, you're a <strong>founder</strong>:`,
      perksHtml: (days: number) =>
        `<ul style="line-height:1.7;padding-left:20px"><li>${days}-day free trial.</li><li>The launch price forever, as long as you keep your subscription.</li><li>A direct line to share ideas and feedback.</li></ul>`,
      button: "Create my account",
      note: "This invitation is personal and works with this email.",
      text: (name: string, days: number, link: string) =>
        `Hi ${name}: you can now create your account. As a founder you get ${days} free days and the launch price forever. Create your account here: ${link}`,
    },
    ambassadorReceived: {
      subject: (app: string) => `We got your ${app} ambassador application`,
      title: "Thanks for applying",
      bodyHtml: (name: string) =>
        `Hi ${name}, we'll review your profile and reply by email within a few days. Meanwhile, keep creating: that's exactly what we're looking for.`,
      text: (name: string) =>
        `Hi ${name}: we got your ambassador application. We'll review it and reply by email within a few days.`,
    },
    ambassadorApproved: {
      subject: (app: string) => `Welcome to the ${app} ambassador program!`,
      title: "You're on the team",
      bodyHtml: (name: string, tier: string, plan: string, percent: number) =>
        `Hi ${name}, you're approved as <strong>${tier}</strong>: you get the ${plan} plan free while you take part, and you earn ${percent}% of what photographers who join with your code pay during their first 12 months.`,
      codeHtml: (code: string) => `Your code is <strong style="font-size:18px;letter-spacing:1px">${code}</strong>.`,
      rulesHtml:
        `<p style="line-height:1.6">What we ask:</p><ul style="line-height:1.7;padding-left:20px"><li>One reel a month and a few stories showing how you use the platform.</li><li>Always disclose the partnership (for example "Paid partnership" or #ad).</li><li>We review the program every 90 days.</li></ul>`,
      button: "Open my dashboard",
      newAccountNote: "If you don't have an account yet, you'll get another email with your invitation to create it.",
      text: (name: string, tier: string, code: string, percent: number, link: string) =>
        `Hi ${name}: you're approved as ${tier}. Your code is ${code} and you earn ${percent}% of your referrals' payments for 12 months. We ask for one reel a month, stories, and to always disclose the paid partnership. Your dashboard: ${link}`,
    },
    referralReward: {
      subject: "You earned a free month",
      title: "Thanks for recommending us!",
      bodyHtml: (name: string, amount: string) =>
        `Hi ${name}, a photographer you invited is now a customer. We added <strong>${amount}</strong> of credit to your account: it comes off your next charge automatically.`,
      button: "See my referrals",
      text: (name: string, amount: string, link: string) =>
        `Hi ${name}: a photographer you invited is now a customer. We added ${amount} of credit to your account for your next charge. ${link}`,
    },
    freePlan: {
      downSubject: "Your account moved to the Free plan",
      downTitle: "You're now on the Free plan",
      downBodyHtml: (name: string) =>
        `Hi ${name}, your subscription ended and your account moved to the Free plan. Your galleries and clients keep working, with 5 GB of storage and 1 published booking page.`,
      overHtml: (used: string, limit: string, date: string) =>
        `You're using <strong>${used}</strong> and the Free plan includes ${limit}. Until <strong>${date}</strong> you can't upload new files; you can delete what you don't need or go back to a paid plan. If you're still over ${limit} after that date, we'll automatically delete your oldest files until you're at ${limit}. We'll warn you first.`,
      fitsHtml: "Your files fit in the Free plan, so there's nothing you need to do.",
      downButton: "View my plan",
      downText: (name: string, over: string, link: string) =>
        `Hi ${name}: your subscription ended and your account moved to the Free plan (5 GB, 1 booking page). ${over} Check your plan at ${link}`,
      overText: (used: string, limit: string, date: string) =>
        `You're using ${used} and the plan includes ${limit}. If you're still over on ${date}, we'll delete your oldest files until you're at ${limit}.`,
      warnSubject: (date: string) => `On ${date} we'll delete files from your account`,
      warnTitle: "Your account is still over 5 GB",
      warnBodyHtml: (name: string, used: string, limit: string, extra: string, date: string) =>
        `Hi ${name}, you're using <strong>${used}</strong> and the Free plan includes ${limit}. On <strong>${date}</strong> we'll automatically delete about <strong>${extra}</strong> of your oldest files (originals and versions) to get you to ${limit}. This can't be undone.`,
      warnActionsHtml: "To avoid it, download and delete what you don't need or choose a paid plan.",
      warnButton: "Choose a plan",
      warnText: (name: string, used: string, limit: string, extra: string, date: string, link: string) =>
        `Hi ${name}: you're using ${used} and the Free plan includes ${limit}. On ${date} we'll delete about ${extra} of your oldest files. To avoid it, delete files or choose a paid plan: ${link}`,
      doneSubject: "We deleted old files from your account",
      doneTitle: "Your account is now within 5 GB",
      doneBodyHtml: (name: string, count: number, freed: string, limit: string) =>
        `Hi ${name}, since 30 days passed on the Free plan and the account was still over ${limit}, we deleted ${count} ${count === 1 ? "file" : "files"} (the oldest ones, ${freed} in total). You can upload files again.`,
      doneButton: "View my account",
      doneText: (name: string, count: number, freed: string, limit: string, link: string) =>
        `Hi ${name}: we deleted ${count} old files (${freed}) so your account is within ${limit}. ${link}`,
    },
    paymentFailed: {
      subject: (app: string) => `We couldn't process your ${app} payment`,
      title: "Problem with your payment",
      bodyHtml: (name: string, days: number) =>
        `Hi ${name}, the last charge for your subscription failed. Until it's resolved, new uploads are blocked. Your clients keep access to their portals for ${days} days.`,
      button: "Update payment method",
      text: (name: string, days: number, link: string) =>
        `Hi ${name}: the last charge failed. Uploads are blocked and your clients keep access for ${days} days. Update your payment at ${link}`,
    },
    order: {
      viewOrder: "View my order",
      confirmSubject: (ref: string) => `Order ${ref} received`,
      confirmTitle: "Thank you for your order!",
      confirmHelloHtml: (buyer: string, business: string) => `Hi ${buyer}, we received your print order from <strong>${business}</strong>.`,
      orderRefHtml: (ref: string) => `Order <strong>${ref}</strong>`,
      totalHtml: (total: string) => `<strong>Total: ${total}</strong>`,
      confirmNext: "We'll send it to production at the lab and let you know when it ships, with its tracking number.",
      confirmText: (ref: string, business: string, total: string, link: string) =>
        `We received your order ${ref} from ${business}. Total: ${total}. View it here: ${link}`,
      package: "Package",
      shippedSubject: (ref: string) => `Your order ${ref} is on its way`,
      shippedTitle: "Your order is on its way",
      shippedHtml: (buyer: string, ref: string) => `Hi ${buyer}, your order <strong>${ref}</strong> has left the lab.`,
      shippedText: (ref: string, tracking: string) => `Your order ${ref} is on its way. Tracking: ${tracking}`,
      refunded: "We couldn't produce your order and refunded the full amount. It may take 5 to 10 days to show on your card.",
      reviewing: "We had a problem with your order. We're looking into it and will write to you soon.",
      problemSubject: (ref: string, refunded: boolean) => `Order ${ref}: ${refunded ? "refund" : "we're looking into it"}`,
      problemTitle: "An update on your order",
      hello: (buyer: string) => `Hi ${buyer}, `,
      problemText: (ref: string, msg: string) => `Order ${ref}: ${msg}`,
    },
    sale: {
      subject: (ref: string) => `New print sale (${ref})`,
      title: "You sold prints!",
      bodyHtml: (business: string, gallery: string) => `${business}, you received an order in the gallery <strong>${gallery}</strong>.`,
      amountsHtml: (total: string, earnings: string) => `Total paid: <strong>${total}</strong><br>Your earnings: <strong>${earnings}</strong>`,
      next: "The lab produces it and ships it straight to your client. You receive your earnings when the order ships.",
      button: "View my sales",
      yourGallery: "your gallery",
      text: (ref: string, gallery: string, total: string, earnings: string) =>
        `New sale ${ref} in ${gallery}. Total ${total}, your earnings ${earnings}.`,
    },
    risk: {
      source: {
        booking: "a booking",
        booking_upsell: "add-ons for a booking",
        invoice: "an invoice",
        print_order: "a print order",
      },
      hello: (business: string) => `Hi ${business},`,
      disputeSubject: (amount: string) => `A client disputed a ${amount} payment`,
      disputeTitle: "A client opened a dispute",
      disputeBody: (source: string, amount: string) =>
        `A client told their bank they don't recognize the payment for ${source} of ${amount}. The bank is holding that money while it reviews the case.`,
      disputeReversed: (amount: string) => `${amount} was taken from your Stripe balance. If we win the dispute, we'll return it automatically.`,
      disputeHeld: "If this payment hadn't reached you yet, it stays on hold until the dispute is resolved.",
      disputeEvidence: (date: string) =>
        `Help us win it: reply to this email before ${date} with anything that proves the service (signed contract, invoice, delivered photos, messages with the client).`,
      disputeEvidenceNoDate: "Help us win it: reply to this email as soon as you can with anything that proves the service (signed contract, invoice, delivered photos, messages with the client).",
      wonSubject: (amount: string) => `We won the ${amount} dispute`,
      wonTitle: "Dispute won",
      wonBody: (source: string, amount: string) => `The bank ruled in your favor on the dispute over the payment for ${source} of ${amount}.`,
      wonRestored: (amount: string) => `We returned ${amount} to your Stripe balance.`,
      lostSubject: (amount: string) => `The ${amount} dispute was lost`,
      lostTitle: "Dispute lost",
      lostBody: (source: string, amount: string) =>
        `The bank ruled in the client's favor on the dispute over the payment for ${source} of ${amount}. The money goes back to the client.`,
      fraudSubject: (amount: string) => `We refunded a ${amount} payment for possible fraud`,
      fraudTitle: "Payment refunded for possible fraud",
      fraudBody: (source: string, amount: string) =>
        `The bank warned us that the card used to pay for ${source} (${amount}) may be stolen. To avoid a chargeback and its fee, we refunded the full payment.`,
      fraudReversed: (amount: string) => `${amount} was taken from your Stripe balance (what you had received for that payment).`,
      fraudBookingCancelled: "The booking was cancelled and the time slot is available again. The client was not notified.",
      fraudAdvice: "If the client contacts you, ask them to pay again with another card in their own name.",
      pausedSubject: "We paused your studio's payments",
      pausedTitle: "Payments paused",
      pausedBody:
        "Your studio received several disputes in a short time, so we paused new payments (bookings, add-ons, invoices and store) while we review it. Money you already collected is not affected.",
      pausedNext: "Reply to this email to tell us what happened so we can resume them as soon as possible.",
      resumedSubject: "We resumed your studio's payments",
      resumedTitle: "Payments resumed",
      resumedBody: "Your clients can pay for bookings, add-ons, invoices and store orders again. Thanks for your patience.",
      button: "Open my dashboard",
    },
  },
);

export function emailText(locale: Locale) {
  return emails[locale];
}
