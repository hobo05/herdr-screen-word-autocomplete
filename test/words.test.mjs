import { test } from "node:test";
import assert from "node:assert/strict";
import { extractWordsNewestFirst, filterWords, partialWordBeforeCursor, textToInsert } from "../mod/words.js";

test("the partial word is the non-whitespace run that ends at the cursor", () => {
  assert.equal(partialWordBeforeCursor("$ grep fuz ", 10), "fuz");
  assert.equal(partialWordBeforeCursor("$ grep fuz", 10), "fuz");
});

test("a cursor after whitespace has no partial word", () => {
  assert.equal(partialWordBeforeCursor("$ grep ", 7), "");
  assert.equal(partialWordBeforeCursor("", 0), "");
});

test("a non-breaking space ends the partial word, as after Claude Code's prompt", () => {
  assert.equal(partialWordBeforeCursor("❯ ", 2), "");
  assert.equal(partialWordBeforeCursor("❯ sdf", 6), "sdf");
});

test("a non-breaking space separates words on screen", () => {
  assert.deepEqual(extractWordsNewestFirst("❯ alpha beta"), ["beta", "alpha"]);
});

test("the character under the cursor is not part of the partial word", () => {
  assert.equal(partialWordBeforeCursor("$ cat fuzzy", 8), "fu");
});

test("leading quotes and brackets are left out of the partial word", () => {
  assert.equal(partialWordBeforeCursor('$ echo "(fuz', 12), "fuz");
});

test("a word that starts with the typed text inserts only the rest", () => {
  assert.deepEqual(textToInsert("fuzzy", "fuz"), { erase: 0, text: "zy" });
  assert.deepEqual(textToInsert("fuz_bar", "fuz"), { erase: 0, text: "_bar" });
});

test("a word that does not start with the typed text replaces it", () => {
  assert.deepEqual(textToInsert("FuzzyFinder", "fuz"), { erase: 3, text: "FuzzyFinder" });
  assert.deepEqual(textToInsert("afuzz", "fuz"), { erase: 3, text: "afuzz" });
});

test("with nothing typed the whole word is inserted", () => {
  assert.deepEqual(textToInsert("fuzzy", ""), { erase: 0, text: "fuzzy" });
});

test("lists words newest first, once each, skipping short words", () => {
  assert.deepEqual(extractWordsNewestFirst("alpha beta ab\ngamma alpha"), ["alpha", "gamma", "beta"]);
});

test("trims surrounding quotes, brackets and trailing punctuation", () => {
  assert.deepEqual(
    extractWordsNewestFirst('"quoted" (paren) <angle> path/to/file.java:42: end.'),
    ["end", "path/to/file.java:42", "angle", "paren", "quoted"],
  );
});

test("counts characters, not bytes, toward the minimum length", () => {
  assert.deepEqual(extractWordsNewestFirst("éé ééé"), ["ééé"]);
});

test("an empty query keeps every word in order", () => {
  assert.deepEqual(filterWords(["b", "a"], ""), ["b", "a"]);
});

test("prefix matches come before substring and scattered matches, newest first within each", () => {
  const words = ["xrouter", "r-o-u-t", "routes", "PaymentRouter", "router"];
  assert.deepEqual(filterWords(words, "rout"), ["routes", "router", "xrouter", "PaymentRouter", "r-o-u-t"]);
});

test("a lowercase query ignores case, an uppercase one does not", () => {
  const words = ["PaymentRouter", "paymentrouter"];
  assert.deepEqual(filterWords(words, "router"), ["PaymentRouter", "paymentrouter"]);
  assert.deepEqual(filterWords(words, "Router"), ["PaymentRouter"]);
});

test("drops words missing a query character", () => {
  assert.deepEqual(filterWords(["alpha", "beta"], "z"), []);
});
