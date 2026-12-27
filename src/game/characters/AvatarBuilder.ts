import * as THREE from 'three';
import { pieceFiles } from './avatar';
import { drawLogo, drawStars, logoById } from './logos';
import type { FigureMaps } from './materials';
import { PLACES, SHEET, mergePieces, type Piece, type Place } from './mergePieces';
import { COLOUR_SLOTS, type AvatarParts } from './types';

export interface Model {
  scene: THREE.Object3D;
  maps: FigureMaps;
  /** Ein Teil oder ein Bild fehlte. */
  isPartial?: boolean;
}

type Read = (name: string) => Promise<Model | null>;

const meshOf = (scene: THREE.Object3D, name: string): THREE.SkinnedMesh | null => {
  const found = scene.getObjectByName(name);
  return found instanceof THREE.SkinnedMesh ? found : null;
};

/** Für das Relief reicht die halbe Kantenlänge. Zu zweit spart das 10 MB Bildspeicher. */
const RELIEF_SCALE = 0.5;

/** Legt die Karten der Bausteine auf ein gemeinsames Bild. Fehlt eine, bleibt der Platz glatt. */
const paintSheet = (scale: number, base: string, sources: [Place, THREE.Texture | null][], logo: string | null, stars = 0): THREE.CanvasTexture | null => {
  const canvas = document.createElement('canvas');
  canvas.width = SHEET.w * scale;
  canvas.height = SHEET.h * scale;
  const ink = canvas.getContext('2d');
  if (!ink) return null;
  ink.scale(scale, scale);
  ink.imageSmoothingQuality = 'high';
  ink.fillStyle = base;
  ink.fillRect(0, 0, SHEET.w, SHEET.h);
  for (const [place, texture] of sources) {
    const { x, y, size } = PLACES[place];
    if (texture) ink.drawImage(texture.image as CanvasImageSource, x, y, size, size);
  }
  const mark = logoById(logo);
  if (mark) {
    const { x, y, size } = PLACES.logo;
    ink.clearRect(x, y, size, size);
    if (stars > 0) drawStars(ink, stars, x, y, size);
    drawLogo(ink, mark, x + (stars > 0 ? size * 0.13 : 0), y + (stars > 0 ? size * 0.26 : 0), stars > 0 ? size * 0.74 : size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;
  return texture;
};

/**
 * Setzt den Avatar aus einzelnen Dateien zusammen: ein Netz, zwei Karten, also so teuer wie jeder Gegner.
 * Ohne Kopf oder Outfit gibt es `null` und damit die Ersatzfigur. Fehlende Haare oder Accessoires entfallen nur.
 */
export const buildAvatar = async (parts: AvatarParts, read: Read): Promise<Model | null> => {
  const files = pieceFiles(parts);
  const [head, outfit, hair, accessory] = await Promise.all([read(files.head), read(files.outfit), read(files.hair), files.accessory ? read(files.accessory) : null]);
  const models: [Place, Model | null][] = [['head', head], ['outfit', outfit], ['hair', hair], ['accessory', accessory]];
  const release = (): void =>
    models.forEach(([, model]) => {
      model?.maps.normal?.dispose();
      model?.maps.shade?.dispose();
    });
  const body = head && meshOf(head.scene, 'geo_body');
  const cloth = outfit && meshOf(outfit.scene, 'geo_body');
  if (!head || !body || !cloth) {
    release();
    return null;
  }
  const pieces: Piece[] = models.flatMap(([place, model]) => {
    const mesh = model && meshOf(model.scene, 'geo_body');
    return mesh ? [{ geometry: mesh.geometry, place }] : [];
  });
  const patch = meshOf(outfit.scene, 'geo_logo');
  if (patch && logoById(parts.logo)) pieces.push({ geometry: patch.geometry, place: 'logo', slot: COLOUR_SLOTS.indexOf('accent') });
  body.geometry = mergePieces(pieces);
  const maps: FigureMaps = {
    normal: paintSheet(RELIEF_SCALE, '#8080ff', models.map(([place, model]) => [place, model?.maps.normal ?? null]), null),
    shade: paintSheet(1, '#dadada', models.map(([place, model]) => [place, model?.maps.shade ?? null]), parts.logo, parts.stars),
    cut: true
  };
  const isPartial = models.some(([place, model]) => (place !== 'accessory' || files.accessory) && !(model?.maps.normal && model.maps.shade));
  release();
  return { scene: head.scene, maps, isPartial };
};
