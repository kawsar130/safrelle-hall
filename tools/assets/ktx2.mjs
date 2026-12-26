// Reads the header of a KTX2 file: its size, its mip levels, and whether it holds colour or data.
// https://registry.khronos.org/KTX/specs/2.0/ktxspec.v2.html

const IDENTIFIER = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a]

// Both lists are in the order of the numbers in the file.
const SCHEMES = ['none', 'basislz', 'zstd', 'zlib']
const TRANSFERS = { 1: 'linear', 2: 'srgb' }

/** The header of the KTX2 file in `bytes`. */
export function readKtx2Header(bytes) {
  if (IDENTIFIER.some((byte, i) => bytes[i] !== byte)) throw new Error('Not a KTX2 file')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const number = (offset) => view.getUint32(offset, true)

  const scheme = number(44)
  const supercompression = SCHEMES[scheme]
  if (!supercompression) throw new Error(`Unknown supercompression scheme: ${scheme}`)
  // The data format descriptor: its total size, two words, the colour model and primaries, then this byte.
  const code = view.getUint8(number(48) + 14)
  const transfer = TRANSFERS[code]
  if (!transfer) throw new Error(`Unknown transfer function: ${code}`)

  return { width: number(20), height: number(24), levels: number(40), supercompression, transfer }
}
