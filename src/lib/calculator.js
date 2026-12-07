// Hitung token kalkulator (× dan ÷ didahulukan). Pembulatan dilakukan pemanggil
// di akhir, bukan per langkah, agar 10 ÷ 4 × 2 tetap 5.
export function evaluate(tokens, current) {
  const nums = [...tokens]
  if (current !== '') nums.push(Number(current))

  const reduced = []
  for (let i = 0; i < nums.length; i++) {
    const t = nums[i]
    if ((t === '×' || t === '÷') && typeof reduced[reduced.length - 1] === 'number') {
      const b = nums[i + 1]
      if (typeof b !== 'number') break
      const a = reduced.pop()
      reduced.push(t === '×' ? a * b : a / b)
      i++
    } else {
      reduced.push(t)
    }
  }

  let acc = typeof reduced[0] === 'number' ? reduced[0] : 0
  for (let j = 1; j < reduced.length; j += 2) {
    const b = reduced[j + 1]
    if (typeof b !== 'number') break
    acc = reduced[j] === '+' ? acc + b : acc - b
  }
  return acc
}
