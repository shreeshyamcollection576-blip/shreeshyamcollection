import { env } from "../config/env.js";

export interface SmsSendResult {
  delivered: boolean;
  provider: string;
  devOtpPreview?: string;
}

export async function sendOtpSms(
  phone: string,
  code: string
): Promise<SmsSendResult> {
  const provider = env.smsProvider;

  if (provider === "blacksms") {
    const apiKey = env.blacksmsApiKey;
    const senderId = env.blacksmsSenderId || "978";
    const route = env.blacksmsRoute || "1";
    if (!apiKey) {
      throw new Error("BLACKSMS_API_KEY is required.");
    }

    const tenDigit = phone.replace(/^\+91/, "");
    const response = await fetch("https://blacksms.in/sms", {
      method: "POST",
      headers: {
        Authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender_id: senderId,
        route,
        variables_values: code,
        numbers: tenDigit,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      return?: boolean;
      status?: number;
      message?: string[] | string;
    };

    if (!response.ok || data.return === false || data.status === 0) {
      const detail = Array.isArray(data.message)
        ? data.message.join(", ")
        : data.message;
      throw new Error(
        detail || `BlackSMS OTP send failed with status ${response.status}`
      );
    }

    return { delivered: true, provider: "blacksms" };
  }

  if (provider === "msg91") {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_TEMPLATE_ID;
    if (!authKey || !templateId) {
      throw new Error("MSG91_AUTH_KEY and MSG91_TEMPLATE_ID are required.");
    }

    const mobile = phone.replace("+", "");
    const response = await fetch("https://control.msg91.com/api/v5/otp", {
      method: "POST",
      headers: {
        authkey: authKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template_id: templateId,
        mobile,
        otp: code,
      }),
    });

    if (!response.ok) {
      throw new Error(`MSG91 OTP send failed with status ${response.status}`);
    }

    return { delivered: true, provider: "msg91" };
  }

  if (provider === "fast2sms") {
    const apiKey = process.env.FAST2SMS_API_KEY;
    if (!apiKey) {
      throw new Error("FAST2SMS_API_KEY is required.");
    }

    const tenDigit = phone.replace(/^\+91/, "");
    const response = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        route: "otp",
        variables_values: code,
        numbers: tenDigit,
      }),
    });

    if (!response.ok) {
      throw new Error(`Fast2SMS OTP send failed with status ${response.status}`);
    }

    return { delivered: true, provider: "fast2sms" };
  }

  if (env.isProduction) {
    throw new Error(
      'SMS_PROVIDER="console" is not permitted in production. Configure blacksms, msg91, or fast2sms.'
    );
  }

  console.info(
    `[Shree Shyam Server][DEV OTP] Phone: ${phone} | Code: ${code} (valid 5 min)`
  );

  return {
    delivered: true,
    provider: "console",
    devOtpPreview: code,
  };
}
