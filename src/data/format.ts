/**
 * Formatação pt-BR para valores exibidos às crianças.
 * No Brasil o separador decimal é a vírgula: 1,5 kg, R$ 12,50 — nunca 1.5.
 */

/** Número com vírgula decimal, sem zeros desnecessários (12 -> "12", 1.5 -> "1,5"). */
export function formatDecimalBR(value: number, maxFractionDigits = 2): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Number(value.toFixed(maxFractionDigits));
  return rounded.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  });
}

/** Valor em reais: formatBRL(12) -> "R$ 12"; formatBRL(12.5) -> "R$ 12,50". */
export function formatBRL(value: number): string {
  if (!Number.isFinite(value)) return 'R$ 0';
  const hasCents = Math.abs(value - Math.round(value)) > 0.001;
  const formatted = value.toLocaleString('pt-BR', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `R$ ${formatted}`;
}

/** Peso: formatKg(1.5) -> "1,5 kg"; formatKg(42) -> "42 kg". */
export function formatKg(value: number): string {
  return `${formatDecimalBR(value, 1)} kg`;
}

/** Comprimento em metros com vírgula: formatMeters(1.5) -> "1,5 m". */
export function formatMeters(value: number): string {
  return `${formatDecimalBR(value, 2)} m`;
}
