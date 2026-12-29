'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const DSL = require('@darabonba/parser');
const { parseStringPromise } = require('xml2js');
const Generator = require('../lib/generator');

const fixture = path.join(__dirname, 'fixtures/pop-ecs');
const expected = path.join(__dirname, 'expected/pop-ecs');
const file = 'src/main/java/com/aliyun/ecs20140526/Client.java';
const versionFile = 'com/aliyun/ecs20140526/sdk-ua/Client.properties';
const metadata = 'src/main/resources/' + versionFile;
const versionRule = { directory: ['src/main/resources'], filtering: ['true'], includes: [{ include: [versionFile] }] };

async function generate(outputDir, raw = false) {
  const pkg = JSON.parse(fs.readFileSync(path.join(fixture, 'Teafile'), 'utf8'));
  const main = path.join(fixture, pkg.main);
  if (!raw) {
    const [groupId, artifactId, version] = pkg.releases.java.split(':');
    Object.assign(pkg.java.packageInfo, { groupId, artifactId, version });
  }
  const gen = new Generator({ ...pkg, package: pkg.java.package, pkgDir: fixture, outputDir });
  await gen.visit(DSL.parse(fs.readFileSync(main, 'utf8'), main));
  const parsed = await parseStringPromise(fs.readFileSync(path.join(outputDir, 'pom.xml'), 'utf8'));
  // xml2js releases differ in the prototypes used for element objects.
  return JSON.parse(JSON.stringify(parsed));
}

describe('ECS DescribeRegions', function () {
  it('generates a package-local version from Maven resources before packaging', async function () {
    const outputDir = path.join(__dirname, 'output/pop-ecs');
    const pom = await generate(outputDir);
    const client = fs.readFileSync(path.join(outputDir, file), 'utf8');
    assert.ok(client.includes('Client.class.getResourceAsStream("sdk-ua/Client.properties")'));
    assert.ok(!client.includes('pom.properties'));
    assert.ok(!client.includes('8.11.7'));
    for (const name of [file, metadata]) {
      const content = fs.readFileSync(path.join(outputDir, name), 'utf8');
      assert.strictEqual(content.replace(/[ \t]+$/gm, ''), fs.readFileSync(path.join(expected, name), 'utf8'));
    }
    const expectedPom = await parseStringPromise(fs.readFileSync(path.join(expected, 'pom.xml'), 'utf8'));
    const resources = pom.project.build[0].resources[0].resource;
    assert.deepStrictEqual(pom.project.build[0].resources, JSON.parse(JSON.stringify(expectedPom.project.build[0].resources)));
    assert.deepStrictEqual(resources, [
      { directory: ['src/main/resources'], excludes: [{ exclude: [versionFile] }] },
      versionRule
    ]);
    const again = await generate(outputDir);
    assert.deepStrictEqual(again.project.build[0].resources[0].resource, resources);

    // Package coordinates can be filled in later by the release worker.
    const other = path.join(__dirname, 'output/pop-ecs-raw');
    await generate(other, true);
    assert.strictEqual(fs.readFileSync(path.join(other, file), 'utf8'), client);
    assert.strictEqual(fs.readFileSync(path.join(other, metadata), 'utf8'), 'sdk.project.version=${project.version}\n');
  });

  it('migrates the old SDK resource rule without duplicating filters or losing excludes', async function () {
    const outputDir = path.join(__dirname, 'output/pop-ecs-upgrade');
    fs.mkdirSync(outputDir, { recursive: true });
    const pom = fs.readFileSync(path.join(expected, 'pom.xml'), 'utf8').replace(/<resources>[\s\S]*?<\/resources>/,
      '<resources><resource><directory>./src/main/resources/</directory>' +
      '<excludes><exclude>private/**</exclude></excludes></resource>' +
      '<resource><directory>src/main/sdk-metadata</directory><filtering>true</filtering></resource></resources>');
    fs.writeFileSync(path.join(outputDir, 'pom.xml'), pom);
    for (let i = 0; i < 2; i++) {
      const { project } = await generate(outputDir);
      assert.deepStrictEqual(project.build[0].resources[0].resource, [
        { directory: ['./src/main/resources/'], excludes: [{ exclude: ['private/**', versionFile] }] },
        { directory: ['src/main/sdk-metadata'], filtering: ['true'], excludes: [{ exclude: [versionFile] }] },
        versionRule
      ]);
    }
  });

  it('preserves existing resource filters and the final project version', async function () {
    const outputDir = path.join(__dirname, 'output/pop-ecs-existing');
    fs.mkdirSync(outputDir, { recursive: true });
    const pom = '<project><modelVersion>4.0.0</modelVersion>' +
      '<groupId>com.aliyun</groupId><artifactId>ecs20140526</artifactId><version>${revision}</version>' +
      '<properties><revision>8.12.0</revision></properties>' +
      '<dependencies><dependency><groupId>com.aliyun</groupId><artifactId>tea-openapi</artifactId>' +
      '<version>0.3.22</version></dependency></dependencies>' +
      '<build><resources><resource><directory>custom</directory><filtering>false</filtering>' +
      '<includes><include>**/*.txt</include></includes></resource></resources></build></project>';
    fs.writeFileSync(path.join(outputDir, 'pom.xml'), pom);
    const { project } = await generate(outputDir);
    assert.deepStrictEqual(project.version, ['${revision}']);
    assert.deepStrictEqual(project.build[0].resources[0].resource, [
      { directory: ['custom'], filtering: ['false'], includes: [{ include: ['**/*.txt'] }] },
      versionRule
    ]);
  });
});
