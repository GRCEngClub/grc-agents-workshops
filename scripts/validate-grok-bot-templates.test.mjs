import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const REPO = fileURLToPath(new URL("..", import.meta.url));
const TEMPLATES_DIR = join(REPO, "grok-bot-templates");

const ALLOWED_COLORS = new Set([
  "black",
  "brown",
  "red",
  "orange",
  "yellow",
  "green",
  "cyan",
  "blue",
  "violet",
  "magenta",
  "gray",
]);
const ALLOWED_MEMORY_KINDS = new Set(["profile", "log"]);

const templateDirs = readdirSync(TEMPLATES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

test("ships both questionnaires and tprm-watch Grok Bot templates", () => {
  assert.ok(templateDirs.includes("questionnaires"));
  assert.ok(templateDirs.includes("tprm-watch"));
});

for (const dir of templateDirs) {
  test(`grok-bot-templates/${dir}/recipe.json matches the Grok Bot template recipe schema`, () => {
    const raw = readFileSync(join(TEMPLATES_DIR, dir, "recipe.json"), "utf8");
    const recipe = JSON.parse(raw);

    assert.equal(typeof recipe.profile?.name, "string");
    assert.ok(recipe.profile.name.length > 0);
    assert.equal(typeof recipe.profile?.description, "string");
    assert.ok(recipe.profile.description.length > 0);
    if (recipe.profile.avatarColor !== undefined) {
      assert.ok(ALLOWED_COLORS.has(recipe.profile.avatarColor), `invalid avatarColor: ${recipe.profile.avatarColor}`);
    }

    assert.ok(Array.isArray(recipe.memory));
    for (const item of recipe.memory) {
      assert.equal(typeof item.content, "string");
      assert.ok(item.content.length > 0);
      if (item.kind !== undefined) {
        assert.ok(ALLOWED_MEMORY_KINDS.has(item.kind), `invalid memory kind: ${item.kind}`);
      }
    }

    assert.ok(Array.isArray(recipe.skills) && recipe.skills.length > 0);
    const skillNames = new Set();
    for (const skill of recipe.skills) {
      assert.equal(typeof skill.name, "string");
      assert.ok(skill.name.length > 0);
      assert.equal(typeof skill.description, "string");
      assert.ok(skill.description.length > 0);
      assert.equal(typeof skill.content, "string");
      assert.ok(skill.content.length > 0);
      skillNames.add(skill.name);
    }

    assert.ok(Array.isArray(recipe.routines) && recipe.routines.length > 0);
    for (const routine of recipe.routines) {
      assert.equal(typeof routine.name, "string");
      assert.ok(routine.name.length > 0);
      assert.equal(typeof routine.slug, "string");
      assert.match(routine.slug, /^[a-z0-9-]+$/);
      assert.equal(typeof routine.description, "string");
      assert.ok(routine.description.length > 0);
      assert.equal(typeof routine.content, "string");
      assert.ok(routine.content.length > 0);
    }

    assert.ok(Array.isArray(recipe.plugins));

    if (recipe.gettingStarted !== undefined) {
      assert.equal(typeof recipe.gettingStarted.skill, "string");
      assert.ok(
        skillNames.has(recipe.gettingStarted.skill),
        `gettingStarted.skill "${recipe.gettingStarted.skill}" must match one of recipe.skills`
      );
    }
  });
}
