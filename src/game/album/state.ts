/** Bilanz gegen eine Figur, aus allen Matches, in denen sie dabei war. */
export interface RivalRecord {
  met: number;
  won: number;
  lost: number;
  /** Höchste Aufnahme der Figur und die eigene gegen sie, nur aus Spielen mit Punkten. */
  high: number;
  own: number;
  /** Siege gegen Stufe I, II und III. Jeder Sieg außerhalb der Karten zählt für Stufe I. */
  stages: [number, number, number];
  /** Siege in Revanchen auf Stufe I. Fehlt, solange es dort nur andere Siege gibt. */
  rematches?: number;
  /** Niederlagen in Folge, und die längste Folge, nach der doch noch ein Sieg kam. */
  slump?: number;
  comeback?: number;
}

/** Das letzte entschiedene Match zu zweit, damit die Gäste darüber reden können. */
export interface LastMeeting {
  id: string;
  won: boolean;
  /** Eigene stärkste Aufnahme darin. */
  big?: number;
  /** Damit war ein Turnier gewonnen, `true` ist die Stadtmeisterschaft. */
  cup?: true | 'krone';
}

export interface AlbumState {
  rivals: Record<string, RivalRecord>;
  last?: LastMeeting;
}


export const emptyRecord = (): RivalRecord => ({ met: 0, won: 0, lost: 0, high: 0, own: 0, stages: [0, 0, 0] });

const asRecord = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const asCount = (value: unknown, max = 1e6): number => (typeof value === 'number' && Number.isFinite(value) ? Math.round(Math.min(Math.max(value, 0), max)) : 0);

/** Jedes Feld wird für sich gelesen, wie im übrigen Spielstand. */
export const parseAlbum = (value: unknown): AlbumState => {
  const rivals: AlbumState['rivals'] = {};
  for (const [id, entry] of Object.entries(asRecord(asRecord(value).rivals))) {
    if (id === '__proto__') continue;
    const raw = asRecord(entry);
    const stages = Array.isArray(raw.stages) ? raw.stages : [];
    rivals[id] = {
      met: asCount(raw.met), won: asCount(raw.won), lost: asCount(raw.lost), high: asCount(raw.high, 180), own: asCount(raw.own, 180),
      stages: [asCount(stages[0]), asCount(stages[1]), asCount(stages[2])],
      ...(raw.rematches !== undefined && { rematches: asCount(raw.rematches) }),
      ...(raw.slump !== undefined && { slump: asCount(raw.slump) }),
      ...(raw.comeback !== undefined && { comeback: asCount(raw.comeback) })
    };
  }
  const last = asRecord(asRecord(value).last);
  return {
    rivals,
    ...(typeof last.id === 'string' && typeof last.won === 'boolean' && { last: { id: last.id, won: last.won, ...(last.big !== undefined && { big: asCount(last.big, 180) }), ...((last.cup === true || last.cup === 'krone') && { cup: last.cup }) } })
  };
};
