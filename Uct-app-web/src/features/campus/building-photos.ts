const buildingPhotos: Readonly<Partial<Record<string, readonly string[]>>> = {
  CJP01: ['IMG_1829.JPG', 'IMG_1830.JPG', 'IMG_1831.JPG', 'IMG_1832.JPG'],
  CJP02: ['IMG_1822.JPG', 'IMG_1828.JPG'],
  CJP03: ['IMG_1823.JPG', 'IMG_1824.JPG'],
  CJP07: [
    'IMG_1807.JPG',
    'IMG_1819.JPG',
    'IMG_1820.JPG',
    'IMG_1825.JPG',
    'IMG_1826.JPG',
    'IMG_1827.JPG',
  ],
  CJP08: ['IMG_1808.JPG', 'IMG_1814.JPG', 'IMG_1815.JPG', 'IMG_1816.JPG'],
  CJP10: ['IMG_1809.JPG', 'IMG_1814.JPG', 'IMG_1815.JPG'],
  CJP12: ['IMG_1810.JPG', 'IMG_1811.JPG', 'IMG_1812.JPG', 'IMG_1813.JPG'],
};

export function getBuildingPhotos(buildingId: string) {
  const folder = buildingId.slice('CJP'.length);
  return buildingPhotos[buildingId]?.map((file) => `/campus/edificios/${folder}/${file}`);
}
