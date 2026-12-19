import { Resend } from "resend";

type InquiryNotification = {
  type: string;
  name: string;
  company?: string | null;
  email: string;
  phone?: string | null;
  product?: string | null;
  estimatedQuantity?: string | null;
  message: string;
};

export async function notifyAdministratorOfInquiry(inquiry: InquiryNotification): Promise<void> {
  if (process.env.EMAIL_PROVIDER !== "resend" || !process.env.EMAIL_API_KEY || !process.env.EMAIL_FROM) return;
  const resend = new Resend(process.env.EMAIL_API_KEY);
  const recipient = process.env.ADMIN_NOTIFICATION_EMAIL || "sales@crimsontrade.com";
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM,
    to: recipient,
    subject: `Wholesale inquiry from ${inquiry.name}`,
    text: [
      `Type: ${inquiry.type}`,
      `Name: ${inquiry.name}`,
      `Company: ${inquiry.company || "Not provided"}`,
      `Email: ${inquiry.email}`,
      `Phone: ${inquiry.phone || "Not provided"}`,
      `Product: ${inquiry.product || "Not specified"}`,
      `Quantity: ${inquiry.estimatedQuantity || "Not specified"}`,
      "",
      inquiry.message,
    ].join("\n"),
  });
  if (error) throw new Error(error.message);
}
