// @vitest-environment node
// The header is read from bytes made here, so these tests need no tool.
import { describe, expect, it } from 'vitest'
import { readKtx2Header } from './ktx2.mjs'

const IDENTIFIER = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a]

/** A KTX2 header and the start of its data format descriptor, with nothing else. */
function fakeKtx2({ width, height, levels, scheme, transfer }) {
  const descriptor = 104
  const bytes = new Uint8Array(descriptor + 44)
  bytes.set(IDENTIFIER)
  const view = new DataView(bytes.buffer)
  const numbers = [0, 1, width, height, 0, 0, 1, levels, scheme, descriptor]
  numbers.forEach((number, i) => view.setUint32(12 + i * 4, number, true))
  bytes[descriptor + 14] = transfer
  return bytes
}

describe('the header of a KTX2 file', () => {
  const sample = { width: 1024, height: 2048, levels: 12, scheme: 2, transfer: 2 }
  const read = { width: 1024, height: 2048, levels: 12, supercompression: 'zstd', transfer: 'srgb' }

  it('reads the header of a KTX2 file', () => {
    expect(readKtx2Header(fakeKtx2(sample))).toEqual(read)
  })

  it('reads a header that does not start its buffer', () => {
    const shifted = new Uint8Array([0, 0, 0, ...fakeKtx2(sample)]).subarray(3)
    expect(readKtx2Header(shifted)).toEqual(read)
  })

  it('names the other supercompression schemes and linear data', () => {
    const header = (scheme) => readKtx2Header(fakeKtx2({ ...sample, scheme, transfer: 1 }))
    expect([0, 1, 3].map((scheme) => header(scheme).supercompression)).toEqual(['none', 'basislz', 'zlib'])
    expect(header(0).transfer).toBe('linear')
  })

  it('refuses a scheme or a transfer function it does not know', () => {
    expect(() => readKtx2Header(fakeKtx2({ ...sample, scheme: 9 }))).toThrow('Unknown supercompression scheme: 9')
    expect(() => readKtx2Header(fakeKtx2({ ...sample, transfer: 0 }))).toThrow('Unknown transfer function: 0')
  })

  it('refuses another kind of file', () => {
    expect(() => readKtx2Header(new Uint8Array(80))).toThrow('Not a KTX2 file')
    expect(() => readKtx2Header(new Uint8Array(0))).toThrow('Not a KTX2 file')
  })
})
