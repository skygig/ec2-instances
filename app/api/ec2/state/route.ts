import { EC2Client, StartInstancesCommand, StopInstancesCommand } from "@aws-sdk/client-ec2";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { accessKeyId, secretAccessKey, region, instanceId, action } = await request.json();

    if (!accessKeyId || !secretAccessKey || !region || !instanceId || !action) {
      return NextResponse.json(
        { error: "Missing required parameters" },
        { status: 400 }
      );
    }

    const client = new EC2Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    if (action === "start") {
      const command = new StartInstancesCommand({ InstanceIds: [instanceId] });
      await client.send(command);
    } else if (action === "stop") {
      const command = new StopInstancesCommand({ InstanceIds: [instanceId] });
      await client.send(command);
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    return NextResponse.json({ success: true, instanceId, action });
  } catch (error: unknown) {
    const err = error as Error;
    console.error("EC2 state change error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to change instance state" },
      { status: 500 }
    );
  }
}
