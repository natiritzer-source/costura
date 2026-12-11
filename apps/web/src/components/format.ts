export const formatPrice = (n: number) =>
  `$ ${n.toLocaleString('es', { maximumFractionDigits: 2 })}`
