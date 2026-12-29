# ECS DescribeRegions User-Agent regression

Run `npm test` to generate the ECS fixture. The generator tests use a JDK and cover
the generated client, its properties template, and new and existing Maven resource
configurations. They also exercise a previously compiled client against a Core
without `_attributeMap`.

## Local Maven build and request headers

Maven filters only the generated SDK version template under `src/main/resources`.
Other resources keep their existing filtering rules. Run `mvn test` in
`test/output/pop-ecs` to see the resolved `sdk.project.version` in
`target/classes/com/aliyun/ecs20140526/sdk-ua/Client.properties`. Change the
project version in `pom.xml` and rerun `mvn test`. No product installation is needed.

Set `ECS_CLASSPATH` to an absolute classpath with the Core under test and its
runtime dependencies, excluding the product SDK. Run these commands at the
generator repository root with a JDK, Maven and Python 3.

```sh
python3 test/pop-ecs/release.py
# Change ECS_CLASSPATH to the older Core and its dependencies before repeating.
python3 test/pop-ecs/release.py --legacy
```

The probe changes the Maven project version in a temporary copy, checks the
local test classpath before packaging, and then checks the JAR. It also covers
missing and unfiltered metadata and isolation from another product. Each call
sends one signed request with dummy credentials to a loopback server and verifies
the decoded request ID. The older Core must not send a product version.
