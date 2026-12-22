"""Erzeugt public/fonts/wurzel-quran.woff2 aus @fontsource/amiri-quran.

quran-json (Text der Noble Qur'an Encyclopedia) kodiert das "offene" Tanwin mit
U+0657, U+065E und U+0656. Amiri Quran zeichnet unter diesen Codes andere Zeichen
oder gar keines. Der Verstext bleibt unverändert; nur die Zuordnung Code -> Zeichen
wird in der Schrift auf die passenden Tanwin-Formen (U+08F0 bis U+08F2) gelegt.

Aufruf: pip install fonttools brotli && python3 scripts/build-font.py
"""
from pathlib import Path
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent
font = TTFont(root / 'node_modules/@fontsource/amiri-quran/files/amiri-quran-arabic-400-normal.woff2')
for table in font['cmap'].tables:
    if table.isUnicode():
        table.cmap[0x0657] = table.cmap[0x08F0]  # offenes Fathatan
        table.cmap[0x065E] = table.cmap[0x08F1]  # offenes Dammatan
        table.cmap[0x0656] = table.cmap[0x08F2]  # offenes Kasratan
for record in font['name'].names:
    if record.nameID in (1, 3, 4, 6, 16):
        record.string = 'WurzelQuran' if record.nameID == 6 else 'Wurzel Quran'
font.flavor = 'woff2'
font.save(root / 'public/fonts/wurzel-quran.woff2')
