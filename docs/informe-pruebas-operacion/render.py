#!/usr/bin/env python3
"""Renderiza salidas reales de terminal como capturas PNG recortadas al contenido."""
from PIL import Image, ImageDraw, ImageFont
import os

BASE = "/root/proyectos/practicape/docs/informe-pruebas-operacion"
SAL = os.path.join(BASE, "salidas")
CAP = os.path.join(BASE, "capturas")
os.makedirs(CAP, exist_ok=True)

BG = (48, 10, 36)        # terminal Ubuntu
HEADER = (60, 59, 55)
FG = (211, 215, 207)     # texto normal
GREEN = (78, 154, 6)
BLUE = (52, 101, 164)
WHITE = (252, 233, 79)   # comando amarillo terminal
DIM = (136, 138, 133)

FONT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 15)
FONT_B = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 15)
FONT_H = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13)
LH = 21
PAD = 14
HDR = 30
MAXW = 118  # ancho máximo en caracteres antes de envolver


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


def render(name, title):
    path = os.path.join(SAL, name)
    with open(path, encoding="utf-8") as f:
        raw = [l.rstrip("\n") for l in f]
    lines = []
    for l in raw:
        if l.startswith("$ "):
            lines.append(("cmd", l))
        else:
            lines.append(("out", l))
    # envolver
    wrapped = []
    for kind, l in lines:
        for piece in wrap(l):
            wrapped.append((kind, piece))

    max_len = max((FONT.getlength(l) for _, l in wrapped), default=60)
    W = int(max_len) + PAD * 2
    W = max(W, 560)
    H = HDR + PAD + len(wrapped) * LH + PAD
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # barra de título
    d.rectangle([0, 0, W, HDR], fill=HEADER)
    for i, c in enumerate([(237, 106, 94), (245, 191, 79), (97, 197, 84)]):
        d.ellipse([12 + i * 20, HDR // 2 - 6, 24 + i * 20, HDR // 2 + 6], fill=c)
    tw = d.textlength(title, font=FONT_H)
    d.text(((W - tw) / 2, (HDR - 13) / 2 - 1), title, font=FONT_H, fill=(220, 220, 214))
    y = HDR + PAD
    for kind, l in wrapped:
        if kind == "cmd":
            # prompt: usuario@host verde, ruta azul, comando claro
            if l.startswith("pierre@"):
                try:
                    i_dollar = l.index("$ ")
                    prompt, cmd = l[:i_dollar + 1], l[i_dollar + 2:]
                    if "@" in prompt:
                        u, rest = prompt.split("@", 1)
                        d.text((PAD, y), u, font=FONT_B, fill=GREEN)
                        x = PAD + d.textlength(u, font=FONT_B)
                        d.text((x, y), "@" + rest, font=FONT, fill=BLUE)
                        x += d.textlength("@" + rest, font=FONT)
                        d.text((x, y), " " + cmd, font=FONT, fill=(232, 232, 226))
                    else:
                        d.text((PAD, y), l, font=FONT, fill=(232, 232, 226))
                except ValueError:
                    d.text((PAD, y), l, font=FONT, fill=(232, 232, 226))
            else:
                d.text((PAD, y), l, font=FONT_B, fill=(138, 226, 52))
        else:
            color = FG
            if "[HTTP" in l:
                idx = l.rindex("[HTTP")
                head, code = l[:idx], l[idx:]
                good = " 200]" in code
                d.text((PAD, y), head, font=FONT, fill=color)
                d.text((PAD + d.textlength(head, font=FONT), y), code,
                       font=FONT_B, fill=(114, 213, 112) if good else (252, 146, 102))
            else:
                d.text((PAD, y), l, font=FONT, fill=color)
        y += LH
    out = os.path.join(CAP, name.replace(".txt", ".png"))
    img.save(out)
    print(out, img.size)


JOBS = [
    ("c1.txt", "Terminal — Caso 1 de 9 · matriz ortogonal"),
    ("c2.txt", "Terminal — Caso 2 de 9 · matriz ortogonal"),
    ("c3.txt", "Terminal — Caso 3 de 9 · matriz ortogonal"),
    ("c4.txt", "Terminal — Caso 4 de 9 · matriz ortogonal"),
    ("c5.txt", "Terminal — Caso 5 de 9 · matriz ortogonal"),
    ("c6.txt", "Terminal — Caso 6 de 9 · matriz ortogonal"),
    ("c7.txt", "Terminal — Caso 7 de 9 · matriz ortogonal"),
    ("c8.txt", "Terminal — Caso 8 de 9 · matriz ortogonal"),
    ("c9.txt", "Terminal — Caso 9 de 9 · matriz ortogonal"),
    ("d1_servicio.txt", "Terminal — Servicio systemd de PrácticaPE"),
    ("d2_nginx.txt", "Terminal — Nginx como puerta de entrada"),
    ("d3_acceso.txt", "Terminal — Acceso local y público"),
    ("d4_firewall.txt", "Terminal — Firewall UFW"),
    ("d5_docker.txt", "Terminal — Contenedores Docker"),
    ("m1_memoria.txt", "Terminal — Tiempo activo y memoria"),
    ("m2_disco.txt", "Terminal — Uso de disco"),
    ("m3_procesos.txt", "Terminal — Procesos con mayor memoria"),
    ("m4_puertos.txt", "Terminal — Puertos en escucha"),
    ("m5_logs.txt", "Terminal — Registro reciente del servicio"),
]
for n, t in JOBS:
    render(n, t)
print("OK", len(JOBS))
