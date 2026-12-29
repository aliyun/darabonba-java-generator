import com.aliyun.ecs20140526.Client;
import com.aliyun.ecs20140526.models.DescribeRegionsRequest;
import com.aliyun.teaopenapi.models.Config;

public final class EcsProbe {
    public static void main(String[] args) throws Exception {
        String endpoint = System.getenv("ECS_TEST_ENDPOINT");
        if (endpoint == null) throw new IllegalArgumentException("run with header.js");
        Config config = new Config().setRegionId("cn-hangzhou").setEndpoint(endpoint)
            .setProtocol("HTTP").setAccessKeyId("example").setAccessKeySecret("example-secret");
        Client client = new Client(config);
        if (!"local-ecs-test".equals(client.describeRegions(new DescribeRegionsRequest()).body.requestId)) {
            throw new AssertionError("unexpected response");
        }
    }
}
