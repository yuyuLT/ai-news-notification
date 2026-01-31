import { Stack, StackProps, Duration } from "aws-cdk-lib";
import { Construct } from "constructs";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as events from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";

export class AiNewsNotificationStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // Lambda（メール送信）
    const digestFn = new NodejsFunction(this, "DigestFunction", {
      runtime: lambda.Runtime.NODEJS_20_X,
      architecture: lambda.Architecture.ARM_64,
      entry: "lambda/digest.ts",
      handler: "handler",
      memorySize: 128,
      timeout: Duration.seconds(10),
      environment: {
        SES_FROM: process.env.SES_FROM || "", // デプロイ時に設定
        SES_TO: process.env.SES_TO || "", // デプロイ時に設定
      },
    });

    // SES 送信権限を付与
    digestFn.addToRolePolicy(
      new PolicyStatement({
        actions: ["ses:SendEmail", "ses:SendRawEmail"],
        resources: ["*"],
      })
    );

    // 毎日07:00 JST（=22:00 UTC）に実行する EventBridge ルール
    new events.Rule(this, "DailyDigestRule", {
      schedule: events.Schedule.cron({ minute: "0", hour: "22" }), // 22:00 UTC
      targets: [new targets.LambdaFunction(digestFn)],
    });
  }
}
