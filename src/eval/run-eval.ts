import { runGoldEval } from "./gold-set";

const result = runGoldEval();
if (result.failures.length) {
  console.error("Civic-Sync gold set FAILED");
  for (const failure of result.failures) console.error(" -", failure);
  process.exit(1);
}
console.log(`Civic-Sync gold set passed (${result.passed} checks).`);
