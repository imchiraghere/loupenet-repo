// routes/authGoogle.js
import express from "express";
import axios from "axios";
import querystring from "querystring";
// import { createSessionToken, setSessionCookie } from "../utils/session.js";
import crypto from "crypto";
import config from "../config/config.js";
import User from "../models/User.js";
import { OAuth2Client } from "google-auth-library";
import { generateAccessToken } from "../utils/tokenUtils.js";
import appleSignin from "apple-signin-auth";
import { platform } from "os";

// import {
//   APP_BASE_URL,
//   APPLE_AUTH_URL,
//   APPLE_CLIENT_ID,
//   APPLE_KEY_ID,
//   APPLE_PRIVATE_KEY_PATH,
//   APPLE_TEAM_ID,
//   APPLE_TOKEN_URL,
//   BACKEND_BASE_URL,
//   GOOGLE_AUTH_URL,
//   GOOGLE_CLIENT_ID,
//   GOOGLE_CLIENT_SECRET,
//   GOOGLE_TOKEN_URL,
//   GOOGLE_USERINFO_URL,
// } from "../services/constant.js";

const router = express.Router();

function genState() {
  return crypto.randomBytes(16).toString("hex");
}

// function createClientSecret() {
//   const now = Math.floor(Date.now() / 1000);
//   const payload = {
//     iss: APPLE_TEAM_ID,
//     iat: now,
//     exp: now + 15777000, // 6 months recommended max
//     aud: "https://appleid.apple.com",
//     sub: APPLE_CLIENT_ID,
//   };
//   const header = {
//     kid: APPLE_KEY_ID,
//     alg: "ES256",
//   };
//   return jwt.sign(payload, privateKey, { algorithm: "ES256", header });
// }

// Load private key content (p8)
// const privateKey = fs.readFileSync(APPLE_PRIVATE_KEY_PATH, "utf8");
// const privateKey = "";

// router.get("/google", (req, res) => {
//   const state = genState();
//   res.cookie("oauth_state", state, { httpOnly: true, maxAge: 5 * 60 * 1000 });
//   const params = {
//     client_id: config?.social?.google?.clientId,
//     redirect_uri: `${config?.app?.API_BASE_URL}/social-login/google/callback`,
//     response_type: "code",
//     scope: "openid email profile",
//     state,
//     prompt: "select_account",
//   };
//   // res.redirect(
//   //   `${config?.social?.google?.AUTH_URL}?${querystring.stringify(params)}`
//   // );

//   return res.redirect(`circolinkapp://auth/success`);
// });

// router.get("/google/callback", async (req, res) => {
//   console.log("REQQ QUERY :;", req?.query);
//   const { code, state } = req.query;
//   const savedState = req.cookies.oauth_state;
//   res.clearCookie("oauth_state");

//   if (!state || state !== savedState) {
//     return res.status(400).send("Invalid state");
//   }

//   try {
//     const tokenResp = await axios.post(
//       GOOGLE_TOKEN_URL,
//       querystring.stringify({
//         code,
//         client_id: config?.social?.google?.clientId,
//         client_secret: config?.social?.google?.clientSecret,
//         redirect_uri: `${config?.app?.API_BASE_URL}/social-login/google/callback`,
//         grant_type: "authorization_code",
//       }),
//       { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
//     );

//     const { id_token, access_token, refresh_token } = tokenResp.data;

//     const userInfoResp = await axios.get(config?.social?.google?.USERINFO_URL, {
//       headers: { Authorization: `Bearer ${access_token}` },
//     });

//     const userInfo = userInfoResp?.data;

//     let user = await User.findOne({
//       provider: "google",
//       providerId: userInfo.sub,
//     });

//     if (!user) {
//       user = await User.create({
//         provider: "google",
//         providerId: userInfo.sub,
//         email: userInfo?.email,
//         name: userInfo?.name,
//         picture: userInfo?.picture,
//         createdAt: new Date(),
//       });
//     } else {
//       user.lastLoginAt = new Date();
//       await user.save();
//     }

//     if (refresh_token) {
//       // encrypt and store
//       user.refreshTokenEncrypted = encrypt(refresh_token);
//       await user.save();
//     }

//     const sessionToken = generateAccessToken(user);
//     // setSessionCookie(res, sessionToken);

//     // Redirect to frontend app
//     // res.redirect(`${APP_BASE_URL}/auth/success`);
//     return res.redirect(`circolinkapp://auth/success?token=${sessionToken}`);
//   } catch (err) {
//     console.error(err.response?.data || err);
//     res.redirect(`${APP_BASE_URL}/auth/error`);
//   }
// });

// router.get("/apple", (req, res) => {
//   const state = genState();
//   res.cookie("oauth_state", state, { httpOnly: true, maxAge: 5 * 60 * 1000 });
//   const params = {
//     response_type: "code id_token",
//     response_mode: "form_post", // apple allows form_post or query
//     client_id: APPLE_CLIENT_ID,
//     redirect_uri: `${BACKEND_BASE_URL}/social-login/apple/callback`,
//     scope: "name email",
//     state,
//     nonce: crypto.randomBytes(16).toString("hex"),
//   };
//   res.redirect(`${APPLE_AUTH_URL}?${querystring.stringify(params)}`);
// });

// router.post(
//   "/apple/callback",
//   express.urlencoded({ extended: true }),
//   async (req, res) => {
//     const { code, state, id_token } = req.body; // Apple may provide id_token
//     const savedState = req.cookies.oauth_state;
//     res.clearCookie("oauth_state");

//     if (!state || state !== savedState) {
//       return res.status(400).send("Invalid state");
//     }

//     try {
//       // Exchange code for tokens
//       const clientSecret = createClientSecret();
//       const tokenResp = await axios.post(
//         APPLE_TOKEN_URL,
//         querystring.stringify({
//           client_id: APPLE_CLIENT_ID,
//           client_secret: clientSecret,
//           code,
//           grant_type: "authorization_code",
//           redirect_uri: `${BACKEND_BASE_URL}/social-login/apple/callback`,
//         }),
//         { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
//       );

//       const {
//         id_token: appleIdToken,
//         access_token,
//         refresh_token,
//       } = tokenResp.data;
//       // Verify appleIdToken (it's a JWT) - verify signature using Apple's publicly available keys (kid header)
//       // For brevity, you can verify with a library that handles JWKS; or decode id_token to get sub (apple user id) and email
//       const decoded = jwt.decode(appleIdToken);

//       // decoded.sub is unique Apple user id
//       let user = await User.findOne({
//         provider: "apple",
//         providerId: decoded.sub,
//       });
//       if (!user) {
//         // Apple returns name only during first sign-in via the initial POST; if not available, you may prompt user to complete profile
//         user = await User.create({
//           provider: "apple",
//           providerId: decoded.sub,
//           email: decoded.email || undefined,
//           name: decoded.name || undefined,
//           createdAt: new Date(),
//         });
//       } else {
//         user.lastLoginAt = new Date();
//         await user.save();
//       }

//       // Optionally store refresh_token
//       if (refresh_token) {
//         user.refreshTokenEncrypted = encrypt(refresh_token);
//         await user.save();
//       }

//       const sessionToken = createSessionToken(user);
//       setSessionCookie(res, sessionToken);
//       res.redirect(`${APP_BASE_URL}/auth/success`);
//     } catch (err) {
//       console.error(err.response?.data || err);
//       res.redirect(`${APP_BASE_URL}/auth/error`);
//     }
//   }
// );

// router.post("/auth/exchange", async (req, res) => {
//   console.log("REQQ BODYY :;", req?.body);

//   const {
//     provider,
//     code,
//     code_verifier,
//     redirect_uri,
//     idToken,
//     accessToken,
//     identityToken,
//     email,
//     fullName,
//     lastName,
//     appleUserId,
//     platform,
//   } = req.body;

//   try {
//     if (provider === "google") {
//       // Verify with google-auth-library

//       let client;
//       let ticket;

//       if (platform == "ios") {
//         client = new OAuth2Client(config?.social?.google?.GOOGLE_IOS_CLIENT_ID);
//         // console.log("GOOGLE CLIENT RESPOSE ::", client);
//         ticket = await client.verifyIdToken({
//           idToken,
//           audience: config?.social?.google?.GOOGLE_IOS_CLIENT_ID,
//         });
//       } else {
//         client = new OAuth2Client(
//           // config?.social?.google?.GOOGLE_IOS_CLIENT_ID
//           config?.social?.google?.clientId
//         );
//         // console.log("GOOGLE CLIENT RESPOSE ::", client);
//         ticket = await client.verifyIdToken({
//           idToken,
//           audience: config?.social?.google?.clientId,
//         });
//       }
//       // console.log("GOOGLE TICKETT RESPOSE ::", ticket);

//       const googleUser = ticket.getPayload();
//       console.log("GOOGLE TICKETT PAYLOADD RESPOSE ::", googleUser);

//       const providerId = googleUser.sub; // google user id
//       const email = googleUser.email;

//       let user = await User.findOne({
//         email,
//       });

//       if (!user) {
//         user = await User.create({
//           firstName: googleUser?.given_name || "",
//           lastName: googleUser?.family_name || "",
//           displayName: googleUser?.name || googleUser?.given_name,
//           username: googleUser?.email?.split("@")[0],
//           email: googleUser?.email,
//           avatar: {
//             url: googleUser?.picture,
//             public_id: null,
//             mediaType: "image", // required
//           },
//           googleId: googleUser?.id,
//           socialLogins: [
//             {
//               provider,
//               providerId: providerId,
//             },
//           ],
//           password: null,
//           isVerified: true,

//           createdAt: new Date(),
//           lastLogin: new Date(),
//         });
//       } else {
//         user.lastLogin = new Date();
//         await user.save();
//       }

//       // ...create/update user ...
//       // const tokens = { _id: "yourUserId" };

//       const accessToken = generateAccessToken(user._id);

//       return res.status(201).json({
//         success: true,
//         data: {
//           user: user.getPublicProfile(),
//         },
//         accessToken,
//       });
//     }

//     if (provider === "facebook") {
//       // // Exchange code for access token
//       // const tokenUrl = `https://graph.facebook.com/v14.0/oauth/access_token?client_id=${process.env.FB_APP_ID}&redirect_uri=${encodeURIComponent(redirect_uri)}&client_secret=${process.env.FB_APP_SECRET}&code=${code}`;
//       // const tokenResp = await axios.get(tokenUrl);
//       // const accessToken = tokenResp.data.access_token;
//       // // Verify / get user
//       // const userResp = await axios.get(
//       //   `https://graph.facebook.com/me?fields=id,name,email&access_token=${accessToken}`
//       // );
//       // const { id: providerId, email, name } = userResp.data;
//       // // ...create/update user ...
//       // const tokens = issueAppTokens({ _id: "yourUserId" });
//       // return res.json({ user: { email, name }, ...tokens });

//       // 1️⃣ Verify token + get user info
//       const fbResp = await axios.get(`https://graph.facebook.com/me`, {
//         params: {
//           fields: "id,name,email,picture.type(large)",
//           access_token: accessToken,
//         },
//       });

//       console.log("FB RESPOSNNE E::", fbResp.data);

//       const { id: providerId, email, name, picture } = fbResp.data;
//       console.log("FB RESPOSNNE E::", fbResp?.data?.picture);

//       const fullName = name || "Facebook User";
//       const [firstName, ...rest] = fullName?.split(" ");
//       const lastName = rest?.join(" ") || "";

//       // ✅ SAFE email
//       const safeEmail = email || `fb_${providerId}@facebook.local`;

//       const username =
//         safeEmail?.split("@")[0] || `fbuser_${providerId.slice(0, 6)}`;

//       let user = await User.findOne({
//         "socialLogins.providerId": providerId,
//         "socialLogins.provider": "facebook",
//       });

//       if (!user) {
//         user = await User.create({
//           firstName: firstName || "User",
//           lastName,
//           displayName: name || "Facebook User",
//           email: safeEmail,
//           username,
//           avatar: {
//             url: picture?.data?.url,
//             public_id: null,
//             mediaType: "image",
//           },
//           socialLogins: [
//             {
//               provider,
//               providerId: providerId,
//             },
//           ],
//           isVerified: true,
//           password: null,

//           createdAt: new Date(),
//           lastLogin: new Date(),
//         });
//       } else {
//         user.lastLogin = new Date();
//         await user.save();
//       }

//       const token = generateAccessToken(user?._id);

//       return res.json({
//         success: true,
//         data: { user: user.getPublicProfile() },
//         accessToken: token,
//       });
//     }

//     if (provider === "instagram") {
//       // Instagram via Facebook Login for Business
//       // Exchange authorization code for access token
//       const tokenUrl = `https://graph.facebook.com/v19.0/oauth/access_token`;

//       const tokenResp = await axios.get(tokenUrl, {
//         params: {
//           client_id: config?.social?.facebook?.appId,
//           client_secret: config?.social?.facebook?.appSecret,
//           code,
//           redirect_uri,
//         },
//       });

//       const igAccessToken = tokenResp.data.access_token;

//       // Get user info using the access token
//       const userResp = await axios.get(`https://graph.facebook.com/me`, {
//         params: {
//           fields: "id,name,email,picture.type(large)",
//           access_token: igAccessToken,
//         },
//       });

//       console.log("INSTAGRAM USER RESPONSE:", userResp.data);

//       const { id: providerId, email, name, picture } = userResp.data;

//       const fullName = name || "Instagram User";
//       const [firstName, ...rest] = fullName?.split(" ");
//       const lastName = rest?.join(" ") || "";

//       // Safe email fallback
//       const safeEmail = email || `ig_${providerId}@instagram.local`;
//       const username =
//         safeEmail?.split("@")[0] || `iguser_${providerId.slice(0, 6)}`;

//       let user = await User.findOne({
//         "socialLogins.providerId": providerId,
//         "socialLogins.provider": "instagram",
//       });

//       if (!user) {
//         user = await User.create({
//           firstName: firstName || "User",
//           lastName,
//           displayName: name || "Instagram User",
//           email: safeEmail,
//           username,
//           avatar: {
//             url: picture?.data?.url,
//             public_id: null,
//             mediaType: "image",
//           },
//           socialLogins: [
//             {
//               provider: "instagram",
//               providerId: providerId,
//             },
//           ],
//           isVerified: true,
//           password: null,
//           createdAt: new Date(),
//           lastLogin: new Date(),
//         });
//       } else {
//         user.lastLogin = new Date();
//         await user.save();
//       }

//       const token = generateAccessToken(user?._id);

//       return res.json({
//         success: true,
//         data: { user: user.getPublicProfile() },
//         accessToken: token,
//       });
//     }

//     // if (provider === "apple") {
//     //   // Exchange code for tokens (Apple requires client_secret JWT)
//     //   // const tokenResp = await axios.post(
//     //   //   "https://appleid.apple.com/auth/token",
//     //   //   new URLSearchParams({
//     //   //     code,
//     //   //     client_id: process.env.APPLE_CLIENT_ID, // services ID
//     //   //     client_secret: process.env.APPLE_CLIENT_SECRET, // JWT you signed with your key
//     //   //     grant_type: "authorization_code",
//     //   //     redirect_uri,
//     //   //   }).toString(),
//     //   //   { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
//     //   // );
//     //   // const idToken = tokenResp.data.id_token;
//     //   // // Verify Apple's id_token using Apple's public keys (jwks) or jwt verify
//     //   // // ...verify, extract sub as providerId, email...
//     //   // const tokens = issueAppTokens({ _id: "yourUserId" });

//     //   const decoded = await appleSignin.verifyIdToken(identityToken, {
//     //     audience: "com.circolink.app",
//     //     ignoreExpiration: false,
//     //   });

//     //   console.log("VERIFY APPLE TOKEN ::", decoded);

//     //   const providerId = decoded.sub; // Apple unique ID

//     //   let user = await User.findOne({
//     //     "socialLogins.providerId": providerId,
//     //     "socialLogins.provider": "apple",
//     //   });

//     //   if (!user) {
//     //     user = await User.create({
//     //       firstName: fullName || "",
//     //       lastName: lastName || "",
//     //       displayName: fullName
//     //         ? `${fullName} ${lastName || ""}`
//     //         : email?.split("@")[0] || "",
//     //       username: email
//     //         ? email.split("@")[0]
//     //         : `apple_${providerId?.slice(0, 5)}`,
//     //       email: email || decoded?.email || null,
//     //       socialLogins: [
//     //         {
//     //           provider,
//     //           providerId: providerId,
//     //         },
//     //       ],
//     //       password: null,
//     //       isVerified: true,

//     //       createdAt: new Date(),
//     //       lastLogin: new Date(),
//     //     });
//     //   } else {
//     //     user.lastLogin = new Date();
//     //     await user.save();
//     //   }

//     //   const accessToken = generateAccessToken(user._id);

//     //   return res.status(201).json({
//     //     success: true,
//     //     data: {
//     //       user: user.getPublicProfile(),
//     //     },
//     //     accessToken,
//     //   });
//     // }
   
//     if (provider === "apple") {
//       const decoded = await appleSignin.verifyIdToken(identityToken, {
//         audience: "com.circolink.app",
//         ignoreExpiration: false,
//       });

//       console.log("USERRR APLE VEIRFYY :", decoded);

//       const providerId = decoded.sub;

//       let user = await User.findOne({
//         "socialLogins.provider": "apple",
//         "socialLogins.providerId": providerId,
//       });
//       console.log("USERRR APLE :", user);

//       if (!user) {
//         const safeEmail = email || `apple_${providerId}@apple.local`;

//         user = await User.create({
//           firstName: fullName || "Apple",
//           lastName: lastName || "User",
//           displayName: fullName || "Apple User",
//           email: safeEmail, // ✅ NEVER null
//           username: `apple_${providerId.slice(0, 6)}`,
//           socialLogins: [{ provider: "apple", providerId }],
//           password: null,
//           isVerified: true,
//           createdAt: new Date(),
//           lastLogin: new Date(),
//         });
//       } else {
//         user.lastLogin = new Date();
//         await user.save();
//       }

//       const accessToken = generateAccessToken(user._id);

//       return res.status(200).json({
//         success: true,
//         data: { user: user.getPublicProfile() },
//         accessToken,
//       });
//     }

//     return res.status(400).json({ error: "unsupported provider" });
//   } catch (err) {
//     console.error(err.response?.data || err.message);
//     return res.status(500).json({ error: "auth_exchange_failed" });
//   }
// });


async function findOrCreateUser({
  provider,
  providerId,
  email,
  firstName = "",
  lastName = "",
  displayName = "",
  avatarUrl,
}) {
  // 1️⃣ Match by provider (already linked)
  let user = await User.findOne({
    "socialLogins.provider": provider,
    "socialLogins.providerId": providerId,
  });

  if (user) {
    user.lastLogin = new Date();
    await user.save();
    return user;
  }

  // 2️⃣ Match by email (MAIN RULE)
  if (email) {
    user = await User.findOne({ email });

    if (user) {
      const alreadyLinked = user.socialLogins.some(
        (s) => s.provider === provider,
      );

      if (!alreadyLinked) {
        user.socialLogins.push({ provider, providerId });
      }

      user.lastLogin = new Date();
      await user.save();
      return user;
    }
  }

  // 3️⃣ Create new user
  user = await User.create({
    firstName,
    lastName,
    displayName,
    email,
    username: email?.split("@")[0] || `${provider}_${providerId?.slice(0, 6)}`,
    avatar: avatarUrl ? { url: avatarUrl, mediaType: "image" } : undefined,
    socialLogins: [{ provider, providerId }],
    password: null,
    isVerified: true,
    createdAt: new Date(),
    lastLogin: new Date(),
  });

  return user;
}

router.post("/auth/exchange", async (req, res) => {
  const {
    provider,
    idToken,
    accessToken,
    identityToken,
    code,
    redirect_uri,
    email,
    fullName,
    lastName,
    platform,
  } = req?.body;

  try {
    let userData = null;

    /* ===================== GOOGLE ===================== */
    if (provider === "google") {
      const clientId =
        platform === "ios"
          ? config?.social?.google?.GOOGLE_IOS_CLIENT_ID
          : config?.social?.google?.GOOGLE_ANDROID_CLIENT_ID;

      const client = new OAuth2Client(clientId);

      const ticket = await client.verifyIdToken({
        idToken,
        audience: clientId,
      });

      const g = ticket.getPayload();

      userData = {
        provider: "google",
        providerId: g?.sub,
        email: g?.email,
        firstName: g?.given_name,
        lastName: g?.family_name,
        displayName: g?.name,
        avatarUrl: g?.picture,
      };
    }

    /* ===================== FACEBOOK ===================== */
    if (provider === "facebook") {
      const fbResp = await axios.get("https://graph.facebook.com/me", {
        params: {
          fields: "id,name,email,picture.type(large)",
          access_token: accessToken,
        },
      });

      const { id, name, email: fbEmail, picture } = fbResp?.data;
      const [firstName, ...rest] = (name || "").split(" ");

      userData = {
        provider: "facebook",
        providerId: id,
        email: fbEmail || `fb_${id}@facebook.local`,
        firstName,
        lastName: rest?.join(" "),
        displayName: name,
        avatarUrl: picture?.data?.url,
      };
    }

    /* ===================== INSTAGRAM ===================== */
    if (provider === "instagram") {
      const tokenResp = await axios.get(
        "https://graph.facebook.com/v19.0/oauth/access_token",
        {
          params: {
            client_id: config?.social?.facebook?.appId,
            client_secret: config?.social?.facebook?.appSecret,
            code,
            redirect_uri,
          },
        },
      );

      const igAccessToken = tokenResp?.data?.access_token;

      const igResp = await axios.get("https://graph.facebook.com/me", {
        params: {
          fields: "id,name,email,picture.type(large)",
          access_token: igAccessToken,
        },
      });

      const { id, name, email: igEmail, picture } = igResp?.data;
      const [firstName, ...rest] = (name || "").split(" ");

      userData = {
        provider: "instagram",
        providerId: id,
        email: igEmail || `ig_${id}@instagram.local`,
        firstName,
        lastName: rest?.join(" "),
        displayName: name,
        avatarUrl: picture?.data?.url,
      };
    }

    /* ===================== APPLE ===================== */
    if (provider === "apple") {
      const decoded = await appleSignin.verifyIdToken(identityToken, {
        audience: "com.loupenet.app",
      });

      userData = {
        provider: "apple",
        providerId: decoded?.sub,
        email: email || decoded?.email || null, // may be null
        firstName: fullName || "Apple",
        lastName: lastName || "User",
        displayName: fullName || "Apple User",
      };
    }

    if (!userData) {
      return res.status(400).json({ error: "unsupported provider" });
    }

    /* ===================== FINAL LINK / CREATE ===================== */
    const user = await findOrCreateUser(userData);
    const token = generateAccessToken(user?._id);

    return res.status(200).json({
      success: true,
      data: { user: user?.getPublicProfile() },
      accessToken: token,
    });
  } catch (err) {
    console.error(err.response?.data || err.message);
    return res.status(500).json({ error: "auth_exchange_failed" });
  }
});

export default router;
