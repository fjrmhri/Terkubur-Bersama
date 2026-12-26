/**
 * Perubahan sifat pemain dari satu sumber, misalnya kartu, tanda, armor, atau potion.
 * Semua angka dijumlahkan. Pecahan 0,1 berarti +10%.
 */
export interface Ubahan {
  damage?: number;
  /** Hanya untuk serangan dasar. */
  damageSerang?: number;
  damageJurus?: number;
  damageElite?: number;
  critical?: number;
  titikLemah?: number;
  /** Damage dari belakang. */
  belakang?: number;
  /** Pengurang damage yang diterima. Beberapa sumber dikalikan sisanya. */
  kurang?: number;
  nyawaMaks?: number;
  nyawaPerDetik?: number;
  /** Nyawa untuk semua anggota setiap ada musuh yang mati. */
  nyawaMusuhMati?: number;
  /** Nyawa yang hilang setiap memakai jurus. */
  bayarJurus?: number;
  stamina?: number;
  pulihStamina?: number;
  kecepatan?: number;
  cooldown?: number;
  sembuhBeri?: number;
  sembuhTerima?: number;
  /** Jarak suara langkah. */
  langkah?: number;
  /** Jarak semua suara, termasuk voice. */
  suara?: number;
  pandang?: number;
  durasiIrama?: number;
  /** Musuh yang memukul perisai melambat. */
  lambatTahan?: number;
  /** Damage tebasan ketiga pedang. */
  tebasan3?: number;
  tebalPerisai?: number;
  biayaTahan?: number;
  /** Semua biaya stamina. */
  biayaStamina?: number;
  /** Bagian damage yang kembali menjadi nyawa. */
  isap?: number;
  isapTebasan?: number;
  /** Bagian damage yang ditahan perisai lalu kembali ke musuh. */
  pantulTahan?: number;
  /** Damage bakar yang ditimbulkan. */
  damageBakar?: number;
  /** Kekuatan efek memperlambat yang ditimbulkan. */
  kuatLambat?: number;
  /** Jarak suara dari mikrofon saja. */
  voice?: number;
}
