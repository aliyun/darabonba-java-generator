"""Check the local Maven test classpath and the packaged SDK without regenerating."""
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

here = Path(__file__).resolve().parent
env = dict(os.environ, NO_PROXY="127.0.0.1,localhost", no_proxy="127.0.0.1,localhost")


def run(*args, cwd=None):
    subprocess.run(list(map(str, args)), cwd=cwd, env=env, check=True)


def check(version, artifact):
    env["ECS_EXPECTED_PV"] = version
    classpath = os.pathsep.join([str(probe), str(artifact), env["ECS_CLASSPATH"]])
    run("node", here / "header.js", *sys.argv[1:], "java", "-cp", classpath, "EcsProbe")


with tempfile.TemporaryDirectory() as folder:
    product = Path(folder) / "product"
    shutil.copytree(here.parent / "output/pop-ecs", product, ignore=shutil.ignore_patterns("target"))
    classes = product / "target/classes"
    probe = product / "target/test-classes"
    pom = product / "pom.xml"
    original = pom.read_text()
    metadata = Path("com/aliyun/ecs20140526/sdk-ua/Client.properties")
    raw = (product / "src/main/resources" / metadata).read_text()
    # Maven must not filter the product's unrelated resources.
    control = product / "src/main/resources/control.properties"
    control.parent.mkdir(parents=True, exist_ok=True)
    control.write_text(raw)
    for version in ("8.11.7", "8.12.0-SNAPSHOT"):
        pom.write_text(original.replace("<version>8.11.7</version>", "<version>" + version + "</version>", 1))
        run("mvn", "-B", "test", cwd=product)
        assert not (classes / "META-INF/maven/com.aliyun/ecs20140526/pom.properties").exists()
        assert (classes / metadata).read_text().strip() == "sdk.project.version=" + version
        assert (classes / "control.properties").read_text() == raw
        probe.mkdir(parents=True, exist_ok=True)
        run("javac", "-encoding", "UTF-8", "-d", probe, "-cp",
            str(classes) + os.pathsep + env["ECS_CLASSPATH"], here / "EcsProbe.java")
        check(version, classes)

    run("mvn", "-B", "package", cwd=product)
    jar = product / "target/ecs20140526-8.12.0-SNAPSHOT.jar"
    with zipfile.ZipFile(jar) as archive:
        assert archive.read(metadata.as_posix()) == (classes / metadata).read_bytes()
    check("8.12.0-SNAPSHOT", jar)

    other = classes / "com/aliyun/other/sdk-ua/Client.properties"
    other.parent.mkdir(parents=True)
    other.write_text("sdk.project.version=9.9.9\n")
    (classes / metadata).unlink()
    check("u", classes)
    (classes / metadata).write_text(raw)
    check("u", classes)
