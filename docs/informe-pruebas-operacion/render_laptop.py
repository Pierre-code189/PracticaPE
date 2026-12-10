#!/usr/bin/env python3
"""Renderiza las salidas como ventanas de terminal de Windows (Símbolo del sistema)."""
from PIL import Image, ImageDraw, ImageFont
import os

BASE = "/root/proyectos/practicape/docs/informe-pruebas-operacion"
SAL = os.path.join(BASE, "salidas-laptop")
CAP = os.path.join(BASE, "capturas-laptop")
os.makedirs(CAP, exist_ok=True)

BG = (12, 12, 12)          # fondo consola de Windows
BAR = (51, 51, 51)         # barra de título
FG = (204, 204, 204)       # texto normal
CMD = (255, 255, 255)      # comandos
CROPNOTE = (120, 120, 120)

FONT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 15)
FONT_H = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13)
LH = 21
PAD = 14
HDR = 30
MAXW = 118
MAXLINES_DEFAULT = 26   # recorte por defecto (como captura recortada)


def wrap(line, width=MAXW):
    if len(line) <= width:
        return [line]
    out = []
    while len(line) > width:
        cut = line.rfind(" ", 0, width)
        if cut < width // 2:
            cut = width
        out.append(line[:cut])
        line = "        " + line[cut:].lstrip()
    out.append(line)
    return out


def render(name, title="Símbolo del sistema", max_lines=None):
    path = os.path.join(SAL, name)
    with open(path, encoding="utf-8") as f:
        raw = [l.rstrip("\n") for l in f if l.strip() != "Caso: nadie" ]
    lines = []
    for l in raw:
        lines.extend(("t", w) for w in wrap(l))
    cut = max_lines or MAXLINES_DEFAULT
    cropped = len(lines) > cut
    lines = lines[:cut]

    max_len = max((FONT.getlength(l) for _, l in lines), default=60)
    W = int(max_len) + PAD * 2
    W = max(W, 620)
    H = HDR + PAD + len(lines) * LH + (PAD if not cropped else 0)
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # barra de título estilo Windows Terminal
    d.rectangle([0, 0, W, HDR], fill=BAR)
    d.text((14, (HDR - 13) / 2 - 1), title, font=FONT_H, fill=(230, 230, 230))
    for i, g in enumerate(["—", "□", "✕"]):
        d.text((W - 84 + i * 24, (HDR - 14) / 2), g, font=FONT_H, fill=(200, 200, 200))
    y = HDR + PAD
    for kind, l in lines:
        if l.startswith("C:\\") or l.startswith("root@"):
            idx = l.index(">") + 1
            prompt, cmd = l[:idx], l[idx + 1:]
            d.text((PAD, y), prompt, font=FONT, fill=CMD)
            x = PAD + d.textlength(prompt, font=FONT)
            d.text((x, y), " " + cmd.strip(), font=FONT, fill=CMD)
        elif l.startswith("[se recorta") or l.strip() == "[...]":
            d.text((PAD, y), l, font=FONT, fill=CROPNOTE)
        else:
            color = FG
            if l.startswith("HTTP: ") or "HTTP: " in l[-12:]:
                d.text((PAD, y), l, font=FONT, fill=(134, 222, 118))
            else:
                d.text((PAD, y), l, font=FONT, fill=color)
        y += LH
    out = os.path.join(CAP, name.replace(".txt", ".png"))
    img.save(out)
    print(out, img.size, "(recortada)" if cropped else "")


JOBS = [(f"c{i}.txt", "Símbolo del sistema") for i in range(1, 10)] + [
    ("a1_preparacion.txt", "Símbolo del sistema — despliegue"),
    ("a2_clonar.txt", "Símbolo del sistema — despliegue"),
    ("a3_dependencias.txt", "Símbolo del sistema — despliegue"),
    ("s1_supabase.txt", "Símbolo del sistema — despliegue"),
    ("s2_arranque_nube.txt", "Símbolo del sistema — despliegue"),
    ("s3_datos_nube.txt", "Símbolo del sistema — despliegue"),
    ("m1_tiempos.txt", "Símbolo del sistema — monitoreo"),
    ("m2_estado.txt", "Símbolo del sistema — monitoreo"),
    ("m3_registros.txt", "Símbolo del sistema — monitoreo"),
]
LIMITS = {"c1.txt": 22, "c5.txt": 22, "c9.txt": 22, "a3_dependencias.txt": 14}
LIMITS = {"c1.txt": 24, "c5.txt": 24, "c9.txt": 24}
for n, t in JOBS:
    render(n, t, LIMITS.get(n))
print("OK", len(JOBS))
