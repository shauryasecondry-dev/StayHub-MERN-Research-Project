import { useEffect, useState } from "react";
export function useDebouncedValue(value, delay) {
  const [result, setResult] = useState(value);
  useEffect(() => { if (!delay) { setResult(value); return; } const timer = setTimeout(() => setResult(value), delay); return () => clearTimeout(timer); }, [value, delay]);
  return result;
}
