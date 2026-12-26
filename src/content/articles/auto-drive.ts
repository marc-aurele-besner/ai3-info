import type { Reading } from "@/utils/reading";
import type { Article } from "../types";

export const autoDrive = (reading: Reading): Article => ({
  answer: String(reading.blockHeight),
  sections: [],
  sources: [],
});
