import { BadRequestException, Injectable } from '@nestjs/common';
import { EmailSubjectEnum } from '../enum/email.enum.js';
import nodemailer, {
  Mail,
  SMTPSentMessageInfo,
  SMTPTransportOptions,
} from 'nodemailer';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class EmailService {
  private readonly APPLICATION_NAME;
  private readonly APP_EMAIL;
  private readonly APP_PASSWORD;
  private readonly ABSTRACT_API_KEY;
  private readonly transporter!: Mail<
    SMTPSentMessageInfo,
    SMTPTransportOptions
  >;
  constructor(private readonly configService: ConfigService) {
    this.APPLICATION_NAME = configService.get<string>(
      'APPLICATION_NAME',
    ) as string;
    this.ABSTRACT_API_KEY = configService.get<string>(
      'ABSTRACT_API_KEY',
    ) as string;
    this.APP_EMAIL = configService.get<string>(
      'ADMIN_EMAIL_SENDING_OTP',
    ) as string;
    this.APP_PASSWORD = configService.get<string>(
      'ADMIN_PASSWORD_EMAIL_SENDING_OTP',
    ) as string;

    // Create a transporter using SMTP
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: this.APP_EMAIL,
        pass: this.APP_PASSWORD,
      },
    });
  }

  private readonly templates = {
    [EmailSubjectEnum.CONFIRM_EMAIL]: (data: any) => {
      return `<!DOCTYPE html>
        <html lang="en">
            <head>
                <meta charset="UTF-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>Your ${this.APPLICATION_NAME} verification code</title>
            </head>
            <body style="margin:0; padding:0; background-color:#eef0fb;">
                <!-- Preheader: the preview text shown in the inbox list -->
                <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:#eef0fb;">
                    Your verification code is ${data.code}. It expires in 5 minutes.
                </div>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef0fb;">
                    <tr>
                        <td align="center" style="padding:32px 16px;">

                            <!-- Card -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                                style="max-width:560px; background-color:#ffffff; border-radius:12px;">

                                <!-- Colored header -->
                                <tr>
                                    <td align="center" bgcolor="#3730a3"
                                        style="padding:32px 32px; border-radius:12px 12px 0 0; font-family:Arial, Helvetica, sans-serif; font-size:24px; font-weight:bold; color:#ffffff;">
                                        ${this.APPLICATION_NAME}
                                    </td>
                                </tr>

                                <!-- Accent stripe -->
                                <tr>
                                    <td height="4" bgcolor="#f59e0b" style="font-size:0; line-height:0;">&nbsp;</td>
                                </tr>

                                <!-- Body -->
                                <tr>
                                    <td style="padding:32px 32px 8px 32px; font-family:Arial, Helvetica, sans-serif; font-size:16px; line-height:24px; color:#374151;">
                                        <h1 style="margin:0 0 16px 0; font-size:24px; line-height:32px; color:#312e81;">
                                            Welcome, ${data.username}
                                        </h1>
                                        <p style="margin:0 0 8px 0;">
                                            Your account has been created. Enter this code to verify your email address:
                                        </p>
                                    </td>
                                </tr>

                                <!-- Verification code -->
                                <tr>
                                    <td align="center" style="padding:16px 32px;">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                                            <tr>
                                                <td align="center" bgcolor="#eef0fb"
                                                    style="padding:20px 16px; border:2px dashed #6366f1; border-radius:10px; font-family:'Courier New', Courier, monospace; font-size:36px; font-weight:bold; letter-spacing:10px; color:#3730a3;">
                                                    ${data.code}
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="padding:8px 32px 24px 32px; font-family:Arial, Helvetica, sans-serif; font-size:14px; line-height:22px; color:#6b7280;">
                                        This code expires in 5 minutes. Never share it with anyone.
                                    </td>
                                </tr>


                                <!-- Footer -->
                                <tr>
                                    <td bgcolor="#f9fafb" style="padding:20px 32px 28px 32px; border-radius:0 0 12px 12px; font-family:Arial, Helvetica, sans-serif; font-size:13px; line-height:20px; color:#9ca3af;">
                                        You received this email because someone signed up for ASKfm with this address.
                                        If that wasn't you, you can ignore this message.
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
        </html>`;
    },
    [EmailSubjectEnum.FORGOT_PASSWORD]: (data: any) => {
      return `< !DOCTYPE html >
        <html lang="en">
            <head>
                <meta charset="UTF-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>Your ${this.APPLICATION_NAME} verification code</title>
            </head>
            <body style="margin:0; padding:0; background-color:#eef0fb;">
                <!-- Preheader: the preview text shown in the inbox list -->
                <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:#eef0fb;">
                    Your verification code is ${data.code}. It expires in {{ expiresIn }} minutes.
                </div>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef0fb;">
                    <tr>
                        <td align="center" style="padding:32px 16px;">

                            <!-- Card -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                                style="max-width:560px; background-color:#ffffff; border-radius:12px;">

                                <!-- Colored header -->
                                <tr>
                                    <td align="center" bgcolor="#3730a3"
                                        style="padding:32px 32px; border-radius:12px 12px 0 0; font-family:Arial, Helvetica, sans-serif; font-size:24px; font-weight:bold; color:#ffffff;">
                                              ${this.APPLICATION_NAME}
                                    </td>
                                </tr>

                                <!-- Accent stripe -->
                                <tr>
                                    <td height="4" bgcolor="#f59e0b" style="font-size:0; line-height:0;">&nbsp;</td>
                                </tr>

                                <!-- Body -->
                                <tr>
                                    <td style="padding:32px 32px 8px 32px; font-family:Arial, Helvetica, sans-serif; font-size:16px; line-height:24px; color:#374151;">
                                        <h1 style="margin:0 0 16px 0; font-size:24px; line-height:32px; color:#312e81;">
                                            Welcome, ${data.username}
                                        </h1>
                                        <p style="margin:0 0 8px 0;">
                                            Your account has been created. Enter this code to verify your email address:
                                        </p>
                                    </td>
                                </tr>

                                <!-- Verification code -->
                                <tr>
                                    <td align="center" style="padding:16px 32px;">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                                            <tr>
                                                <td align="center" bgcolor="#eef0fb"
                                                    style="padding:20px 16px; border:2px dashed #6366f1; border-radius:10px; font-family:'Courier New', Courier, monospace; font-size:36px; font-weight:bold; letter-spacing:10px; color:#3730a3;">
                                                    ${data.code}
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="padding:8px 32px 24px 32px; font-family:Arial, Helvetica, sans-serif; font-size:14px; line-height:22px; color:#6b7280;">
                                        This code expires in 5 minutes. Never share it with anyone.
                                    </td>
                                </tr>
                                <!-- Footer -->
                                <tr>
                                    <td bgcolor="#f9fafb" style="padding:20px 32px 28px 32px; border-radius:0 0 12px 12px; font-family:Arial, Helvetica, sans-serif; font-size:13px; line-height:20px; color:#9ca3af;">
                                        You received this email because someone signed up for ASKfm with this address.
                                        If that wasn't you, you can ignore this message.
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
        </html>`;
    },
  };

  verifyEmailTemplate = <T = any>(data: T & { subject: EmailSubjectEnum }) => {
    return this.templates[data.subject](data);
  };

  UserEmailKey = ({
    email,
    subject,
  }: {
    email: string;
    subject: EmailSubjectEnum;
  }): string => {
    return `User::${email}::${subject}::OTP`;
  };

  UserEmailTrialsKey = ({
    email,
    subject,
  }: {
    email: string;
    subject: EmailSubjectEnum;
  }): string => {
    return `${this.UserEmailKey({ email, subject })}::TRIALS`;
  };

  sendEmail = async ({
    to, // list of recipients
    cc,
    bcc,
    subject, // subject line
    text, // plain text body
    html, // HTML body
    attachments = [],
  }: {
    to?: string[]; // list of recipients
    cc?: string[];
    bcc?: string[];
    subject: string; // subject line
    text?: string; // plain text body
    html?: string; // HTML body
    attachments?: any[];
  }) => {
    try {
      if (!to?.length && !cc?.length && !bcc?.length) {
        throw new BadRequestException('Invalid Recipients!');
      }
      if (!html?.length && !text?.length && !attachments?.length) {
        throw new BadRequestException('Invalid Content!');
      }
      const info = await this.transporter.sendMail({
        from: `"${this.APPLICATION_NAME}" <${this.APP_EMAIL}>`, // sender address
        to, // list of recipients
        cc,
        bcc,
        subject, // subject line
        text, // plain text body
        html, // HTML body
        attachments,
      });
    } catch (err) {
      console.error('Error while sending mail:', err);
    }
  };

  validateEmail = async (email: string) => {
    const { data } = await axios.get(
      'https://emailreputation.abstractapi.com/v1',
      {
        params: {
          api_key: this.ABSTRACT_API_KEY,
          email,
        },
      },
    );

    return data;
  };
}
