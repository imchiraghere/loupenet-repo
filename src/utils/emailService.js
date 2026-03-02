import nodemailer from "nodemailer";
import config from "../config/config.js";
import logger from "./logger.js";

const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.port === 465,
  auth: {
    user: config.email.user,
    pass: config.email.pass,
  },
});

export const sendEmail = async ({ to, subject, html }) => {
  try {
    const mailOptions = {
      from: `${config.email.fromName} <${config.email.fromEmail}>`,
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent to ${to}: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error("Email sending error:", error);
    throw error;
  }
};

export const sendVerificationEmail = async (email, token) => {
  const verificationLink = `${process.env.FRONTEND_URL || "http://localhost:3000"}/verify-email?token=${token}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Email Verification</h2>
      <p>Welcome to CircoLink!</p>
      <p>Please verify your email address by clicking the link below:</p>
      <a href="${verificationLink}" style="background-color: #ff6b6b; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
        Verify Email
      </a>
      <p style="color: #666; margin-top: 20px;">This link expires in 24 hours.</p>
      <p style="color: #999; font-size: 12px;">If you didn't request this, please ignore this email.</p>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: "Verify your CircoLink Email",
    html,
  });
};

export const sendPasswordResetEmail = async (email, token) => {
  const resetLink = `${process.env.FRONTEND_URL || "http://localhost:3000"}/reset-password?token=${token}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Password Reset Request</h2>
      <p>We received a request to reset your password.</p>
      <p>Click the link below to reset your password:</p>
      <a href="${resetLink}" style="background-color: #ff6b6b; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
        Reset Password
      </a>
      <p style="color: #666; margin-top: 20px;">This link expires in 1 hour.</p>
      <p style="color: #999; font-size: 12px;">If you didn't request this, please ignore this email and your password will remain unchanged.</p>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: "CircoLink Password Reset Request",
    html,
  });
};

export const sendWelcomeEmail = async (email, name) => {
  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Welcome to CircoLink</title>
  </head>

  <body style="margin:0; padding:0; background:#0F0F17; font-family:Arial, sans-serif;">
    <table width="100%" border="0" cellspacing="0" cellpadding="0"
      style="background: linear-gradient(180deg, #0F0F17 0%, #D12D20 100%); padding:40px 0;">

      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0"
            style="background:rgba(255,255,255,0.06); border-radius:20px; padding:40px; backdrop-filter:blur(18px);">

            <!-- LOGO -->
            <tr>
              <td align="center" style="padding-bottom:30px;">
                <!-- Inline SVG Logo -->
                <img src="cid:circolinklogo" alt="CircoLink" width="80"/>
              </td>
            </tr>

            <!-- HEADER TEXT -->
            <tr>
              <td align="center" style="color:#F5F7FA;">
                <h1 style="margin:0; font-size:28px; font-weight:700;">Welcome to CircoLink 🎪</h1>
                <p style="font-size:15px; margin-top:10px; color:#E6E8EE;">
                  A world where creativity finds its circle.
                </p>
              </td>
            </tr>

            <!-- CONTENT BOX -->
            <tr>
              <td style="padding:40px 20px; color:#F5F7FA;">

                  <p style="font-size:16px; line-height:26px;">
                    Hi <strong>${name}</strong>,
                  </p>

                  <p style="font-size:16px; line-height:26px;">
                    Your CircoLink account has been successfully created — welcome to the world where artistry meets opportunity.
                  </p>

                  <p style="font-size:16px; line-height:26px;">
                    Whether you're a performer, creator, artist, or storyteller, CircoLink is built to help you shine.  
                    Discover a platform designed for creative expression, authentic connections, and meaningful collaborations.
                  </p>

                  <p style="font-size:16px; line-height:26px;">
                    Here's what you can do starting today:
                  </p>

                  <ul style="font-size:16px; line-height:26px; color:#F5F7FA; padding-left:20px; margin-top:5px;">
                    <li>✨ Showcase your talents with stunning posts</li>
                    <li>🎭 Connect with artists from around the world</li>
                    <li>🎪 Join a creative circle that inspires and grows together</li>
                    <li>📣 Experience a stage designed just for creatives</li>
                  </ul>

                  <p style="font-size:16px; line-height:26px; margin-top:20px;">
                    Thank you for joining the CircoLink community — your journey as an artist just got a new stage.
                  </p>

                  <p style="font-size:16px; margin-top:30px;">Let the magic begin! 🎩✨</p>

                  <p style="font-size:16px; margin-top:5px;">
                    — The CircoLink Team
                  </p>

              </td>
            </tr>

            <!-- FOOTER -->
            <tr>
              <td align="center" style="padding-top:40px; color:#F5F7FA; opacity:0.5; font-size:12px;">
                © CircoLink • All Rights Reserved
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return sendEmail({
    to: email,
    subject: "Welcome to CircoLink",
    html,
    attachments: [
      {
        filename: "logo.png",
        path: "./public/logo.png",
        cid: "circolinklogo",
      },
    ],
  });
};

export const sendOTPEmail = async (email, otp, name) => {
  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Password Reset OTP - CircoLink</title>
  </head>

  <body style="margin:0; padding:0; background:#0F0F17; font-family:Arial, sans-serif;">
    <table width="100%" border="0" cellspacing="0" cellpadding="0"
      style="background: linear-gradient(180deg, #0F0F17 0%, #D12D20 100%); padding:40px 0;">

      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0"
            style="background:rgba(255,255,255,0.06); border-radius:20px; padding:40px; backdrop-filter:blur(18px);">

            <!-- LOGO -->
            <tr>
              <td align="center" style="padding-bottom:30px;">
                <img src="https://circolink.com/logo.png" alt="CircoLink" width="80"/>
              </td>
            </tr>

            <!-- HEADER TEXT -->
            <tr>
              <td align="center" style="color:#F5F7FA;">
                <h1 style="margin:0; font-size:28px; font-weight:700;">Password Reset OTP</h1>
              </td>
            </tr>

            <!-- CONTENT -->
            <tr>
              <td style="padding:40px 20px; color:#F5F7FA;">
                <p style="font-size:16px; line-height:26px;">
                  Hi <strong>${name || "User"}</strong>,
                </p>

                <p style="font-size:16px; line-height:26px;">
                  We received a request to reset your CircoLink password. Use the OTP below to verify your identity:
                </p>

                <!-- OTP DISPLAY -->
                <div style="background:rgba(255,255,255,0.1); border-radius:10px; padding:30px; text-align:center; margin:30px 0;">
                  <p style="font-size:14px; color:#999; margin:0 0 15px 0;">Your One-Time Password</p>
                  <h2 style="font-size:48px; font-weight:700; letter-spacing:8px; color:#ff6b6b; margin:0; font-family:monospace;">
                    ${otp}
                  </h2>
                </div>

                <p style="font-size:14px; line-height:22px; color:#ff9999;">
                  ⏰ This OTP is valid for 10 minutes only.
                </p>

                <p style="font-size:16px; line-height:26px; margin-top:20px;">
                  Do not share this OTP with anyone. CircoLink support staff will never ask for your OTP.
                </p>

                <p style="font-size:16px; line-height:26px; margin-top:20px;">
                  If you didn't request a password reset, please ignore this email and your account will remain secure.
                </p>
              </td>
            </tr>

            <!-- FOOTER -->
            <tr>
              <td align="center" style="padding-top:40px; color:#F5F7FA; opacity:0.5; font-size:12px;">
                © CircoLink • All Rights Reserved
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return sendEmail({
    to: email,
    subject: "CircoLink Password Reset OTP",
    html,
  });
};

// export const sendWaitlistThankYouEmail = async (email, name) => {
//   const html = `<!DOCTYPE html>
// <html lang="en">
//   <head>
//     <meta charset="UTF-8" />
//     <title>You're on the CircoLink Waitlist</title>
//     <meta name="color-scheme" content="light">
//     <meta name="supported-color-schemes" content="light">
//   </head>

//   <body style="margin:0; padding:0; background:#0F0F17; font-family:Arial, sans-serif;">
//     <table width="100%" border="0" cellspacing="0" cellpadding="0"
//       style="background: linear-gradient(180deg, #0F0F17 0%, #D12D20 100%); padding:40px 0;">

//       <tr>
//         <td align="center">
//           <table width="600" cellpadding="0" cellspacing="0"
//             style="background:rgba(255,255,255,0.06); border-radius:20px; padding:40px; backdrop-filter:blur(18px);">

//             <!-- LOGO -->
//             <tr>
//               <td align="center" style="padding-bottom:30px;">
//                 <img src="https://circolink.com/logo.png" alt="CircoLink" width="80"/>
//               </td>
//             </tr>

//             <!-- HEADER TEXT -->
//             <tr>
//               <td align="center" style="color:#F5F7FA;">
//                 <h1 style="margin:0; font-size:28px; font-weight:700;">Thank You for Joining the Waitlist 🎪</h1>
//                 <p style="font-size:15px; margin-top:10px; color:#E6E8EE;">
//                   You're now officially part of something magical.
//                 </p>
//               </td>
//             </tr>

//             <!-- CONTENT BOX -->
//             <tr>
//               <td style="padding:40px 20px; color:#F5F7FA;">

//                 <p style="font-size:16px; line-height:26px;">
//                   Hi <strong>${name}</strong>,
//                 </p>

//                 <p style="font-size:16px; line-height:26px;">
//                   Thank you for joining the CircoLink waitlist!  
//                   We're thrilled to have you with us as we prepare to launch a platform built exclusively for creators, performers, and artistic storytellers like you.
//                 </p>

//                 <p style="font-size:16px; line-height:26px;">
//                   You're now on the priority list — which means you'll be among the first to experience CircoLink when we go live.
//                 </p>

//                 <p style="font-size:16px; line-height:26px;">
//                   While you wait, here's what you can look forward to:
//                 </p>

//                 <ul style="font-size:16px; line-height:26px; color:#F5F7FA; padding-left:20px; margin-top:5px;">
//                   <li>✨ A creative space made for artists</li>
//                   <li>🎭 A place to showcase your talent</li>
//                   <li>🎪 A global community of creators</li>
//                   <li>🌟 Exclusive early-access updates</li>
//                 </ul>

//                 <p style="font-size:16px; line-height:26px; margin-top:20px;">
//                   We're excited to reveal what we’ve been building — and we’re even more excited to have you with us.
//                 </p>

//                 <p style="font-size:16px; margin-top:30px;">Stay creative. Stay inspired. ✨</p>

//                 <p style="font-size:16px; margin-top:5px;">
//                   — The CircoLink Team
//                 </p>

//               </td>
//             </tr>

//             <!-- FOOTER -->
//             <tr>
//               <td align="center" style="padding-top:40px; color:#F5F7FA; opacity:0.5; font-size:12px;">
//                 © CircoLink • All Rights Reserved
//               </td>
//             </tr>

//           </table>
//         </td>
//       </tr>
//     </table>
//   </body>
// </html>`;

//   return sendEmail({
//     to: email,
//     subject: "You're on the CircoLink Waitlist!",
//     html,
//   });
// };

export const sendWaitlistThankYouEmail = async (email, name) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>You're on the CircoLink Waitlist</title>

  <!-- IMPORTANT: Disable iOS Dark Mode Color Inversion -->
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">

  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #0F0F17;
      font-family: Arial, sans-serif;
    }

    table {
      border-collapse: collapse;
    }

    p, h1, li, td {
      color: #F5F7FA !important;
    }

    @media (prefers-color-scheme: dark) {
      body {
        background-color: #0F0F17 !important;
      }
      .container {
        background-color: #1A1A24 !important;
      }
    }
  </style>
</head>

<body>
  <!-- OUTER WRAPPER -->
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0F0F17; padding:40px 0;">
    <tr>
      <td align="center">

        <!-- MAIN CONTAINER -->
        <table width="600" cellpadding="0" cellspacing="0"
          class="container"
          style="
            background:#1A1A24;
            border-radius:20px;
            padding:40px;
          ">

          <!-- LOGO -->
          <tr>
            <td align="center" style="padding-bottom:30px;">
              <img
                src="https://circolink.com/logo.png"
                alt="CircoLink"
                width="80"
                style="display:block;"
              />
            </td>
          </tr>

          <!-- HEADER -->
          <tr>
            <td align="center">
              <h1 style="margin:0; font-size:28px; font-weight:700;">
                Thank You for Joining the Waitlist 🎪
              </h1>
              <p style="font-size:15px; margin-top:10px;">
                You're now officially part of something magical.
              </p>
            </td>
          </tr>

          <!-- CONTENT -->
          <tr>
            <td style="padding:40px 10px;">

              <p style="font-size:16px; line-height:26px;">
                Hi <strong>${name}</strong>,
              </p>

              <p style="font-size:16px; line-height:26px;">
                Thank you for joining the CircoLink waitlist!
                We're thrilled to have you with us as we prepare to launch a platform built exclusively for creators, performers, and artistic storytellers like you.
              </p>

              <p style="font-size:16px; line-height:26px;">
                You're now on the priority list — which means you'll be among the first to experience CircoLink when we go live.
              </p>

              <p style="font-size:16px; line-height:26px;">
                While you wait, here's what you can look forward to:
              </p>

              <ul style="font-size:16px; line-height:26px; padding-left:20px;">
                <li>✨ A creative space made for artists</li>
                <li>🎭 A place to showcase your talent</li>
                <li>🎪 A global community of creators</li>
                <li>🌟 Exclusive early-access updates</li>
              </ul>

              <p style="font-size:16px; line-height:26px; margin-top:20px;">
                We're excited to reveal what we’ve been building — and we’re even more excited to have you with us.
              </p>

              <p style="font-size:16px; margin-top:30px;">
                Stay creative. Stay inspired. ✨
              </p>

              <p style="font-size:16px; margin-top:5px;">
                — The CircoLink Team
              </p>

            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td align="center" style="padding-top:30px; font-size:12px; opacity:0.6;">
              © CircoLink • All Rights Reserved
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendEmail({
    to: email,
    subject: "You're on the CircoLink Waitlist!",
    html,
  });
};


export default {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendOTPEmail,
  sendWelcomeEmail,
  sendWaitlistThankYouEmail,
};
