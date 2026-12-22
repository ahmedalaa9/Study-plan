import type { IReportParser } from "./reportParser";

import { firstFileParser } from "./firstFileParser";
import { secondFileParser } from "./secondFileParser";

export const PARSERS: readonly IReportParser[] = [
  firstFileParser,
  secondFileParser,
];
