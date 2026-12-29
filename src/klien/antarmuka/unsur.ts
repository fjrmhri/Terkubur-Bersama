type Isi = Node | string | null | false;
type Atribut = Record<string, string | boolean | ((e: never) => void)>;

/** Membuat unsur HTML. Teks selalu dipasang sebagai teks, bukan HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, atribut: Atribut = {}, ...isi: Isi[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (typeof v === 'function') e.addEventListener(k, v as unknown as EventListener);
    else if (typeof v === 'boolean') e.toggleAttribute(k, v);
    else e.setAttribute(k, v);
  }
  e.append(...isi.filter((i): i is Node | string => i !== null && i !== false));
  return e;
}

export const tombol = (teks: string | Node, klik: () => void, o: { bisa?: boolean; utama?: boolean; kecil?: boolean; dipilih?: boolean; id?: string } = {}): HTMLButtonElement =>
  el('button', {
    type: 'button', class: `tombol ${o.utama ? 'utama' : ''} ${o.kecil ? 'kecil' : ''} ${o.dipilih ? 'dipilih' : ''}`, disabled: o.bisa === false, click: klik,
    ...(o.id ? { id: o.id } : {}), ...(o.dipilih === undefined ? {} : { 'aria-pressed': String(o.dipilih) }),
  }, teks);

/** Tombol yang menyalin isi `sumber`. Bingkai itch.io menolak Clipboard API, jadi cara lama dicoba sesudahnya. Kalau keduanya gagal, isinya tetap terpilih supaya bisa disalin sendiri. */
export function tombolSalin(sumber: HTMLElement): HTMLButtonElement {
  const salin = async () => {
    try {
      await navigator.clipboard.writeText(sumber.textContent ?? '');
      b.textContent = 'Tersalin';
    } catch {
      getSelection()?.selectAllChildren(sumber);
      b.textContent = document.execCommand('copy') ? 'Tersalin' : 'Tekan Ctrl+C';
    }
    setTimeout(() => (b.textContent = 'Salin'), 1_800);
  };
  const b = tombol('Salin', () => void salin(), { kecil: true });
  return b;
}
