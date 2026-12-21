// Keep the same payload until a write is confirmed; overlapping taps are ignored.
export class RetryableAdds<T> {
  private attempts = new Map<string, { value: T; running: boolean }>();

  begin(key: string, create: () => T): T | null {
    const attempt = this.attempts.get(key);
    if (attempt?.running) return null;
    const value = attempt ? attempt.value : create();
    this.attempts.set(key, { value, running: true });
    return value;
  }

  complete(key: string, saved: boolean): void {
    if (saved) this.attempts.delete(key);
    else {
      const attempt = this.attempts.get(key);
      if (attempt) attempt.running = false;
    }
  }

  values(): T[] {
    return [...this.attempts.values()].map((attempt) => attempt.value);
  }
}