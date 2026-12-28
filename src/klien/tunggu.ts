export const tunggu = (ms: number): Promise<void> => new Promise((selesai) => setTimeout(selesai, ms));
