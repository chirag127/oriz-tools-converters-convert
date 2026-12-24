import { describe, expect, it } from 'vitest'
import { convertColor, parseColor, rgbToHex, rgbToHsl } from '../src/lib/color'

describe('color', () => {
  it('parses hex short + long', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 })
    expect(parseColor('#7c3aed')).toEqual({ r: 124, g: 58, b: 237, a: 1 })
  })

  it('rgb to hex', () => {
    expect(rgbToHex({ r: 124, g: 58, b: 237, a: 1 })).toBe('#7c3aed')
  })

  it('rgb to hsl for violet', () => {
    const hsl = rgbToHsl({ r: 124, g: 58, b: 237, a: 1 })
    expect(hsl.h).toBe(262)
    expect(Math.round(hsl.s * 100)).toBe(83)
    expect(Math.round(hsl.l * 100)).toBe(58)
  })

  it('parses rgb() and hsl()', () => {
    expect(parseColor('rgb(255, 0, 0)')).toEqual({ r: 255, g: 0, b: 0, a: 1 })
    const c = convertColor('hsl(0, 100%, 50%)')
    expect(c.hex).toBe('#ff0000')
  })

  it('handles alpha', () => {
    const c = convertColor('#7c3aed80')
    expect(c.hex.length).toBe(9)
    expect(c.rgb.startsWith('rgba(')).toBe(true)
  })

  it('rejects junk', () => {
    expect(() => parseColor('not-a-color')).toThrow()
  })

  it.each([
    'rgb(1,2)', 'rgb(nope,0,0)', 'rgb(1x,2,3)', 'rgb(1,2,3,4,5)',
    'rgb(1,,2,3)', 'rgb(1,2,3,)', 'rgb(1e999,0,0)', 'rgba(1,2,3,nope)',
    'hsl(0,100%)', 'hsl(0,100junk,50%)', 'hsl(nope,100%,50%)',
    'hsla(0,100%,50%,Infinity)', 'hsl(0,100%,50%,1,2)',
  ])('rejects malformed functional color %s', (input) => {
    expect(() => convertColor(input)).toThrow()
  })

  it.each([
    ['rgba(255, 0, 0, 0.5)', '#ff000080'],
    ['rgb(255 0 0 / .5)', '#ff000080'],
    ['hsla(0, 100%, 50%, .5)', '#ff000080'],
    ['hsl(0 100% 50% / .5)', '#ff000080'],
    ['rgb(2.55e2, 0, 0)', '#ff0000'],
  ])('preserves valid functional color %s', (input, hex) => {
    expect(convertColor(input).hex).toBe(hex)
  })
})
