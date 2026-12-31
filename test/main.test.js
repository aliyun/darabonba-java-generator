'use strict';

const path = require('path');
const fs = require('fs');
const assert = require('assert');
const { spawnSync } = require('child_process');

const DSL = require('@darabonba/parser');

let Generator = require('../lib/generator');

async function msleep(n) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve();
    }, n);
  });
}

function generate(mainFilePath, outputDir, testPath = 'src/main/java/com/aliyun/test/Client.java', options = {}) {
  const generator = new Generator({
    outputDir,
    baseClient: 'com.aliyun.test.BaseClient',
    package: 'com.aliyun.test',
    java: {},
    ...options
  });

  const dsl = fs.readFileSync(mainFilePath, 'utf8');
  const ast = DSL.parse(dsl, mainFilePath);
  generator.visit(ast);
  return fs.readFileSync(path.join(outputDir, testPath), 'utf8');
}

function check(mainFilePath, outputDir, expectedPath, testPath = 'src/main/java/com/aliyun/test/Client.java', options = {}) {
  const expected = fs.readFileSync(expectedPath, 'utf8');
  assert.deepStrictEqual(generate(mainFilePath, outputDir, testPath, options), expected);
}

describe('new Generator', function () {
  it('must pass in outputDir', function () {
    assert.throws(function () {
      new Generator({});
    }, function (err) {
      assert.deepStrictEqual(err.message,
        'Darafile -> java -> javaPackage should not empty, please add java option into Darafile.example:\n"java": {"package": "com.aliyun.test"}');
      return true;
    });
  });

  it('one model should ok', function () {
    const outputDir = path.join(__dirname, 'output/model');
    const mainFilePath = path.join(__dirname, 'fixtures/model/main.dara');
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/model/Client.java'));
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/model/MyModel.java'), 'src/main/java/com/aliyun/test/models/MyModel.java');
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/model/NewMyModel.java'), 'src/main/java/com/aliyun/test/models/NewMyModel.java');
  });

  it('enableMinimizeModelName should ok', function () {
    const outputDir = path.join(__dirname, 'output/model');
    const mainFilePath = path.join(__dirname, 'fixtures/model/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/model/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/model/Client.java'));
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/model/MinimizeModel.java'), 'src/main/java/com/aliyun/test/models/MyModel.java', {
      pkgDir: path.join(__dirname, 'fixtures/model'),
      enableMinimizeModelName: true,
      ...pkg
    });
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/model/MinimizeModel.java'), 'src/main/java/com/aliyun/test/models/MyModel.java', {
      pkgDir: path.join(__dirname, 'fixtures/model'),
      ...pkg
    });
  });

  it('one api should ok', function () {
    const outputDir = path.join(__dirname, 'output/api');
    const mainFilePath = path.join(__dirname, 'fixtures/api/main.dara');
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/api/Client.java'));
  });

  it('one function should ok', function () {
    const outputDir = path.join(__dirname, 'output/function');
    const mainFilePath = path.join(__dirname, 'fixtures/function/main.dara');
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/function/Client.java'));
  });

  it('statements should ok', function () {
    const outputDir = path.join(__dirname, 'output/statements');
    const mainFilePath = path.join(__dirname, 'fixtures/statements/main.dara');
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/statements/Client.java'));
  });

  it('comment should ok', function () {
    const outputDir = path.join(__dirname, 'output/comment');
    const mainFilePath = path.join(__dirname, 'fixtures/comment/main.dara');
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/comment/Client.java'), 'src/main/java/com/aliyun/test/Client.java', { editable: true });
    assert.deepStrictEqual(fs.readFileSync(path.join(__dirname, 'fixtures/comment/models/Test1.java'), 'utf8'),
      fs.readFileSync(path.join(outputDir, 'src/main/java/com/aliyun/test/models/Test1.java'), 'utf8'));
    assert.deepStrictEqual(fs.readFileSync(path.join(__dirname, 'fixtures/comment/models/Test2.java'), 'utf8'),
      fs.readFileSync(path.join(outputDir, 'src/main/java/com/aliyun/test/models/Test2.java'), 'utf8'));
    assert.deepStrictEqual(fs.readFileSync(path.join(__dirname, 'fixtures/comment/models/Test3.java'), 'utf8'),
      fs.readFileSync(path.join(outputDir, 'src/main/java/com/aliyun/test/models/Test3.java'), 'utf8'));
    assert.deepStrictEqual(fs.readFileSync(path.join(__dirname, 'fixtures/comment/models/Test4.java'), 'utf8'),
      fs.readFileSync(path.join(outputDir, 'src/main/java/com/aliyun/test/models/Test4.java'), 'utf8'));
  });

  it('complex should ok', function () {
    const outputDir = path.join(__dirname, 'output/complex');
    const mainFilePath = path.join(__dirname, 'fixtures/complex/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/complex/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/complex/NameTest.java'), 'src/main/java/com/aliyun/test/NameTest.java', {
      pkgDir: path.join(__dirname, 'fixtures/complex'),
      ...pkg,
      editable: 1
    });
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/complex/ComplexRequest.java'), 'src/main/java/com/aliyun/test/models/ComplexRequest.java', {
      pkgDir: path.join(__dirname, 'fixtures/complex'),
      ...pkg,
      editable: 0
    });
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/complex/ImplementsTest.java'), 'src/main/java/com/aliyun/test/ImplementsTest.java', {
      pkgDir: path.join(__dirname, 'fixtures/complex'),
      ...pkg
    });
  });

  it('import should ok', function () {
    const outputDir = path.join(__dirname, 'output/import');
    const mainFilePath = path.join(__dirname, 'fixtures/import/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/import/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/import/Client.java'), 'src/main/java/com/aliyun/test/Client.java', {
      pkgDir: path.join(__dirname, 'fixtures/import'),
      ...pkg,
      editable: 'test-other'
    });
  });

  it('try should ok', function () {
    const outputDir = path.join(__dirname, 'output/try');
    const mainFilePath = path.join(__dirname, 'fixtures/try/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/try/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/try/Client.java'), 'src/main/java/com/aliyun/test/Client.java', {
      pkgDir: path.join(__dirname, 'fixtures/try'),
      ...pkg,
      editable: false
    });
  });

  it('tea should ok', function () {
    const outputDir = path.join(__dirname, 'output/tea');
    const mainFilePath = path.join(__dirname, 'fixtures/tea/main.tea');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/tea/Teafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/tea/Client.java'), 'src/main/java/com/aliyun/test/Client.java', {
      pkgDir: path.join(__dirname, 'fixtures/tea'),
      ...pkg,
      editable: 'true'
    });
  });

  it('extend should ok', function () {
    const outputDir = path.join(__dirname, 'output/extend');
    const mainFilePath = path.join(__dirname, 'fixtures/extend/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/extend/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/extend/Client.java'), 'src/main/java/com/aliyun/test/Client.java', {
      pkgDir: path.join(__dirname, 'fixtures/extend'),
      ...pkg
    });
  });

  it('set should ok', function () {
    const outputDir = path.join(__dirname, 'output/set');
    const mainFilePath = path.join(__dirname, 'fixtures/set/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/set/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/set/Client.java'), 'src/main/java/com/aliyun/test/Client.java', {
      pkgDir: path.join(__dirname, 'fixtures/set'),
      exec: true,
      ...pkg
    });
  });
  it('main should ok', function () {
    const outputDir = path.join(__dirname, 'output/main');
    const mainFilePath = path.join(__dirname, 'fixtures/main/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/main/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/main/Client.java'), 'src/main/java/com/aliyun/test/Client.java', {
      pkgDir: path.join(__dirname, 'fixtures/main'),
      ...pkg
    });
  });
  it('for should ok', function () {
    const outputDir = path.join(__dirname, 'output/for');
    const mainFilePath = path.join(__dirname, 'fixtures/for/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/for/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/for/Client.java'), 'src/main/java/com/aliyun/test/Client.java', {
      pkgDir: path.join(__dirname, 'fixtures/for'),
      ...pkg
    });
  });
  it('typedef should ok', function () {
    const outputDir = path.join(__dirname, 'output/typedef');
    const mainFilePath = path.join(__dirname, 'fixtures/typedef/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/typedef/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/typedef/Client.java'), 'src/main/java/com/aliyun/test/Client.java', {
      pkgDir: path.join(__dirname, 'fixtures/typedef'),
      ...pkg
    });
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/typedef/M.java'), 'src/main/java/com/aliyun/test/models/M.java', {
      pkgDir: path.join(__dirname, 'fixtures/typedef'),
      ...pkg
    });
  });

  it('OpenAPI constructors should compare final and initial parent endpoints', function () {
    const outputDir = path.join(__dirname, 'output/openapi');
    if (fs.existsSync(outputDir)) {
      fs.rmdirSync(outputDir, { recursive: true });
    }
    const pkgDir = path.join(__dirname, 'fixtures/openapi');
    const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'Darafile'), 'utf8'));
    const generated = generate(path.join(pkgDir, 'main.dara'), outputDir,
      'src/main/java/com/aliyun/test/Client.java', { pkgDir, ...pkg });

    assert.ok(!generated.includes('this._attributeMap'));
    assert.ok(!generated.includes('com.aliyun.gateway.spi'));
    const superCall = generated.indexOf('super(config);');
    const snapshot = generated.indexOf('final String __userAgentInitialEndpoint2 = super._endpoint;');
    const getEndpoint = generated.indexOf('this._endpoint = Client.getEndpoint(');
    assert.ok(superCall >= 0 && snapshot > superCall && getEndpoint > snapshot);
    assert.ok(generated.slice(superCall, snapshot).trim() === 'super(config);');
    assert.strictEqual((generated.match(/final String __userAgentInitialEndpoint2 = super\._endpoint;/g) || []).length, 1);
    assert.ok(generated.includes('String __userAgentInitialEndpoint1 = "occupied";'));
    assert.ok(!generated.includes('final String __userAgentInitialEndpoint = super._endpoint;'));
    assert.ok(generated.includes('super._endpoint = this._endpoint;'));
    assert.ok(generated.includes('if (super._endpoint == null || super._endpoint.isEmpty())'));
    assert.ok(generated.includes('!java.util.Objects.equals(super._endpoint, __userAgentInitialEndpoint2)'));
    assert.ok(generated.includes('__uaMetadata.put("endpointSource", "p");'));
    assert.ok(generated.includes('__uaMetadata.put("endpointSource", "l");'));
    assert.ok(generated.includes('"productVersion", __getProductVersion()'));
    assert.ok(!generated.includes('__UserAgentSuperConfig'));
    assert.ok(!generated.includes('__userAgentProvided'));
  });

  it('OpenAPI constructor helpers should avoid catch variables', function () {
    const generator = new Generator({
      outputDir: path.join(__dirname, 'output/openapi-catch-collision'),
      package: 'com.aliyun.test',
      java: {}
    });
    generator.comments = new Map();
    generator.isOpenApiProduct = true;
    generator.eachInit({
      annotation: null,
      tokenRange: [0, 0],
      params: { type: 'params', params: [] },
      initBody: {
        type: 'stmts',
        stmts: [
          { type: 'super', args: [], tokenRange: [0, 0] },
          {
            type: 'try',
            tryBlock: { type: 'stmts', stmts: [], tokenRange: [0, 0] },
            catchId: { lexeme: '__userAgentInitialEndpoint' },
            catchBlock: { type: 'stmts', stmts: [], tokenRange: [0, 0] },
            tokenRange: [0, 0]
          }
        ],
        tokenRange: [0, 0]
      }
    }, 0);
    assert.ok(generator.output.includes('final String __userAgentInitialEndpoint1 = super._endpoint;'));
    assert.ok(generator.output.includes('!java.util.Objects.equals(super._endpoint, __userAgentInitialEndpoint1)'));
  });

  it('OpenAPI product shapes and the retained helper should compile and execute', async function () {
    this.timeout(60000);
    const rootDir = path.join(__dirname, 'output/openapi-loopback');
    if (fs.existsSync(rootDir)) {
      fs.rmdirSync(rootDir, { recursive: true });
    }
    const pkgDir = path.join(__dirname, 'fixtures/openapi');
    const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'Darafile'), 'utf8'));
    const classesDir = path.join(rootDir, 'classes');
    const sources = [];
    function write(relative, content) {
      const target = path.join(rootDir, relative);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
      return target;
    }
    function generateClient(fixture, className, unresolvedVersion = false) {
      const outputDir = path.join(rootDir, `generated-${className}`);
      if (unresolvedVersion) {
        fs.mkdirSync(outputDir, { recursive: true });
        fs.writeFileSync(path.join(outputDir, 'pom.xml'), '<project><modelVersion>4.0.0</modelVersion>' +
          '<groupId>com.aliyun</groupId><artifactId>example</artifactId><version>${revision}</version>' +
          '<dependencies><dependency><groupId>com.aliyun</groupId><artifactId>tea-openapi</artifactId>' +
          '<version>0.3.22</version></dependency></dependencies></project>');
      }
      const clientPath = `src/main/java/com/aliyun/test/${className}.java`;
      const generated = generate(path.join(pkgDir, fixture), outputDir, clientPath, {
        pkgDir,
        ...pkg,
        java: { ...pkg.java, className }
      });
      sources.push(path.join(outputDir, clientPath));
      assert.strictEqual(generated, fs.readFileSync(path.join(pkgDir, className + '.java'), 'utf8'));
      return generated;
    }

    generateClient('main.dara', 'Client');
    const override = generateClient('override.dara', 'OverrideClient');
    assert.ok(override.includes('final String __userAgentInitialEndpoint = super._endpoint;'));
    const runtimeVersion = generateClient('main.dara', 'RuntimeVersionClient', true);
    assert.ok(runtimeVersion.includes('"productVersion", __getProductVersion()'));
    const helper = generateClient('side-effect-super.dara', 'HelperClient');
    assert.strictEqual((helper.match(/super\(HelperClient\.pass\(config\)\);/g) || []).length, 1);
    assert.ok(helper.includes('__uaMetadata.put("endpointSource", "u");'));
    assert.ok(!helper.includes('__userAgentEvaluate'));
    assert.ok(!helper.includes('__UserAgentSuperConfig'));

    sources.push(write('src/com/aliyun/tea/TeaModel.java',
      'package com.aliyun.tea; public class TeaModel {}\n'));
    sources.push(write('src/com/aliyun/teaopenapi/models/Config.java', `package com.aliyun.teaopenapi.models;
public class Config {
  public String endpoint;
  public String regionId;
  public Boolean disableHttp2;
  public Boolean returnErrorResponse;
}
`));
    sources.push(write('src/com/aliyun/teaopenapi/Client.java', `package com.aliyun.teaopenapi;
import com.aliyun.teaopenapi.models.Config;
import java.util.HashMap;
import java.util.Map;
public class Client {
  public String _endpoint;
  public AttributeMap _attributeMap = new AttributeMap();
  public Client(Config config) {
    this._endpoint = config == null ? null : config.endpoint;
  }
  public static class AttributeMap {
    public Map<String, String> key = new HashMap<String, String>();
  }
}
`));
    sources.push(write('src/Loopback.java', `import com.aliyun.teaopenapi.models.Config;
import com.aliyun.test.Client;
import com.aliyun.test.OverrideClient;
import com.aliyun.test.HelperClient;
import com.aliyun.test.RuntimeVersionClient;
public class Loopback {
  private static void check(boolean condition, String message) {
    if (!condition) { throw new AssertionError(message); }
  }
  private static Config config(String endpoint) {
    Config config = new Config();
    config.endpoint = endpoint;
    config.regionId = "cn-hangzhou";
    return config;
  }
  public static void main(String[] args) throws Exception {
    Client provided = new Client(config("provided.example.com"), false);
    check("provided.example.com".equals(provided._endpoint), "provided endpoint changed");
    check("p".equals(provided._attributeMap.key.get("endpointSource")), "provided endpoint must be p");
    check((args.length == 0 ? "u" : args[0]).equals(provided._attributeMap.key.get("productVersion")), "read the packaged version for explicit versions too");

    Client resolved = new Client(config(null), true);
    check("ecs.cn-hangzhou.example.com".equals(resolved._endpoint), "product endpoint was not resolved");
    check("l".equals(resolved._attributeMap.key.get("endpointSource")), "resolved endpoint must be l");

    Client empty = new Client(config(null), false);
    check(empty._endpoint == null, "empty endpoint changed");
    check("u".equals(empty._attributeMap.key.get("endpointSource")), "empty endpoint must be u");

    OverrideClient overridden = new OverrideClient(config("provided.example.com"), false);
    check("override.example.com".equals(overridden._endpoint), "override endpoint was not used");
    check("l".equals(overridden._attributeMap.key.get("endpointSource")), "override endpoint must be l");

    Config helperConfig = config("provided.example.com");
    HelperClient helper = new HelperClient(helperConfig);
    check("cn-hangzhou-called".equals(helperConfig.regionId), "helper did not execute exactly once");
    check("provided.example.com".equals(helper._endpoint), "helper endpoint changed");
    check("u".equals(helper._attributeMap.key.get("endpointSource")), "helper source must be u");

    String expectedVersion = args.length == 0 ? "u" : args[0];
    RuntimeVersionClient runtimeVersion = new RuntimeVersionClient(config("provided.example.com"), false);
    check(expectedVersion.equals(runtimeVersion._attributeMap.key.get("productVersion")),
      "filtered product version");
  }
}
`));
    fs.mkdirSync(classesDir, { recursive: true });
    const compiled = spawnSync('javac', ['-encoding', 'UTF-8', '-d', classesDir, ...sources], {
      encoding: 'utf8', maxBuffer: 16 * 1024 * 1024
    });
    assert.strictEqual(compiled.status, 0, compiled.error ? compiled.error.stack :
      `signal=${compiled.signal}\n${compiled.stderr || compiled.stdout}`);
    // An unrelated product on the same classpath must not supply our version.
    write('classes/com/aliyun/other/sdk-ua/Client.properties', 'sdk.project.version=9.9.9\n');
    const executed = spawnSync('java', ['-cp', classesDir, 'Loopback'], { encoding: 'utf8' });
    assert.strictEqual(executed.status, 0, executed.stderr || executed.stdout);
    const metadataDir = path.join(classesDir, 'com/aliyun/test/sdk-ua');
    fs.mkdirSync(metadataDir, { recursive: true });
    const writeVersion = value => {
      for (const name of ['Client', 'RuntimeVersionClient']) {
        fs.writeFileSync(path.join(metadataDir, name + '.properties'), 'sdk.project.version=' + value + '\n');
      }
    };
    writeVersion('${project.version}');
    const raw = spawnSync('java', ['-cp', classesDir, 'Loopback'], { encoding: 'utf8' });
    assert.strictEqual(raw.status, 0, raw.stderr || raw.stdout);
    writeVersion('7.7.7');
    const withPackageMetadata = spawnSync('java', ['-cp', classesDir, 'Loopback', '7.7.7'], { encoding: 'utf8' });
    assert.strictEqual(withPackageMetadata.status, 0, withPackageMetadata.stderr || withPackageMetadata.stdout);
    // Replay the already compiled product with a Core that predates _attributeMap.
    // Also compile the same product sources against that Core from scratch.
    const legacyDir = path.join(rootDir, 'legacy');
    fs.mkdirSync(legacyDir, { recursive: true });
    const legacyCore = write('legacy-src/com/aliyun/teaopenapi/Client.java', `package com.aliyun.teaopenapi;
public class Client {
  public String _endpoint;
  public Client(com.aliyun.teaopenapi.models.Config config) {
    _endpoint = config.endpoint;
  }
}
`);
    const legacyCaller = write('legacy-src/LegacyCaller.java', `public class LegacyCaller {
  public static void main(String[] args) throws Exception {
    com.aliyun.teaopenapi.models.Config config = new com.aliyun.teaopenapi.models.Config();
    config.endpoint = "old.example.com";
    com.aliyun.test.Client product = new com.aliyun.test.Client(config, false);
    if (!config.endpoint.equals(product._endpoint)) {
      throw new AssertionError("legacy endpoint changed");
    }
  }
}
`);
    const legacyClasspath = [legacyDir, classesDir].join(path.delimiter);
    const compileLegacy = (...files) => {
      const result = spawnSync('javac', ['-encoding', 'UTF-8', '-cp', legacyClasspath,
        '-d', legacyDir, ...files], { encoding: 'utf8' });
      assert.strictEqual(result.status, 0, result.stderr);
    };
    compileLegacy(legacyCore, legacyCaller);
    const legacyRun = spawnSync('java', ['-cp', legacyClasspath, 'LegacyCaller'], { encoding: 'utf8' });
    assert.strictEqual(legacyRun.status, 0, legacyRun.stderr || legacyRun.stdout);
    compileLegacy(sources[0]);
    await msleep(500);
  });

  it('OpenAPI product versions should resolve versions from filtered resources', async function () {
    const outputDir = path.join(__dirname, 'output/openapi-existing-pom');
    if (fs.existsSync(outputDir)) {
      fs.rmdirSync(outputDir, { recursive: true });
    }
    const pkgDir = path.join(__dirname, 'fixtures/openapi');
    const mainFilePath = path.join(pkgDir, 'main.dara');
    const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'Darafile'), 'utf8'));
    const options = {
      pkgDir,
      ...pkg,
      java: {
        ...pkg.java,
        packageInfo: { ...pkg.java.packageInfo, version: '9.9.9' }
      },
      releases: { java: 'com.aliyun:example:1.2.3' }
    };
    const clientPath = 'src/main/java/com/aliyun/test/Client.java';
    const generated = generate(mainFilePath, outputDir, clientPath, options);
    await msleep(500);
    assert.ok(generated.includes('"productVersion", __getProductVersion()'));
    assert.ok(fs.readFileSync(path.join(outputDir, 'pom.xml'), 'utf8').includes('<version>9.9.9</version>'));

    const pomPath = path.join(outputDir, 'pom.xml');
    fs.writeFileSync(pomPath, fs.readFileSync(pomPath, 'utf8').replace('<version>9.9.9</version>', '<version>8.8.8</version>'));
    const regenerated = generate(mainFilePath, outputDir, clientPath, options);
    await msleep(500);
    assert.ok(regenerated.includes('"productVersion", __getProductVersion()'));
    assert.ok(!regenerated.includes('"productVersion", "1.2.3"'));

    fs.writeFileSync(pomPath, fs.readFileSync(pomPath, 'utf8')
      .replace('<version>8.8.8</version>', '<version>${revision}</version>')
      .replace('</project>', '<properties><revision>9.9.9</revision></properties></project>'));
    const expressionVersion = generate(mainFilePath, outputDir, clientPath, options);
    await msleep(500);
    assert.ok(expressionVersion.includes('__getProductVersion()'));
    assert.ok(expressionVersion.includes('sdk-ua/Client.properties'));
    assert.ok(!expressionVersion.includes('help:evaluate'));
  });

  it('OpenAPI product versions should defer parent and release versions to Maven', async function () {
    const pkgDir = path.join(__dirname, 'fixtures/openapi');
    const mainFilePath = path.join(pkgDir, 'main.dara');
    const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'Darafile'), 'utf8'));
    const cases = [
      ['2.3.4', '"productVersion", __getProductVersion()'],
      ['1.0.0 || 2.0.0', '"productVersion", __getProductVersion()'],
      ['', '"productVersion", __getProductVersion()'],
    ];
    cases.forEach(([version, expected], index) => {
      const outputDir = path.join(__dirname, `output/openapi-release-${index}`);
      if (fs.existsSync(outputDir)) {
        fs.rmdirSync(outputDir, { recursive: true });
      }
      const options = {
        pkgDir,
        ...pkg,
        java: {
          ...pkg.java,
          packageInfo: { ...pkg.java.packageInfo, version }
        },
        releases: { java: 'com.aliyun:example:7.7.7' }
      };
      const generated = generate(mainFilePath, outputDir,
        'src/main/java/com/aliyun/test/Client.java', options);
      assert.ok(generated.includes(expected), version);
    });

    const parentDir = path.join(__dirname, 'output/openapi-parent-pom');
    if (fs.existsSync(parentDir)) {
      fs.rmdirSync(parentDir, { recursive: true });
    }
    fs.mkdirSync(parentDir, { recursive: true });
    fs.writeFileSync(path.join(parentDir, 'pom.xml'), '<project><modelVersion>4.0.0</modelVersion>' +
      '<parent><groupId>com.aliyun</groupId><artifactId>example-parent</artifactId><version>6.7.8</version></parent>' +
      '<groupId>com.aliyun</groupId><artifactId>example</artifactId><dependencies><dependency><groupId>com.aliyun</groupId>' +
      '<artifactId>tea-openapi</artifactId><version>0.3.22</version></dependency></dependencies></project>');
    const parentVersion = generate(mainFilePath, parentDir,
      'src/main/java/com/aliyun/test/Client.java', { pkgDir, ...pkg });
    assert.ok(parentVersion.includes('__getProductVersion()'));
    assert.ok(!parentVersion.includes('"productVersion", "6.7.8"'));

    const invalidDir = path.join(__dirname, 'output/openapi-invalid-pom');
    if (fs.existsSync(invalidDir)) {
      fs.rmdirSync(invalidDir, { recursive: true });
    }
    fs.mkdirSync(invalidDir, { recursive: true });
    fs.writeFileSync(path.join(invalidDir, 'pom.xml'), '<project>');
    const invalid = new Generator({ outputDir: invalidDir, package: 'com.aliyun.test', java: {} });
    invalid.imports = {};
    await assert.rejects(invalid.visitPom());
    assert.strictEqual(invalid.productVersion, undefined);
  });

  it('OpenAPI metadata should handle empty and no-super constructors conservatively', function () {
    const generator = new Generator({
      outputDir: path.join(__dirname, 'output/openapi-empty-init'),
      package: 'com.aliyun.test',
      java: {}
    });
    generator.comments = new Map();
    generator.isOpenApiProduct = true;
    generator.eachInit({
      annotation: null,
      tokenRange: [0, 0],
      params: { type: 'params', params: [] },
      initBody: {
        type: 'stmts',
        stmts: [{ type: 'super', args: [], tokenRange: [0, 0] }],
        tokenRange: [0, 0]
      }
    }, 0);
    assert.ok(generator.output.includes('super();'));
    assert.ok(generator.output.includes('"productVersion", __getProductVersion()'));
    assert.ok(generator.output.includes('"endpointSource", "u"'));

    generator.eachInit({
      annotation: null,
      tokenRange: [0, 0],
      params: { type: 'params', params: [] }
    }, 0);
    assert.ok(generator.output.includes('__uaMetadata.put("endpointSource", "l");'));
  });

  it('non-OpenAPI subclasses should not emit product metadata', function () {
    const pkgDir = path.join(__dirname, 'fixtures/extend');
    const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'Darafile'), 'utf8'));
    const generated = generate(path.join(pkgDir, 'main.dara'), path.join(__dirname, 'output/extend-no-metadata'),
      'src/main/java/com/aliyun/test/Client.java', { pkgDir, ...pkg });
    assert.ok(!generated.includes('productVersion'));
    assert.ok(!generated.includes('endpointSource'));
  });

  it('pom should ok', async function () {
    const outputDir = path.join(__dirname, 'output/pom');
    if (fs.existsSync(outputDir)) {
      fs.rmdirSync(outputDir, { recursive: true });
    }
    const mainFilePath = path.join(__dirname, 'fixtures/pom/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/pom/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    // 由于pom文件的生成是异步的，所以没有使用其他测试用例check逻辑，通过sleep时间进行验证
    const generator = new Generator({
      outputDir,
      baseClient: 'com.aliyun.test.BaseClient',
      package: 'com.aliyun.test',
      java: {},
      pkgDir: path.join(__dirname, 'fixtures/pom'),
      ...pkg
    });
    const dsl = fs.readFileSync(mainFilePath, 'utf8');
    const ast = DSL.parse(dsl, mainFilePath);
    generator.visit(ast);
    const clientPath = path.join(outputDir, 'pom.xml');
    const expected = fs.readFileSync(path.join(__dirname, 'fixtures/pom/pom.xml'), 'utf8');
    await msleep(500);
    assert.deepStrictEqual(fs.readFileSync(clientPath, 'utf8'), expected);
  });

  it('iterator should ok', function () {
    const outputDir = path.join(__dirname, 'output/iterator');
    const mainFilePath = path.join(__dirname, 'fixtures/iterator/main.dara');
    const pkgContent = fs.readFileSync(path.join(__dirname, 'fixtures/iterator/Darafile'), 'utf8');
    const pkg = JSON.parse(pkgContent);
    check(mainFilePath, outputDir, path.join(__dirname, 'fixtures/iterator/Client.java'), 'src/main/java/com/aliyun/test/Client.java', {
      pkgDir: path.join(__dirname, 'fixtures/iterator'),
      ...pkg
    });
  });
});