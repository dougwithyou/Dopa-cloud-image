"""Genera los archivos de impresión de Hi Dopa (franela y vaso Yeti).

Hi Dopa es la marca madre; sus líneas son Hi Dopa Studio, Hi Dopa Lab y
Hi Dopa Cloud. Todo sale en vector puro, sin fuentes ni máscaras: el texto va
convertido a trazos y el sello DP es un solo trazado compuesto (evenodd), apto
para serigrafía, DTF, bordado y grabado láser.

Uso: python3 branding/merch/generar.py   (requiere fonttools y cairosvg)
"""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, "archivos")
BOLD = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
MEDIUM = "/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf"

# Sello DP (unidades de la caja 64x64 de src/components/logo.tsx), ya contorneado:
# cuadro + contorno de las letras + hueco de la D (con la P dentro).
LETRAS = ("M15.5 11H33A21.5 21.5 0 0 1 33 54H15.5A2.5 2.5 0 0 1 13 51.5V13.5A2.5 2.5 0 0 1 15.5 11Z"
          "M23 16H33A16.5 16.5 0 0 1 33 49H23V36H30A7.5 7.5 0 0 0 30 21H23Z")
CUADRO = "M15 0H49A15 15 0 0 1 64 15V49A15 15 0 0 1 49 64H15A15 15 0 0 1 0 49V15A15 15 0 0 1 15 0Z"
SELLO = CUADRO + LETRAS  # un color: las letras quedan caladas (se ve la tela / el acero)


def trazar(texto, fuente, tracking):
    """Texto a trazo. Devuelve (d, ancho, alto de mayúsculas) en unidades de fuente,
    con x=0 en el borde de la primera letra y la base de las mayúsculas en y=alto."""
    f = TTFont(fuente)
    gs, cmap = f.getGlyphSet(), f.getBestCmap()
    upm, cap = f["head"].unitsPerEm, f["OS/2"].sCapHeight
    pen, bp, x = SVGPathPen(gs), BoundsPen(gs), 0
    for ch in texto:
        g = gs[cmap[ord(ch)]]
        g.draw(TransformPen(pen, (1, 0, 0, -1, x, cap)))
        g.draw(TransformPen(bp, (1, 0, 0, 1, x, 0)))
        x += g.width + tracking * upm
    xmin, _, xmax, _ = bp.bounds
    return pen.getCommands(), xmin, xmax - xmin, cap


MARCA = trazar("HI DOPA", BOLD, 0.12)
LINEAS = {
    "todas": trazar("STUDIO · LAB · CLOUD", MEDIUM, 0.32),
    "studio": trazar("STUDIO", MEDIUM, 0.32),
    "lab": trazar("LAB", MEDIUM, 0.32),
    "cloud": trazar("CLOUD", MEDIUM, 0.32),
}


def svg(ancho, alto, cuerpo):
    """ancho/alto en centésimas de pulgada."""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{ancho/100:g}in" height="{alto/100:g}in" '
            f'viewBox="0 0 {ancho:g} {alto:g}">{cuerpo}</svg>\n')


def sello(x, y, lado, color):
    return (f'<path transform="translate({x:g} {y:g}) scale({lado/64:g})" fill="{color}" '
            f'fill-rule="evenodd" d="{SELLO}"/>')


def texto(t, x, y, alto_cap, color):
    """Coloca un texto trazado con su altura de mayúsculas = alto_cap. Devuelve (svg, ancho)."""
    d, xmin, w, cap = t
    s = alto_cap / cap
    return (f'<path transform="translate({x:g} {y:g}) scale({s:.6g}) translate({-xmin:g} 0)" '
            f'fill="{color}" d="{d}"/>'), w * s


def ancho_de(t, alto_cap):
    return t[2] * alto_cap / t[3]


def bloque(ancho, lado, linea, color):
    """Sello arriba, HI DOPA debajo y, si hay, la línea (STUDIO, LAB...) al final.
    Todo centrado en `ancho`. Devuelve (svg, alto)."""
    cap = ancho / MARCA[2] * MARCA[3]  # HI DOPA ocupa todo el ancho
    y = lado + lado * 0.30
    partes = [sello((ancho - lado) / 2, 0, lado, color)]
    p, _ = texto(MARCA, 0, y, cap, color)
    partes.append(p)
    y += cap
    if linea:
        cap2 = cap * 0.30
        w2 = ancho_de(LINEAS[linea], cap2)
        if w2 > ancho:  # la línea nunca más ancha que la marca
            cap2, w2 = cap2 * ancho / w2, ancho
        y += cap * 0.55
        p, _ = texto(LINEAS[linea], (ancho - w2) / 2, y, cap2, color)
        partes.append(p)
        y += cap2
    return "".join(partes), y


def apiladas(lineas, cap, color, interlinea=1.9):
    """Líneas (STUDIO, LAB, CLOUD) una debajo de otra, centradas. Devuelve ((svg, ancho), alto)."""
    ancho = max(ancho_de(LINEAS[l], cap) for l in lineas)
    partes = []
    for i, l in enumerate(lineas):
        w = ancho_de(LINEAS[l], cap)
        p, _ = texto(LINEAS[l], (ancho - w) / 2, i * cap * interlinea, cap, color)
        partes.append(p)
    return ("".join(partes), ancho), cap * (interlinea * (len(lineas) - 1) + 1)


def cuerpo_svg(cuerpo_ancho, alto):
    cuerpo, ancho = cuerpo_ancho
    return svg(round(ancho, 1), round(alto, 1), cuerpo)


def guardar(nombre, contenido, dpi=300):
    import cairosvg
    with open(os.path.join(SALIDA, nombre + ".svg"), "w") as fh:
        fh.write(contenido)
    cairosvg.svg2png(bytestring=contenido.encode(), dpi=dpi,
                     write_to=os.path.join(SALIDA, nombre + ".png"))
    print("ok", nombre)


if __name__ == "__main__":
    os.makedirs(SALIDA, exist_ok=True)
    TINTAS = {"negro": "#0a0a0a", "blanco": "#ffffff"}

    for sufijo, c in TINTAS.items():
        # Franela — pecho izquierdo: sello de 3.5 in
        guardar(f"franela-pecho-{sufijo}", svg(350, 350, sello(0, 0, 350, c)))
        # Franela — espalda: 10 in de ancho; marca madre y una por cada línea
        for linea in ("todas", "studio", "lab", "cloud"):
            cuerpo, alto = bloque(1000, 400, linea, c)
            guardar(f"franela-espalda-{linea}-{sufijo}", svg(1000, round(alto, 1), cuerpo))

    # Vaso Yeti 20 oz — grabado láser (negro = zona que quema el láser)
    cuerpo, alto = bloque(240, 150, None, "#000000")
    guardar("yeti-frente-grabado", svg(240, round(alto, 1), cuerpo), dpi=600)
    # reverso: las tres líneas apiladas, o una sola
    cuerpo, alto = apiladas(("studio", "lab", "cloud"), 20, "#000000")
    guardar("yeti-reverso-todas-grabado", cuerpo_svg(cuerpo, alto), dpi=600)
    for linea in ("studio", "lab", "cloud"):
        cuerpo, alto = apiladas((linea,), 22, "#000000")
        guardar(f"yeti-reverso-{linea}-grabado", cuerpo_svg(cuerpo, alto), dpi=600)

    # Piezas sueltas para el diseñador
    guardar("sello-negro", svg(400, 400, sello(0, 0, 400, "#0a0a0a")))
    p, w = texto(MARCA, 0, 0, 100, "#0a0a0a")
    guardar("hi-dopa-palabra-negro", svg(round(w, 1), 100, p))
