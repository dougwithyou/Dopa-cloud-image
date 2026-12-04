"""Genera los archivos de impresión de Hi Dopa Studio (franelas y vaso Yeti).

Reconstruye en vector el logo oficial (sello DP + "Hi Dopa Studio" + "PHOTO & VIDEO",
apilado y horizontal) con las proporciones de los PNG de marca, y arma con él las
piezas de franela y vaso. Todo sale sin fuentes ni máscaras: texto convertido a
trazos y el sello como un solo trazado compuesto (evenodd), apto para serigrafía,
DTF, bordado y grabado láser.

Uso: python3 -B branding/merch/generar.py   (requiere fonttools y cairosvg)
Unidades internas: 100 = 1 pulgada.
"""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, "archivos")
F = "/usr/share/fonts/opentype/inter/InterDisplay-{}.otf"

# Sello DP (caja 64x64 de src/components/logo.tsx), contorneado: cuadro + letras caladas.
SELLO_D = ("M15 0H49A15 15 0 0 1 64 15V49A15 15 0 0 1 49 64H15A15 15 0 0 1 0 49V15A15 15 0 0 1 15 0Z"
           "M15.5 11H33A21.5 21.5 0 0 1 33 54H15.5A2.5 2.5 0 0 1 13 51.5V13.5A2.5 2.5 0 0 1 15.5 11Z"
           "M23 16H33A16.5 16.5 0 0 1 33 49H23V36H30A7.5 7.5 0 0 0 30 21H23Z")


class Texto:
    """Texto trazado. Origen: borde izquierdo de la tinta, base de las mayúsculas en y=0."""
    def __init__(self, texto, peso, tracking=0.0):
        f = TTFont(F.format(peso))
        gs, cmap = f.getGlyphSet(), f.getBestCmap()
        upm, self.cap = f["head"].unitsPerEm, f["OS/2"].sCapHeight
        pen, bp, x = SVGPathPen(gs), BoundsPen(gs), 0
        for ch in texto:
            g = gs[cmap[ord(ch)]]
            g.draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
            g.draw(TransformPen(bp, (1, 0, 0, 1, x, 0)))
            x += g.width + tracking * upm
        self.d = pen.getCommands()
        self.xmin, ymin, xmax, _ = bp.bounds
        self.ancho_u = xmax - self.xmin
        self.desc_u = -ymin  # lo que baja de la línea base (la p de Dopa)

    def ancho(self, cap):
        return self.ancho_u * cap / self.cap

    def svg(self, x, y_cap, cap, color):
        """x = borde izquierdo; y_cap = alto de la parte superior de las mayúsculas."""
        s = cap / self.cap
        return (f'<path transform="translate({x:.2f} {y_cap + cap:.2f}) scale({s:.6f}) '
                f'translate({-self.xmin:.1f} 0)" fill="{color}" d="{self.d}"/>')


HI_DOPA = Texto("Hi Dopa", "Bold", -0.01)
STUDIO = Texto("Studio", "Regular", -0.01)
PHOTO = Texto("PHOTO & VIDEO", "Regular", 0.42)
MONO = {}  # textos chicos del visor


def chico(t, peso="Medium", tr=0.14):
    k = (t, peso, tr)
    if k not in MONO:
        MONO[k] = Texto(t, peso, tr)
    return MONO[k]


ESPACIO = 0.32  # separación entre "Hi Dopa" y "Studio", en altos de mayúscula


def marca_ancho(cap):
    return HI_DOPA.ancho(cap) + ESPACIO * cap + STUDIO.ancho(cap)


def marca(x, y_cap, cap, color):
    return (HI_DOPA.svg(x, y_cap, cap, color)
            + STUDIO.svg(x + HI_DOPA.ancho(cap) + ESPACIO * cap, y_cap, cap, color))


def sello(x, y, lado, color):
    return (f'<path transform="translate({x:.2f} {y:.2f}) scale({lado / 64:.6f})" fill="{color}" '
            f'fill-rule="evenodd" d="{SELLO_D}"/>')


# --- Logos (proporciones medidas sobre los PNG oficiales) ----------------------
def apilado(cx, top, ancho_marca, color, con_linea=True):
    """Sello arriba, Hi Dopa Studio, PHOTO & VIDEO. Centrado en cx. Devuelve (svg, alto)."""
    cap = ancho_marca / marca_ancho(1)
    S = cap / 0.263
    out = [sello(cx - S / 2, top, S, color)]
    y = top + S + 0.247 * S
    out.append(marca(cx - ancho_marca / 2, y, cap, color))
    y += cap
    if con_linea:
        c2 = 0.36 * cap
        w2 = PHOTO.ancho(c2)
        y += 0.174 * S
        out.append(PHOTO.svg(cx - w2 / 2, y, c2, color))
        y += c2
    else:
        y += cap * HI_DOPA.desc_u / HI_DOPA.cap
    return "".join(out), y - top


def horizontal(x, top, S, color):
    """Sello a la izquierda, texto a la derecha. Devuelve (svg, ancho, alto)."""
    cap, c2 = 0.309 * S, 0.103 * S
    tx = x + S * 1.269
    out = sello(x, top, S, color) + marca(tx, top + 0.197 * S, cap, color) + PHOTO.svg(tx, top + 0.719 * S, c2, color)
    return out, S * 1.269 + max(marca_ancho(cap), PHOTO.ancho(c2)), S


def horizontal_ancho(S):
    return S * 1.269 + max(marca_ancho(0.309 * S), PHOTO.ancho(0.103 * S))


# --- Instagram ---------------------------------------------------------------
INSTAGRAM = "hidopastudio"  # sin @: el ícono ya dice que es Instagram
WEB = "www.hidopastudio.com"


def _rrect(x, y, w, r):
    return (f"M{x + r:.2f} {y:.2f}H{x + w - r:.2f}A{r:.2f} {r:.2f} 0 0 1 {x + w:.2f} {y + r:.2f}"
            f"V{y + w - r:.2f}A{r:.2f} {r:.2f} 0 0 1 {x + w - r:.2f} {y + w:.2f}H{x + r:.2f}"
            f"A{r:.2f} {r:.2f} 0 0 1 {x:.2f} {y + w - r:.2f}V{y + r:.2f}A{r:.2f} {r:.2f} 0 0 1 {x + r:.2f} {y:.2f}Z")


def _circ(cx, cy, r):
    return f"M{cx - r:.2f} {cy:.2f}A{r:.2f} {r:.2f} 0 1 0 {cx + r:.2f} {cy:.2f}A{r:.2f} {r:.2f} 0 1 0 {cx - r:.2f} {cy:.2f}Z"


def icono_instagram(x, y, lado, color):
    """Cámara de Instagram genérica (contornos, un solo color)."""
    g = lado * 0.09
    d = (_rrect(x, y, lado, lado * 0.28) + _rrect(x + g, y + g, lado - 2 * g, lado * 0.28 - g)
         + _circ(x + lado / 2, y + lado / 2, lado * 0.24) + _circ(x + lado / 2, y + lado / 2, lado * 0.24 - g))
    return (f'<path fill="{color}" fill-rule="evenodd" d="{d}"/>'
            f'<path fill="{color}" d="{_circ(x + lado * 0.76, y + lado * 0.24, lado * 0.065)}"/>')


def contacto(cx, y_cap, cap, color):
    """Ícono + hidopastudio y, debajo, www.hidopastudio.com; centrado en cx.
    Devuelve (svg, alto desde y_cap - (lado - cap) / 2)."""
    t, w2 = chico(INSTAGRAM, "Medium", 0.02), chico(WEB, "Medium", 0.02)
    lado, sep = cap * 1.25, cap * 0.55
    w = lado + sep + t.ancho(cap)
    x = cx - w / 2
    top = y_cap - (lado - cap) / 2
    y2 = y_cap + cap * 2.1
    return (icono_instagram(x, top, lado, color) + t.svg(x + lado + sep, y_cap, cap, color)
            + w2.svg(cx - w2.ancho(cap) / 2, y2, cap, color)), (y2 + cap) - top


# --- Concepto A · Visor de cámara ----------------------------------------------
def visor(color, W=1000, H=760):
    """El frente como el visor de una cámara: esquinas, marcas de centro, REC y
    timecode, con el logo apilado en el punto de enfoque."""
    g, L = 12, 120  # grosor y largo de las esquinas
    o = []
    for (x, y, sx, sy) in ((0, 0, 1, 1), (W, 0, -1, 1), (0, H, 1, -1), (W, H, -1, -1)):
        o.append(f'<path fill="{color}" d="M{x} {y}h{sx * L}v{sy * g}h{-sx * (L - g)}v{sy * (L - g)}h{-sx * g}Z"/>')
    t = 5  # marcas de centro en cada borde
    o.append(f'<rect fill="{color}" x="{W / 2 - t / 2}" y="0" width="{t}" height="36"/>')
    o.append(f'<rect fill="{color}" x="{W / 2 - t / 2}" y="{H - 36}" width="{t}" height="36"/>')
    o.append(f'<rect fill="{color}" x="0" y="{H / 2 - t / 2}" width="36" height="{t}"/>')
    o.append(f'<rect fill="{color}" x="{W - 36}" y="{H / 2 - t / 2}" width="36" height="{t}"/>')
    c = 22  # alto de los textos del visor (0.22 in)
    m = 60
    o.append(f'<circle fill="{color}" cx="{m + 11}" cy="{m + c / 2}" r="11"/>')
    o.append(chico("REC").svg(m + 34, m, c, color))
    t2 = chico("1/125   F2.8   ISO 100")
    o.append(t2.svg(W - m - t2.ancho(c), m, c, color))
    t3 = chico("HI DOPA STUDIO")
    o.append(t3.svg(m, H - m - c, c, color))
    t4 = chico("00:00:24:08")
    o.append(t4.svg(W - m - t4.ancho(c), H - m - c, c, color))
    logo, alto = apilado(W / 2, 0, 470, color)
    o.append(f'<g transform="translate(0 {(H - alto) / 2:.1f})">{logo}</g>')
    return "".join(o), W, H


# --- Salida -------------------------------------------------------------------
def svg(ancho, alto, cuerpo):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{ancho / 100:.3f}in" height="{alto / 100:.3f}in" '
            f'viewBox="0 0 {ancho:.1f} {alto:.1f}">{cuerpo}</svg>\n')


def guardar(nombre, contenido, dpi=300):
    import cairosvg
    with open(os.path.join(SALIDA, nombre + ".svg"), "w") as fh:
        fh.write(contenido)
    cairosvg.svg2png(bytestring=contenido.encode(), dpi=dpi, write_to=os.path.join(SALIDA, nombre + ".png"))
    print("ok", nombre)


def piezas():
    """Devuelve {nombre: (svg, dpi)} con todas las piezas."""
    p = {}
    for suf, c in (("negro", "#0a0a0a"), ("blanco", "#ffffff")):
        # logos base
        cuerpo, alto = apilado(500, 0, 1000, c)
        p[f"logo-apilado-{suf}"] = (svg(1000, alto, cuerpo), 300)
        S = 400
        cuerpo, w, h = horizontal(0, 0, S, c)
        p[f"logo-horizontal-{suf}"] = (svg(w, h, cuerpo), 300)
        # A · Visor: frente 10 x 7.6 in, nuca 3 in
        cuerpo, w, h = visor(c)
        p[f"A-visor-frente-{suf}"] = (svg(w, h, cuerpo), 300)
        S = 300 / horizontal_ancho(1)
        cuerpo, w, h = horizontal(0, 0, S, c)
        p[f"A-visor-nuca-{suf}"] = (svg(w, h, cuerpo), 300)
        # B · Sello XL: pecho izquierdo (logo apilado de 3.5 in), manga 3.2 in,
        # espalda 11 in con el Instagram debajo
        cuerpo, alto = apilado(175, 0, 350, c)
        p[f"B-sello-pecho-{suf}"] = (svg(350, alto, cuerpo), 300)
        c2 = 320 / PHOTO.ancho(1)
        p[f"B-sello-manga-{suf}"] = (svg(320, c2, PHOTO.svg(0, 0, c2, c)), 300)
        cuerpo, alto = apilado(550, 0, 1100, c)
        ig, ig_alto = contacto(550, alto + 95 + (40 * 1.25 - 40) / 2, 40, c)
        alto += 95 + ig_alto + 12  # margen para las letras que bajan (p)
        p[f"B-sello-espalda-{suf}"] = (svg(1100, alto, cuerpo + ig), 300)
        # Hoodie: pecho y espalda iguales a la franela B (B-sello-pecho, B-sello-espalda);
        # propio del hoodie, PHOTO & VIDEO a lo largo de la manga (10 in, se imprime en vertical)
        c3 = 1000 / PHOTO.ancho(1)
        p[f"hoodie-manga-{suf}"] = (svg(1000, c3, PHOTO.svg(0, 0, c3, c)), 300)
    # Yeti 20 oz, grabado láser (negro = se graba)
    cuerpo, alto = apilado(130, 0, 260, "#000000")
    p["yeti-frente-grabado"] = (svg(260, alto, cuerpo), 600)
    cuerpo, w, h = horizontal(0, 0, 230 / horizontal_ancho(1), "#000000")
    p["yeti-reverso-grabado"] = (svg(w, h, cuerpo), 600)
    return p


if __name__ == "__main__":
    os.makedirs(SALIDA, exist_ok=True)
    for nombre, (contenido, dpi) in piezas().items():
        guardar(nombre, contenido, dpi)
