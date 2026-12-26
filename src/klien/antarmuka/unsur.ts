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
