"""Der Blick durch Ennos Fernrohr: dasselbe Bild wie im Fenster der Hafenkneipe, als Datei für die Karte.

Aufruf: node tools/blender/build.mjs hafenblick
"""
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hafen_bilder as see
from common import args, reset

a = args()
scene = reset()
pixels = see.harbour()[::-1].copy()
# Gerechnet wird im Licht, die Datei braucht sRGB.
light = pixels[..., :3]
pixels[..., :3] = np.where(light <= 0.0031308, light * 12.92, 1.055 * np.maximum(light, 0.0031308) ** (1 / 2.4) - 0.055)
high, wide = pixels.shape[:2]
image = bpy.data.images.new("blick", wide, high, alpha=False)
image.pixels.foreach_set(pixels.astype("float32").ravel())
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 82
scene.view_settings.view_transform = "Raw"
path = os.path.join(a.root, "public/assets/ui/hafenblick.webp")
image.save_render(path, scene=scene)
print(f">> hafenblick.webp {wide}x{high} {os.path.getsize(path) / 1024:.0f} KB")
