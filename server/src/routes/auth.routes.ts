import { Router } from "express";
import {
  adminLoginHandler,
  changePhoneSendNewOtpHandler,
  changePhoneSendOldOtpHandler,
  changePhoneVerifyNewHandler,
  changePhoneVerifyOldHandler,
  deleteAccountHandler,
  getMeHandler,
  googleOAuthCallbackHandler,
  googleOAuthStartHandler,
  linkPhoneSendOtpHandler,
  linkPhoneVerifyHandler,
  listSessionsHandler,
  logoutAllHandler,
  logoutHandler,
  registerCustomerHandler,
  sendOtpHandler,
  sendSensitiveOtpHandler,
  verifyOtpHandler,
} from "../controllers/auth.controller.js";
import {
  attachSessionUser,
  requireAuth,
} from "../middleware/auth.middleware.js";
import { otpIpRateLimit } from "../middleware/security.middleware.js";

const router = Router();

// Customer Mobile OTP (rate-limited by IP + phone)
router.post("/send-otp", otpIpRateLimit, sendOtpHandler);
router.post("/otp/send", otpIpRateLimit, sendOtpHandler);
router.post("/verify-otp", verifyOtpHandler);
router.post("/otp/verify", verifyOtpHandler);

// Customer Registration & Account Linking (requires verified session)
router.post("/register", requireAuth, registerCustomerHandler);
router.post("/link-phone/send-otp", requireAuth, otpIpRateLimit, linkPhoneSendOtpHandler);
router.post("/link-phone/verify", requireAuth, linkPhoneVerifyHandler);
router.post("/sensitive-otp/send", requireAuth, otpIpRateLimit, sendSensitiveOtpHandler);

// Strict 2-OTP Phone Change Flow (10-min fresh window + revokes other devices)
router.post("/change-phone/send-old-otp", requireAuth, otpIpRateLimit, changePhoneSendOldOtpHandler);
router.post("/change-phone/verify-old", requireAuth, changePhoneVerifyOldHandler);
router.post("/change-phone/send-new-otp", requireAuth, otpIpRateLimit, changePhoneSendNewOtpHandler);
router.post("/change-phone/verify-new", requireAuth, changePhoneVerifyNewHandler);

// Google OAuth 2.0 (supports ?mode=link when already signed in)
router.get("/google", attachSessionUser, googleOAuthStartHandler);
router.get("/callback", googleOAuthCallbackHandler);
router.get("/google/callback", googleOAuthCallbackHandler);

// Single-session hardcoded Admin login
router.post("/admin/login", adminLoginHandler);

// Session status, active devices, logout-all & DPDP account deletion
router.get("/me", attachSessionUser, getMeHandler);
router.get("/sessions", requireAuth, listSessionsHandler);
router.post("/logout", logoutHandler);
router.post("/logout-all", requireAuth, logoutAllHandler);
router.delete("/account", requireAuth, deleteAccountHandler);

export default router;
