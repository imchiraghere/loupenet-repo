import admin from "../utils/firebase.js";

export const sendPushNotification = async (token, title, body) => {
  try {
    const message = {
      token: token,
      notification: {
        title: title,
        body: body,
      },
      android: {
        priority: "high",
      },
      apns: {
        payload: {
          aps: {
            alert: {
              title: title,
              body: body,
            },
            sound: "default",
          },
        },
      },
    };

    const response = await admin.messaging().send(message);
    console.log("✓ Notification Sent:", response);
    return response;
  } catch (error) {
    console.log("FCM Error:", error);
    throw error;
  }
};
