export interface CardProps<Q> {
  q: Q
  /** Called with the score fraction 0..1 once the question is answered/graded. */
  onResult?: (fraction: number) => void
}
