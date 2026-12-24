import { asBool, asColour, asOneOf, asRecord, asText, defaultSave, type SaveV2 } from './schema';

/** Vor der Umstellung war das Aussehen des Barrels frei, jetzt gehört es zu einem Typ. */
const BARREL_FOR_SHAPE = { straight: 'allround', torpedo: 'gutmuetig', tapered: 'kontrolle' } as const;

/** Übernimmt den Stand der alten Version. Bestwerte entfallen, sie wurden falsch gezählt. */
export const migrateV1 = (value: unknown): SaveV2 => {
  const save = defaultSave();
  const raw = asRecord(value);
  const old = asRecord(raw.settings);
  const dart = asRecord(raw.dartConfig);
  const { settings, owner } = save;

  settings.sound = asBool(old.soundEnabled, settings.sound);
  settings.vibration = asBool(old.vibrationEnabled, settings.vibration);
  // „Hoch“ war der alte Standard und nie eine bewusste Wahl.
  const quality = asOneOf(old.quality, ['low', 'medium', 'high'], 'high');
  settings.quality = quality === 'high' ? 'auto' : quality;
  settings.reducedMotion = old.reducedMotion === true ? 'on' : 'system';
  owner.handedness = asOneOf(old.handedness, ['left', 'right'], owner.handedness);
  save.tutorialVersion = raw.tutorialSeen === true ? 1 : 0;

  const look = owner.dart;
  look.name = asText(dart.name, 18, look.name);
  look.barrelId = BARREL_FOR_SHAPE[asOneOf(dart.barrelShape, ['straight', 'torpedo', 'tapered'], 'straight')];
  look.tipShape = asOneOf(dart.tipShape, ['classic', 'needle', 'grip'], look.tipShape);
  look.flightShape = asOneOf(dart.flightShape, ['kite', 'slim', 'delta'], look.flightShape);
  look.gripPattern = asOneOf(dart.gripPattern, ['ring', 'spiral', 'knurl'], look.gripPattern);
  look.flightPattern = asOneOf(dart.flightPattern, ['solid', 'stripe', 'pulse'], look.flightPattern);
  look.colors = {
    tip: asColour(dart.tipColor, look.colors.tip),
    barrel: asColour(dart.barrelColor, look.colors.barrel),
    shaft: asColour(dart.shaftColor, look.colors.shaft),
    flight: asColour(dart.flightColor, look.colors.flight)
  };
  return save;
};
