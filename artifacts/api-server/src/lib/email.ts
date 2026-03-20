type QuestionnaireEmailInput = {
  creatorName?: string | null;
  recipientName: string;
  recipientEmail: string;
  questionnaireUrl: string;
};

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required to send emails`);
  }
  return value;
}

export async function sendQuestionnaireEmail({
  creatorName,
  recipientName,
  recipientEmail,
  questionnaireUrl,
}: QuestionnaireEmailInput): Promise<void> {
  const host = getRequiredEnv("SMTP_HOST");
  const port = Number(process.env["SMTP_PORT"] || "587");
  const user = getRequiredEnv("SMTP_USER");
  const pass = getRequiredEnv("SMTP_PASS");
  const from = getRequiredEnv("EMAIL_FROM");

  const { default: nodemailer } = await import("nodemailer");

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  const subject = `${creatorName?.trim() || "Someone"} wants to learn your gift preferences`;
  const intro = creatorName?.trim()
    ? `${creatorName.trim()} is planning something thoughtful for you.`
    : "Someone is planning something thoughtful for you.";

  await transporter.sendMail({
    from,
    to: recipientEmail,
    subject,
    text: `${intro}

Hi ${recipientName},

Please answer a short gift questionnaire here:
${questionnaireUrl}

It only takes a minute and will help make the gift feel more personal.
`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
        <p>${intro}</p>
        <p>Hi ${recipientName},</p>
        <p>Please answer a short gift questionnaire here:</p>
        <p><a href="${questionnaireUrl}">${questionnaireUrl}</a></p>
        <p>It only takes a minute and will help make the gift feel more personal.</p>
      </div>
    `,
  });
}
