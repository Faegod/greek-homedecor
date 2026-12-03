"""Prepara as fotografias reais para a vitrine (requer Pillow).

Só reamostra (Lanczos), recorta e aplica nitidez leve. Nada é gerado: os
originais em public/assets/*.webp continuam intactos e as versões preparadas
vão para public/assets/hd/. Ao receber fotos maiores, substitua os originais
e rode novamente:  python scripts/fotos.py
"""
from pathlib import Path
from PIL import Image, ImageFilter

ORIGEM = Path(__file__).parent.parent / "public" / "assets"
DESTINO = ORIGEM / "hd"
LARGURA = 640
# recortes em fração (x0, y0, x1, y1): tiram mãos e textos cortados do quadro
RECORTES = {
    "mystic": (0.075, 0.0, 1.0, 0.80),
    "amor-delicado": (0.065, 0.04, 1.0, 1.0),
    "vela-surpresa": (0.075, 0.0, 0.80, 0.555),
    "aromatizador-floral": (0.0, 0.0, 0.565, 0.94),
    "english-pear-presente": (0.02, 0.0, 1.0, 1.0),
}
# detalhes: segundo enquadramento da mesma fotografia
DETALHES = {
    "mystic-detalhe": ("mystic", (0.56, 0.44, 1.0, 1.0)),
    "vela-surpresa-detalhe": ("vela-surpresa", (0.33, 0.45, 1.0, 1.0)),
    "amor-delicado-detalhe": ("amor-delicado", (0.36, 0.38, 0.95, 0.94)),
    "wax-melts-detalhe": ("wax-melts", (0.08, 0.32, 0.9, 0.9)),
    "natal-detalhe": ("natal", (0.2, 0.18, 1.0, 0.96)),
}


def preparar(nome, origem, caixa):
    im = Image.open(ORIGEM / f"{origem}.webp").convert("RGB")
    w, h = im.size
    im = im.crop((round(caixa[0] * w), round(caixa[1] * h), round(caixa[2] * w), round(caixa[3] * h)))
    largura = min(LARGURA, im.width * 4)
    alvo = (largura, round(im.height * largura / im.width))
    meio = (im.width * 2, im.height * 2)
    im = im.resize(meio, Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 60, 2))
    im = im.resize(alvo, Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2, 45, 2))
    im.save(DESTINO / f"{nome}.webp", quality=80, method=6)


DESTINO.mkdir(exist_ok=True)
for arq in ORIGEM.glob("*.webp"):
    preparar(arq.stem, arq.stem, RECORTES.get(arq.stem, (0, 0, 1, 1)))
for nome, (origem, caixa) in DETALHES.items():
    preparar(nome, origem, caixa)
