const ascii = (text: string) => [...new TextEncoder().encode(text)]

const uint16 = (value: number) => [(value >>> 8) & 0xff, value & 0xff]

const uint32 = (value: number) => [...uint16(value >>> 16), ...uint16(value & 0xffff)]

const uint32LittleEndian = (value: number) => uint32(value).reverse()

export const pngBytes = (width: number, height: number) =>
  new Uint8Array([
    0x89,
    ...ascii('PNG\r\n\x1a\n'),
    ...uint32(13),
    ...ascii('IHDR'),
    ...uint32(width),
    ...uint32(height),
    8,
    2,
    0,
    0,
    0,
    ...uint32(0),
  ])

const exifOrientation = (orientation: number) => {
  const exif = [
    ...ascii('Exif\0\0MM'),
    ...uint16(42),
    ...uint32(8),
    ...uint16(1),
    ...uint16(0x0112),
    ...uint16(3),
    ...uint32(1),
    ...uint16(orientation),
    ...uint16(0),
    ...uint32(0),
  ]

  return [0xff, 0xe1, ...uint16(exif.length + 2), ...exif]
}

export const jpegBytes = (width: number, height: number, orientation?: number) =>
  new Uint8Array([
    0xff,
    0xd8,
    0xff,
    0xe0,
    ...uint16(16),
    ...ascii('JFIF\0'),
    1,
    1,
    0,
    0,
    1,
    0,
    1,
    0,
    0,
    ...(orientation === undefined ? [] : exifOrientation(orientation)),
    0xff,
    0xc0,
    ...uint16(11),
    8,
    ...uint16(height),
    ...uint16(width),
    1,
    1,
    0x11,
    0,
    0xff,
    0xd9,
  ])

export const webpBytes = (width: number, height: number) => {
  const dimensions = ((width - 1) | ((height - 1) << 14)) >>> 0
  const chunk = [0x2f, ...uint32LittleEndian(dimensions), 0, 0, 0]

  return new Uint8Array([
    ...ascii('RIFF'),
    ...uint32LittleEndian(12 + chunk.length),
    ...ascii('WEBPVP8L'),
    ...uint32LittleEndian(chunk.length),
    ...chunk,
  ])
}
