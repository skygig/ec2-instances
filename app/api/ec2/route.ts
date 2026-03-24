import { EC2Client, DescribeInstancesCommand } from "@aws-sdk/client-ec2";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { accessKeyId, secretAccessKey, region } = await request.json();

    if (!accessKeyId || !secretAccessKey || !region) {
      return NextResponse.json(
        { error: "Missing required credentials or region" },
        { status: 400 }
      );
    }

    const client = new EC2Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      maxAttempts: 2, // Fail fast if credentials are wrong
    });

    const command = new DescribeInstancesCommand({});
    const response = await client.send(command);

    const instances = response.Reservations?.flatMap(
      (reservation) => reservation.Instances || []
    ) || [];

    const mappedInstances = instances.map((instance) => {
      const nameTag = instance.Tags?.find((tag) => tag.Key === "Name");
      return {
        id: instance.InstanceId,
        name: nameTag?.Value || instance.InstanceId || "Unnamed Instance",
        state: instance.State?.Name, // e.g., 'running', 'stopped'
        ipAddress: instance.PublicIpAddress || instance.PrivateIpAddress || "-",
        type: instance.InstanceType,
        launchTime: instance.LaunchTime,
      };
    });

    // Sort so running comes first
    mappedInstances.sort((a, b) => {
      if (a.state === 'running' && b.state !== 'running') return -1;
      if (a.state !== 'running' && b.state === 'running') return 1;
      return 0;
    });

    return NextResponse.json({ instances: mappedInstances });
  } catch (error: unknown) {
    const err = error as Error;
    console.error("EC2 fetch error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch EC2 instances" },
      { status: 500 }
    );
  }
}
