import assert from "node:assert/strict";
import { normalisePhone } from "./phone";

let failed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    console.log("ok   " + name);
  } catch (e) {
    failed++;
    console.log("FAIL " + name);
    console.log(e);
  }
}

test("10 digit Indian mobile", () => assert.equal(normalisePhone("99880 88324"), "+919988088324"));
test("with +91 and spaces", () => assert.equal(normalisePhone("+91 99880 88324"), "+919988088324"));
test("with leading zero", () => assert.equal(normalisePhone("09988088324"), "+919988088324"));
test("with 91 prefix and no plus", () => assert.equal(normalisePhone("919988088324"), "+919988088324"));
test("international number is kept", () => assert.equal(normalisePhone("+44 1234 567890"), "+441234567890"));
test("too short is rejected", () => assert.equal(normalisePhone("12345"), null));
test("Indian number starting with 5 is rejected", () => assert.equal(normalisePhone("5988088324"), null));
test("letters are rejected", () => assert.equal(normalisePhone("abc"), null));

console.log(failed === 0 ? "\nAll phone tests passed" : `\n${failed} test(s) failed`);
process.exit(failed === 0 ? 0 : 1);
