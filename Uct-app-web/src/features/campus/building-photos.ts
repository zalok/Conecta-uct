const buildingPhotos: Readonly<Partial<Record<string, readonly string[]>>> = {
  CJP01: ['IMG_1829.webp', 'IMG_1830.webp', 'IMG_1831.webp', 'IMG_1832.webp'],
  CJP02: ['IMG_1822.webp', 'IMG_1828.webp'],
  CJP03: ['IMG_1823.webp', 'IMG_1824.webp'],
  CJP07: [
    'IMG_1807.webp',
    'IMG_1819.webp',
    'IMG_1820.webp',
    'IMG_1825.webp',
    'IMG_1826.webp',
    'IMG_1827.webp',
  ],
  CJP08: ['IMG_1808.webp', 'IMG_1814.webp', 'IMG_1815.webp', 'IMG_1816.webp'],
  CJP10: ['IMG_1809.webp', 'IMG_1814.webp', 'IMG_1815.webp'],
  CJP12: ['IMG_1810.webp', 'IMG_1811.webp', 'IMG_1812.webp', 'IMG_1813.webp'],
};

export function getBuildingPhotos(buildingId: string) {
  const folder = buildingId.slice('CJP'.length);
  return buildingPhotos[buildingId]?.map((file) => `/campus/edificios/${folder}/${file}`);
}
