export interface DialogAction<T> {
  label: string;
  value: T;
  kind?: 'primary' | 'danger';
}

/** Nativer Dialog: Der Browser hält den Fokus darin und Escape wählt `cancelValue`. */
export const openDialog = <T>(o: { title: string; text: string; body?: readonly HTMLElement[]; actions: DialogAction<T>[]; cancelValue: T; kind?: string }): Promise<T> =>
  new Promise((resolve) => {
    const opener = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = o.kind ? `dialog dialog--${o.kind}` : 'dialog';
    const title = document.createElement('h2');
    title.id = 'dialog-title';
    title.textContent = o.title;
    const text = document.createElement('p');
    text.textContent = o.text;
    text.hidden = o.text === '';
    const row = document.createElement('div');
    row.className = 'dialog__actions';
    let result = o.cancelValue;
    for (const action of o.actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = action.label;
      if (action.kind) button.className = action.kind;
      // Der Fokus beginnt auf der ungefährlichen Wahl.
      button.autofocus = action.value === o.cancelValue;
      button.addEventListener('click', () => {
        result = action.value;
        dialog.close();
      });
      row.append(button);
    }
    dialog.setAttribute('aria-labelledby', title.id);
    dialog.append(title, text, ...(o.body ?? []), row);
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (opener instanceof HTMLElement) opener.focus();
      resolve(result);
    });
    document.body.append(dialog);
    dialog.showModal();
    // Der Fokus auf dem Knopf schiebt lange Texte sonst gleich ans Ende.
    dialog.scrollTop = 0;
  });
