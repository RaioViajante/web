import assert from "node:assert/strict";
import test from "node:test";
import { cvCopy } from "../lib/cv.ts";
import { ptCv, ptPageSeo, ptSearchDescriptions } from "../lib/pt.ts";
import { counterpartsOf, routeAliases, routes } from "../lib/routes.ts";

const strings = (value) =>
  typeof value === "string" ? [value] : Object.values(value).flatMap(strings);
const shape = (value) =>
  typeof value === "string"
    ? "string"
    : Array.isArray(value)
      ? value.map(shape)
      : Object.fromEntries(
          Object.entries(value).map(([key, item]) => [key, shape(item)]),
        );

test("the CV is declared in both languages with its own metadata and search copy", () => {
  assert.deepEqual(counterpartsOf("cv", "en"), [
    { locale: "pt-BR", path: "/pt/cv" },
  ]);
  assert.deepEqual(counterpartsOf("cv", "pt-BR"), [
    { locale: "en", path: "/cv" },
  ]);
  assert.equal(ptPageSeo.cv?.title, "currículo");
  assert.ok(ptSearchDescriptions.cv);
});

test("the résumé paths lead to the CV in the same language", () => {
  assert.deepEqual(routeAliases, [
    { source: "/resume", destination: routes.cv.en },
    { source: "/pt/resume", destination: routes.cv["pt-BR"] },
  ]);
});

test("both languages have the same jobs, skills and rows, fully written", () => {
  assert.deepEqual(shape(ptCv), shape(cvCopy));
  for (const text of [...strings(cvCopy), ...strings(ptCv)])
    assert.ok(text.trim().length > 0);
  assert.deepEqual(ptCv.contact.rows, cvCopy.contact.rows);
});

test("the CV shows the public email and no other, and no phone number", () => {
  for (const text of [...strings(cvCopy), ...strings(ptCv)]) {
    for (const [email] of text.matchAll(/[^\s:]+@[^\s@]+\.[^\s@]+/g))
      assert.equal(email, "mail@raioviajante.com");
    assert.doesNotMatch(text, /^tel:/);
    // Years are the only numbers: nothing with eight or more digits.
    assert.doesNotMatch(text, /\d(?:[\s().+-]*\d){7,}/);
  }
  assert.equal(cvCopy.location, "São Paulo, Brazil");
  assert.equal(ptCv.location, "São Paulo, Brasil");
});
