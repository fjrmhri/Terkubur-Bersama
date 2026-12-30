/** Nama kartu grafis tanpa keterangan penggeraknya. */
export function namaKartu(mentah: string): string {
  const isi = /^ANGLE \([^,]+, (.+?)(?: \(0x[0-9a-f]+\)| Direct3D| OpenGL|, [^,]*\)$)/i.exec(mentah)?.[1] ?? mentah;
  return isi.replace(/^ANGLE Metal Renderer: /, '').replace(/, or similar$/i, '').replace(/\((?:R|TM|C)\)/gi, '').replace(/\s+/g, ' ').trim();
}

const HASIL_ADA = 0x8867;
const HASIL = 0x8866;
/** Permintaan yang masih menunggu. Lebih dari ini dilewati supaya tidak menumpuk. */
const ANTREAN = 4;

/** Mengukur lama kartu grafis menggambar satu bingkai, kalau browsernya mengizinkan. */
export class PengukurGpu {
  readonly nama: string;
  /** Milidetik per bingkai, dihaluskan. Null kalau tidak bisa diukur. */
  ms: number | null = null;
  private readonly tambahan: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  private readonly antre: WebGLQuery[] = [];
  private berjalan: WebGLQuery | null = null;

  constructor(private readonly gl: WebGL2RenderingContext) {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    this.nama = namaKartu(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
    this.tambahan = gl.getExtension('EXT_disjoint_timer_query_webgl2') as typeof this.tambahan;
  }

  mulai(): void {
    this.ambil();
    if (!this.tambahan || this.berjalan || this.antre.length >= ANTREAN) return;
    this.berjalan = this.gl.createQuery();
    if (this.berjalan) this.gl.beginQuery(this.tambahan.TIME_ELAPSED_EXT, this.berjalan);
  }

  selesai(): void {
    if (!this.berjalan) return;
    this.gl.endQuery(this.tambahan!.TIME_ELAPSED_EXT);
    this.antre.push(this.berjalan);
    this.berjalan = null;
  }

  private ambil(): void {
    const { gl, tambahan } = this;
    while (tambahan && this.antre.length && gl.getQueryParameter(this.antre[0]!, HASIL_ADA)) {
      const q = this.antre.shift()!;
      const ms = Number(gl.getQueryParameter(q, HASIL)) / 1e6;
      if (!gl.getParameter(tambahan.GPU_DISJOINT_EXT) && ms > 0) this.ms = this.ms === null ? ms : this.ms + (ms - this.ms) * 0.1;
      gl.deleteQuery(q);
    }
  }
}
