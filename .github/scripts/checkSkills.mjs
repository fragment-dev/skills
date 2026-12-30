import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';

const skillNames = readdirSync('skills', { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const checkSkill = (name) => {
  const file = `skills/${name}/SKILL.md`;
  if (!existsSync(file)) return [`${file}: missing`];

  const markdown = readFileSync(file, 'utf8');
  const frontmatter = markdown.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  const errors = [];

  if (frontmatter.match(/^name: *(.*?) *$/m)?.[1] !== name) {
    errors.push(`${file}: frontmatter name must be "${name}"`);
  }
  if (!/^description: *(?!""|'')\S/m.test(frontmatter)) {
    errors.push(`${file}: frontmatter description is missing`);
  }

  [...markdown.matchAll(/^ *```json\b.*\n([\s\S]*?)^ *```/gm)].forEach(
    (block) => {
      try {
        JSON.parse(block[1]);
      } catch (error) {
        const line = markdown.slice(0, block.index).split('\n').length;
        errors.push(`${file}:${line}: invalid JSON: ${error.message}`);
      }
    },
  );
  return errors;
};

const checkReadme = () => {
  const readme = readFileSync('README.md', 'utf8');
  const links = [...readme.matchAll(/\]\(([^)\s]+)\)/g)].map(
    ([, link]) => link,
  );
  return [
    ...skillNames
      .filter(
        (name) => !readme.includes(`| [${name}](skills/${name}/SKILL.md)`),
      )
      .map((name) => `README.md: ${name} is not in the skills table`),
    ...links
      .filter((link) => !/^(https?:|mailto:|#)/.test(link))
      .filter((link) => !existsSync(link.split('#')[0]))
      .map((link) => `README.md: broken link ${link}`),
  ];
};

// The CLI skips a skill it cannot parse and still exits 0.
const checkCliOutput = (file) => {
  const listedNames = stripVTControlCharacters(readFileSync(file, 'utf8'))
    .split('\n')
    .map((line) => line.replace(/^[|│\s]+/, '').trim());
  return skillNames
    .filter((name) => !listedNames.includes(name))
    .map((name) => `skills CLI did not list ${name}`);
};

const [flag, cliOutputFile] = process.argv.slice(2);
const errors =
  flag === '--cli-output'
    ? checkCliOutput(cliOutputFile)
    : [
        ...(skillNames.length ? [] : ['skills: no skills found']),
        ...skillNames.flatMap(checkSkill),
        ...checkReadme(),
      ];

errors.forEach((error) => console.error(error));
if (errors.length) process.exit(1);
console.log(`Checked ${skillNames.length} skills.`);
