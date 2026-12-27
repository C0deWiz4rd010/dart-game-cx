/** Führt etwas aus, dessen Fehler nichts anderes mitreißen darf. */
export const safely = (run: () => void): void => {
  try {
    run();
  } catch (error) {
    console.error(error);
  }
};
