// utils/generateReferralCode.js
export const generateReferralCode = (username) => {
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${username.slice(0, 3).toUpperCase()}${random}`;
};
