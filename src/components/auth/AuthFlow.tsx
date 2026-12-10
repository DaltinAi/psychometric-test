"use client";

import { createCustomTokenWithUserId } from "@/app/actions/loginUserWithOTP";
import { registerUserWithOTP } from "@/app/actions/registerUserWithOTP";
import { getStoredTrackingParams, getTrackingParamsFromUrl } from "@/utils/utmTracker";
import { sendCustomGaEvent } from "@/scripts/ga";
import { registerUser, sentOtp, verifyOtp } from "@/store/feature/user/userApi";
import { useAppDispatch } from "@/store/hooks";
import { PHONE_REGEX } from "@/utils/Constants";
import { detectUserCountry, getInitialCountrySync } from "@/utils/detectUserCountry";
import {
  getItemWithExpiry,
  setItemWithExpiry,
} from "@/utils/SetItemWithExpiry";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bookmark, Check, Eye, EyeOff, Headphones, Mail, Receipt, X } from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PhoneInput } from "react-international-phone";
import "react-international-phone/style.css";
import {
  getAuth,
  sendEmailVerification,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  verifyBeforeUpdateEmail,
} from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { app, auth, db } from "@/firebase/firebase";
import { signInWithGooglePopup, getGoogleAuthErrorMessage } from "@/utils/googleAuth";
import useToastNotification from "@/hook/useToastNotification";
import { createPortal } from "react-dom";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { REGEXP_ONLY_DIGITS } from "input-otp";

// ─── Types & shared styles ────────────────────────────────────────────────────
type Step = "phone" | "otp" | "email" | "success";
export type AuthFlowMode = "sheet" | "inline" | "page";
export type AuthFlowVariant = "results" | "course" | "chat";
export type AuthTab = "login" | "signup";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELD_LABEL =
  "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#3F4A5C] ff_jakarta";
const FIELD_INPUT =
  "h-[50px] w-full rounded-[4px] border-[1.5px] border-[#D0D5DD] bg-white px-3.5 text-[16px] font-medium text-[#0B1020] ff_jakarta outline-none transition-colors placeholder:text-[#9AA3B2] focus:border-[#5240B4]";
const LINK_BUTTON =
  "cursor-pointer font-semibold text-[#1464D0] hover:text-[#0B1020] disabled:cursor-not-allowed disabled:text-[#5B6275]";

const slideVariants = {
  enter: { x: 60, opacity: 0 },
  center: { x: 0, opacity: 1 },
  exit: { x: -60, opacity: 0 },
};
const spring = { type: "spring" as const, stiffness: 380, damping: 34 };

const BENEFITS = [
  { Icon: Receipt, label: "Full fee & scholarship details", tone: "bg-[#5240B414] text-[#5240B4]" },
  { Icon: Bookmark, label: "Shortlist saved to your profile", tone: "bg-[#1464D00F] text-[#1464D0]" },
  { Icon: Headphones, label: "Free counsellor on request", tone: "bg-[#157A3B1A] text-[#157A3B]" },
];

const otpSlotClass = (filled: boolean) =>
  `!h-[60px] !w-[44px] sm:!w-[52px] !rounded-[4px] !border-[1.5px] ${
    filled ? "!border-[#1464D0] !bg-[#1464D00F]" : "!border-[#D0D5DD] !bg-white"
  } !text-[21px] !font-extrabold !text-[#0B1020] ff_jakarta shadow-none transition-all`;

// ─── Small shared pieces ──────────────────────────────────────────────────────
const WhiteSpinner = ({ className }: { className?: string }) => (
  <svg
    className={`size-[32px] animate-spin text-white mx-auto ${className ?? ""}`}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled = false,
  loading = false,
  showArrow = true,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  loading?: boolean;
  showArrow?: boolean;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] shadow-[0px_12px_30px_0px_rgba(23,118,240,0.25)] ff_jakarta text-[15px] font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
    >
      {loading ? (
        <WhiteSpinner />
      ) : (
        <>
          {children}
          {showArrow && <ArrowRight className="size-4" />}
        </>
      )}
    </motion.button>
  );
}

function Subtitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-center text-[13px] leading-snug text-[#3F4A5C] ff_jakarta sm:text-[14px]">
      {children}
    </p>
  );
}

function TermsLine() {
  return (
    <p className="text-center text-[12px] font-medium text-[#3F4A5C] ff_jakarta">
      By continuing you agree to Edvia&apos;s{" "}
      <span className="cursor-pointer text-[#1464D0]">Terms</span> and{" "}
      <span className="cursor-pointer text-[#1464D0]">Privacy Policy</span>.
    </p>
  );
}

function BenefitsRow() {
  return (
    <div className="grid grid-cols-3 gap-3">
      {BENEFITS.map(({ Icon, label, tone }) => (
        <div key={label} className="flex flex-col items-center gap-2 text-center">
          <span className={`flex size-9 items-center justify-center rounded-full ${tone}`}>
            <Icon className="size-4" />
          </span>
          <p className="text-[11px] font-semibold leading-tight text-[#0B1020] ff_jakarta">
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}

type ErrorWithResponse = {
  response?: {
    data?: {
      message?: string;
    };
  };
};

const extractErrorMessage = (error: unknown): string | null => {
  const err = error as ErrorWithResponse;
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in err &&
    typeof err.response === "object" &&
    err.response?.data?.message
  ) {
    const msg = err.response.data.message as string;
    if (typeof msg === "string" && !msg.toLowerCase().includes("request failed with status code")) {
      return msg;
    }
  }
  if (typeof error === "object" && error !== null && "message" in (error as Error)) {
    const msg = (error as Error).message;
    if (typeof msg === "string" && !msg.toLowerCase().includes("request failed with status code")) {
      return msg;
    }
  }
  return null;
};

// ─── Step 1 — Name + mobile ───────────────────────────────────────────────────
const ensureFirestoreUser = async (
  firebaseUser: { uid: string; email?: string | null; displayName?: string | null; phoneNumber?: string | null },
  nameOverride?: string,
  dispatch?: any,
) => {
  try {
    const userDocRef = doc(db, "users", firebaseUser.uid);
    const userDocSnap = await getDoc(userDocRef);
    const nameParts = (nameOverride || firebaseUser.displayName || "Student").trim().split(/\s+/);
    const firstName = nameParts[0] || "Student";
    const lastName = nameParts.length >= 2 ? nameParts.slice(1).join(" ") : "";

    const storedTracking = getStoredTrackingParams();
    const currentUrlTracking = getTrackingParamsFromUrl();
    const trackingParams = { ...storedTracking, ...currentUrlTracking };

    const userPayload = {
      userId: firebaseUser.uid,
      firstName,
      lastName,
      middleName: null,
      email: firebaseUser.email || "",
      phone: firebaseUser.phoneNumber || "",
      role: "student",
      isVerified: Boolean(firebaseUser.email ? true : false),
      source: trackingParams.utm_campaign || trackingParams.source || "global_auth",
      ...trackingParams,
    };

    if (!userDocSnap.exists()) {
      await setDoc(
        userDocRef,
        {
          ...userPayload,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        { merge: true },
      );
    }

    if (dispatch) {
      try {
        await dispatch(registerUser(userPayload)).unwrap();
      } catch (regErr) {
        // User may already be registered in backend DB
        console.warn("Backend registration check:", regErr);
      }
    }
  } catch (e) {
    console.error("ensureFirestoreUser error:", e);
  }
};

function PhoneStep({
  variant,
  hasExceededLimit,
  compact,
  showBenefits,
  phone,
  setPhone,
  fullName,
  setFullName,
  email,
  setEmail,
  authTab,
  setAuthTab,
  onOtpSent,
  setUserAlreadyExists,
  setResendCountdown,
  startCountdown,
  getRemainingTime,
  requireNameUpfront = false,
}: {
  variant: AuthFlowVariant;
  hasExceededLimit: boolean;
  compact: boolean;
  showBenefits: boolean;
  phone: string;
  setPhone: (phone: string) => void;
  fullName: string;
  setFullName: (name: string) => void;
  email: string;
  setEmail: (email: string) => void;
  authTab: AuthTab;
  setAuthTab: (tab: AuthTab) => void;
  onOtpSent: () => void;
  setUserAlreadyExists: (exists: boolean) => void;
  setResendCountdown: (seconds: number) => void;
  startCountdown: (duration?: number) => void;
  getRemainingTime: () => number;
  requireNameUpfront?: boolean;
}) {
  const dispatch = useAppDispatch();
  const { showToast } = useToastNotification();
  const [isPending, setIsPending] = useState(false);
  const [detectedCountry, setDetectedCountry] = useState<string>(() => getInitialCountrySync());
  const currentPath = usePathname();

  useEffect(() => {
    detectUserCountry().then((code) => {
      if (code) setDetectedCountry(code);
    });
  }, []);

  const isCourse = variant === "course";

  const ready =
    PHONE_REGEX.test(phone.trim()) &&
    (authTab === "login" ||
      (isCourse
        ? fullName.trim().length > 0 && EMAIL_REGEX.test(email.trim().toLowerCase())
        : !requireNameUpfront || fullName.trim().length > 0));

  const subtitle =
    variant === "chat"
      ? hasExceededLimit
        ? "You've reached the free message limit."
        : "New here? We'll create your account."
      : null;

  const validatePhoneNumber = (value: string): boolean => {
    if (!value || value.trim() === "") {
      showToast("Phone number is required", "error");
      return false;
    }
    if (
      process.env.NEXT_PUBLIC_ENVIRONMENT === "production" &&
      !PHONE_REGEX.test(value)
    ) {
      showToast("Invalid phone number format", "error");
      return false;
    }
    return true;
  };

  const sendOtpHandler = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isPending) return;

    if (authTab === "signup") {
      if (isCourse) {
        if (!fullName.trim()) {
          showToast("Please enter your name.", "error");
          return;
        }
        if (!email.trim() || !EMAIL_REGEX.test(email.trim().toLowerCase())) {
          showToast("Please enter a valid email address.", "error");
          return;
        }
      } else if (requireNameUpfront && !fullName.trim()) {
        showToast("Please enter your name.", "error");
        return;
      }
    }

    setIsPending(true);

    const existingPhone = getItemWithExpiry("phoneNumber");

    if (existingPhone && existingPhone !== phone) {
      startCountdown(0);
    }

    if (!PHONE_REGEX.test(phone.trim())) {
      showToast("Invalid phone number format", "error");
      setIsPending(false);
      return;
    }

    if (!validatePhoneNumber(phone)) {
      setIsPending(false);
      return;
    }

    setItemWithExpiry("phoneNumber", phone, 2);

    const remaining = getRemainingTime();
    if (remaining > 0) {
      setResendCountdown(remaining);
      onOtpSent();
      setIsPending(false);
      return;
    }

    try {
      void sendCustomGaEvent("auth_otp_send_attempt", {
        path: currentPath,
        compact,
      });
      const sendOtpResponse = await dispatch(
        sentOtp({ phoneNumber: phone }),
      ).unwrap();
      void sendCustomGaEvent("auth_otp_send_success", {
        path: currentPath,
        compact,
      });

      if (sendOtpResponse.user_id) {
        localStorage.setItem("userId", sendOtpResponse.user_id);
        setUserAlreadyExists(true);
      } else {
        localStorage.removeItem("userId");
        setUserAlreadyExists(false);
      }
      onOtpSent();
      startCountdown();
    } catch (error) {
      console.error("Error sending OTP:", error);
      void sendCustomGaEvent("auth_otp_send_failed", {
        path: currentPath,
        compact,
      });
      showToast(
        extractErrorMessage(error) ?? "Something went wrong while sending OTP.",
        "error",
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form onSubmit={sendOtpHandler} className="flex flex-col gap-4">
      {subtitle && <Subtitle>{subtitle}</Subtitle>}

      {showBenefits && <BenefitsRow />}

      {/* For Course Finder / Results: name upfront ONLY when on signup */}
      {!isCourse && requireNameUpfront && authTab === "signup" && (
        <div className="flex flex-col gap-1.5">
          <p className={FIELD_LABEL}>Your name</p>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
            autoComplete="name"
            aria-label="Your name"
            className={FIELD_INPUT}
          />
        </div>
      )}

      {/* For Sign Up mode: Full Name input */}
      {isCourse && authTab === "signup" && (
        <div className="flex flex-col gap-1.5">
          <p className={FIELD_LABEL}>Your name</p>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
            autoComplete="name"
            aria-label="Your name"
            className={FIELD_INPUT}
          />
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <p className={FIELD_LABEL}>Mobile number</p>
        <PhoneInput
          className="relative w-full rounded-[4px] border-[1.5px] border-[#D0D5DD] bg-white ff_jakarta transition-colors focus-within:border-[#5240B4]"
          forceDialCode
          defaultCountry={detectedCountry}
          preferredCountries={["in", "ng", "bd", "np", "vn", "gb", "us", "gh", "ca", "au", "de"]}
          inputClassName="!h-[47px] !text-[16px] !border-none !rounded-r-[4px] !bg-transparent font-medium text-[#0B1020] ff_jakarta focus:!outline-none !w-full"
          countrySelectorStyleProps={{
            buttonClassName: "!h-[47px] !bg-white !border-none !rounded-l-[4px] !px-3 hover:!bg-[#F5F7FB] transition-colors ff_jakarta cursor-pointer",
          }}
          value={phone}
          onChange={(value) => setPhone(value)}
          inputProps={{
            onPaste: (e) => e.preventDefault(),
            onCopy: (e) => e.preventDefault(),
            onCut: (e) => e.preventDefault(),
          }}
        />
        {!compact && (
          <div className="flex items-center gap-1.5 text-xs text-[#5B6275] ff_jakarta">
            <Image src="/assets/images/svg/whatapp.svg" alt="WhatsApp" width={16} height={16} className="shrink-0" />
            <p>
              Use your <span className="font-semibold text-[#16A34A]">WhatsApp number</span> for faster updates.
            </p>
          </div>
        )}
      </div>

      {/* For Sign Up mode: Email input */}
      {isCourse && authTab === "signup" && (
        <div className="flex flex-col gap-1.5">
          <p className={FIELD_LABEL}>Email address</p>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            aria-label="Email address"
            className={FIELD_INPUT}
          />
        </div>
      )}

      <PrimaryButton type="submit" loading={isPending} disabled={!ready} showArrow={true}>
        Send me the OTP
      </PrimaryButton>

      {/* Toggle between Login and Sign Up */}
      {variant !== "chat" && (
        <p className="text-center text-[13px] text-[#3F4A5C] ff_jakarta">
          {authTab === "login" ? (
            <>
              New to Edvia?{" "}
              <button
                type="button"
                onClick={() => setAuthTab("signup")}
                className="cursor-pointer font-semibold text-[#1464D0] hover:underline"
              >
                Sign Up
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setAuthTab("login")}
                className="cursor-pointer font-semibold text-[#1464D0] hover:underline"
              >
                Login
              </button>
            </>
          )}
        </p>
      )}

      <TermsLine />
    </form>
  );
}

// ─── Step 1 (Alternate) — Email / Google for International Students ───────────
function EmailAuthStep({
  variant,
  compact,
  showBenefits,
  fullName,
  setFullName,
  email,
  setEmail,
  authTab,
  setAuthTab,
  onSuccess,
}: {
  variant: AuthFlowVariant;
  compact: boolean;
  showBenefits: boolean;
  fullName: string;
  setFullName: (name: string) => void;
  email: string;
  setEmail: (email: string) => void;
  authTab: AuthTab;
  setAuthTab: (tab: AuthTab) => void;
  onSuccess: () => void;
}) {
  const { showToast } = useToastNotification();
  const dispatch = useAppDispatch();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [isGooglePending, setIsGooglePending] = useState(false);
  const currentPath = usePathname();

  const handleGoogleSignIn = async () => {
    if (isGooglePending) return;
    try {
      setIsGooglePending(true);
      void sendCustomGaEvent("auth_google_attempt", { path: currentPath });
      const cred = await signInWithGooglePopup(auth);
      if (cred?.user) {
        await ensureFirestoreUser(cred.user, undefined, dispatch);
        localStorage.setItem("userDetails", JSON.stringify(cred.user.uid));
        document.body.classList.remove("!overflow-hidden");
        void sendCustomGaEvent("auth_google_success", { path: currentPath });
        showToast("Welcome to Edvia!", "success");
        onSuccess();
      }
    } catch (err: any) {
      if (err?.code !== "auth/popup-closed-by-user") {
        showToast(getGoogleAuthErrorMessage(err), "error");
      }
    } finally {
      setIsGooglePending(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      showToast("Please enter a valid email address.", "error");
      return;
    }
    if (!password || password.length < 6) {
      showToast("Password must be at least 6 characters.", "error");
      return;
    }

    try {
      setIsPending(true);
      if (authTab === "signup") {
        if (!fullName.trim()) {
          showToast("Please enter your name.", "error");
          setIsPending(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await ensureFirestoreUser(cred.user, fullName, dispatch);
        localStorage.setItem("userDetails", JSON.stringify(cred.user.uid));
        document.body.classList.remove("!overflow-hidden");
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Non-blocking email verification dispatch
        }
        showToast("Account created successfully!", "success");
        onSuccess();
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        await ensureFirestoreUser(cred.user, undefined, dispatch);
        localStorage.setItem("userDetails", JSON.stringify(cred.user.uid));
        document.body.classList.remove("!overflow-hidden");
        showToast("Signed in successfully!", "success");
        onSuccess();
      }
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/email-already-in-use") {
        showToast("This email is already registered. Please login.", "info");
        setAuthTab("login");
      } else if (
        code === "auth/user-not-found" ||
        code === "auth/invalid-credential"
      ) {
        showToast("Invalid email or password. If you are new, please Sign Up.", "error");
      } else if (code === "auth/wrong-password") {
        showToast("Incorrect password. Please try again.", "error");
      } else {
        showToast(err?.message || "Authentication failed. Please try again.", "error");
      }
    } finally {
      setIsPending(false);
    }
  };

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      showToast("Please enter your email above first.", "error");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      showToast("Password reset link sent to your email!", "success");
    } catch (err: any) {
      showToast(err?.message || "Could not send reset email.", "error");
    }
  };

  return (
    <form onSubmit={handleEmailAuthSubmit} className="flex flex-col gap-3.5">
      {showBenefits && <BenefitsRow />}

      {/* Google 1-Click Login Button */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isGooglePending || isPending}
        className="flex h-[48px] w-full items-center justify-center gap-3 rounded-[4px] border-[1.5px] border-[#D0D5DD] bg-white text-[14px] sm:text-[14.5px] font-semibold text-[#0B1020] hover:bg-[#F8FAFC] active:scale-[0.99] transition-all shadow-2xs cursor-pointer disabled:opacity-50"
      >
        {isGooglePending ? (
          <span className="text-xs text-[#5B6275]">Connecting with Google...</span>
        ) : (
          <>
            <svg className="size-4.5 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Continue with Google</span>
          </>
        )}
      </button>

      <div className="flex items-center gap-3 my-0.5">
        <div className="h-px flex-1 bg-[#E2E8F0]" />
        <span className="text-[11px] uppercase tracking-wider font-semibold text-[#8B88A3]">or with email</span>
        <div className="h-px flex-1 bg-[#E2E8F0]" />
      </div>

      {/* Name for Sign Up */}
      {authTab === "signup" && (
        <div className="flex flex-col gap-1.5">
          <p className={FIELD_LABEL}>Your name</p>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Enter your full name"
            autoComplete="name"
            aria-label="Your name"
            className={FIELD_INPUT}
          />
        </div>
      )}

      {/* Email input */}
      <div className="flex flex-col gap-1.5">
        <p className={FIELD_LABEL}>Email address</p>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          aria-label="Email address"
          className={FIELD_INPUT}
        />
      </div>

      {/* Password input */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <p className={FIELD_LABEL}>Password</p>
          {authTab === "login" && (
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-[11.5px] font-semibold text-[#1464D0] hover:underline cursor-pointer"
            >
              Forgot?
            </button>
          )}
        </div>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            autoComplete={authTab === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={authTab === "signup" ? "Create a password (min 6 chars)" : "Enter your password"}
            className={`${FIELD_INPUT} pr-11`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B88A3] hover:text-[#0B1020] cursor-pointer"
            aria-label="Toggle password visibility"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <PrimaryButton type="submit" loading={isPending} showArrow={true}>
        {authTab === "signup" ? "Create Account" : "Sign In with Email"}
      </PrimaryButton>

      {/* Toggle between Login and Sign Up */}
      <p className="text-center text-[13px] text-[#3F4A5C] ff_jakarta">
        {authTab === "login" ? (
          <>
            New to Edvia?{" "}
            <button
              type="button"
              onClick={() => setAuthTab("signup")}
              className="cursor-pointer font-semibold text-[#1464D0] hover:underline"
            >
              Sign Up
            </button>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => setAuthTab("login")}
              className="cursor-pointer font-semibold text-[#1464D0] hover:underline"
            >
              Login
            </button>
          </>
        )}
      </p>

      <TermsLine />
    </form>
  );
}

// ─── Step 2 — OTP entry ───────────────────────────────────────────────────────
function OtpStep({
  onVerify,
  phone,
  userAlreadyExists,
  resendCountdown,
  setUserAlreadyExists,
  setResendCountdown,
  startCountdown,
  getRemainingTime,
  onChangeNumber,
  onRegisterRequired,
}: {
  onVerify: () => void;
  phone: string;
  userAlreadyExists: boolean;
  resendCountdown: number;
  setUserAlreadyExists: (exists: boolean) => void;
  setResendCountdown: (seconds: number) => void;
  startCountdown: (duration?: number) => void;
  getRemainingTime: () => number;
  onChangeNumber: () => void;
  onRegisterRequired: () => void;
}) {
  const [otp, setOtp] = useState("");
  const filled = otp.length === 6;
  const [resendLoading, setResendLoading] = useState(false);
  const { showToast } = useToastNotification();
  const dispatch = useAppDispatch();
  const currentPath = usePathname();

  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const finishAuth = (userId?: string | null) => {
    localStorage.removeItem("userId");
    if (userId) localStorage.setItem("userDetails", JSON.stringify(userId));
    document.body.classList.remove("!overflow-hidden");
    onVerify();
  };

  const verifyOtpHandler = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (otp.length < 6 || isLoggingIn) return;

    setIsLoggingIn(true);

    try {
      void sendCustomGaEvent("auth_otp_verify_attempt", {
        path: currentPath,
      });
      const response = await dispatch(
        verifyOtp({ phoneNumber: String(phone), otp }),
      ).unwrap();

      if (response.success) {
        localStorage.setItem(
          "otpVerified",
          JSON.stringify({ message: "success", time: new Date() }),
        );
      }

      const userId = localStorage.getItem("userId");

      if (userAlreadyExists || userId) {
        const tokenResponse = await createCustomTokenWithUserId({
          uid: userId || "",
        });

        if (tokenResponse.error) throw new Error(tokenResponse.error);

        if (tokenResponse.success && tokenResponse.customToken) {
          const auth = getAuth(app);
          await signInWithCustomToken(auth, tokenResponse.customToken);
          void sendCustomGaEvent("auth_otp_verify_success", {
            path: currentPath,
            user_exists: true,
          });
          finishAuth(userId);
        } else {
          throw new Error("An unexpected error occurred during login.");
        }
        return;
      }
      void sendCustomGaEvent("auth_otp_verify_success", {
        path: currentPath,
        user_exists: false,
      });
      onRegisterRequired();
    } catch (error) {
      console.error("OTP verification error:", error);
      void sendCustomGaEvent("auth_otp_verify_failed", {
        path: currentPath,
      });
      showToast("Invalid OTP. Please try again.", "error");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const resendOtpHandler = async () => {
    const remaining = getRemainingTime();
    if (remaining > 0 || resendLoading) {
      setResendCountdown(remaining);
      return;
    }

    setResendLoading(true);

    try {
      void sendCustomGaEvent("auth_otp_resend_attempt", {
        path: currentPath,
      });
      const sendOtpResponse = await dispatch(
        sentOtp({ phoneNumber: phone }),
      ).unwrap();
      void sendCustomGaEvent("auth_otp_resend_success", {
        path: currentPath,
      });

      if (sendOtpResponse.user_id) {
        localStorage.setItem("userId", sendOtpResponse.user_id);
        setUserAlreadyExists(true);
      } else {
        localStorage.removeItem("userId");
        setUserAlreadyExists(false);
      }

      setOtp("");
      startCountdown();
    } catch (error) {
      console.error("Error resending OTP:", error);
      void sendCustomGaEvent("auth_otp_resend_failed", {
        path: currentPath,
      });
      showToast(
        extractErrorMessage(error) ?? "Failed to resend OTP. Please try again.",
        "error",
      );
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <form onSubmit={verifyOtpHandler} className="flex flex-col gap-4">
      <p className="text-center text-[14px] text-[#5B6275] ff_jakarta">
        We sent a 6-digit OTP to{" "}
        <span className="font-bold text-[#0B1020]">{phone.replaceAll("+91", "+91 ")}</span>
      </p>

      {userAlreadyExists && (
        <p className="text-center text-[12.5px] font-semibold text-[#16A34A] -mt-1.5">
          Welcome back! We found your existing account.
        </p>
      )}

      <div className="flex flex-col items-center justify-center gap-2.5 w-full">
        <p className={FIELD_LABEL}>Enter 6-digit OTP</p>
        <InputOTP
          required
          autoFocus
          pattern={REGEXP_ONLY_DIGITS}
          maxLength={6}
          value={otp}
          onChange={(val) => setOtp(val)}
          containerClassName="justify-center w-full"
        >
          <InputOTPGroup className="gap-1.5 sm:gap-2 justify-center mx-auto">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <InputOTPSlot
                key={index}
                index={index}
                className={otpSlotClass(index < otp.length)}
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>

      <PrimaryButton type="submit" loading={isLoggingIn} disabled={!filled} showArrow={false}>
        Verify now
      </PrimaryButton>

      <p className="text-center text-[12px] font-semibold text-[#3F4A5C] ff_jakarta">
        {resendCountdown > 0 ? (
          <>Resend in {resendCountdown}s</>
        ) : (
          <>
            Didn&apos;t get it?{" "}
            <button
              type="button"
              onClick={resendOtpHandler}
              disabled={resendLoading}
              className={LINK_BUTTON}
            >
              {resendLoading ? "Resending..." : "Resend OTP"}
            </button>
          </>
        )}
        <span className="mx-1.5">·</span>
        <button type="button" onClick={onChangeNumber} className={LINK_BUTTON}>
          Change number
        </button>
      </p>

      <TermsLine />
    </form>
  );
}

// ─── Step 3 — Email verification (new users only) ────────────────────────────
function EmailStep({
  phone,
  fullName,
  setFullName,
  initialEmail = "",
  sentTo,
  setSentTo,
  onVerified,
  autoSend = false,
}: {
  phone: string;
  fullName: string;
  setFullName: (name: string) => void;
  initialEmail?: string;
  sentTo: string | null;
  setSentTo: (email: string | null) => void;
  onVerified: () => void;
  autoSend?: boolean;
}) {
  const [name, setName] = useState(fullName);
  const [email, setEmail] = useState(initialEmail);
  const [isSending, setIsSending] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const { showToast } = useToastNotification();
  const autoSentRef = useRef(false);
  // Remember if name was missing when step mounted, so the field doesn't unmount while user is typing
  const needsName = useRef(!fullName.trim()).current;

  useEffect(() => {
    if (fullName && !name) {
      setName(fullName);
    }
  }, [fullName, name]);

  useEffect(() => {
    if (initialEmail && !email) {
      setEmail(initialEmail);
    }
  }, [initialEmail, email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // First send creates the account (with the email) and signs in; later sends reuse it.
  const registerAndSignIn = async (targetEmail: string, targetName: string) => {
    const nameParts = (targetName || fullName).trim().split(/\s+/);
    const firstName = nameParts[0] || "Student";
    const lastName = nameParts.length >= 2 ? nameParts[nameParts.length - 1] : null;
    const middleName = nameParts.length > 2 ? nameParts[1] : null;

    const storedTracking = getStoredTrackingParams();
    const currentUrlTracking = getTrackingParamsFromUrl();
    const trackingParams = { ...storedTracking, ...currentUrlTracking };

    const response = await registerUserWithOTP({
      firstName,
      middleName,
      lastName,
      phone,
      email: targetEmail,
      ...trackingParams,
      source: trackingParams.utm_campaign || trackingParams.source || null,
    });

    if (response.error) throw new Error(response.error);

    if (response.success && response.customToken) {
      await signInWithCustomToken(getAuth(app), response.customToken);
      localStorage.removeItem("userId");
      if (response.userDetails?.userId) {
        localStorage.setItem("userDetails", JSON.stringify(response.userDetails.userId));
      }
      document.body.classList.remove("!overflow-hidden");
    } else {
      throw new Error("An unexpected error occurred during registration.");
    }
  };

  const sendLink = async (target: string, targetName?: string) => {
    if (isSending) return;
    const activeName = (targetName || name || fullName).trim();
    if (!activeName) {
      showToast("Please enter your name.", "error");
      return;
    }

    setIsSending(true);
    try {
      // Visitors start as anonymous Firebase users, so only a real (non-anonymous) account counts as registered
      const current = getAuth(app).currentUser;
      if (!current || current.isAnonymous) {
        await registerAndSignIn(target, activeName);
      }
      const user = getAuth(app).currentUser;
      if (!user) throw new Error("Your session expired. Please try again.");

      if (user.email === target) {
        await sendEmailVerification(user);
      } else {
        // Changed email: Firebase applies it once the new address is confirmed
        await verifyBeforeUpdateEmail(user, target);
      }

      try {
        localStorage.setItem(
          "pendingEmailVerification",
          JSON.stringify({
            userId: user.uid,
            email: target,
            phoneNumber: user.phoneNumber || phone,
            requestedAt: new Date().toISOString(),
          }),
        );
      } catch (storageErr) {
        console.warn("Could not save pending verification context:", storageErr);
      }

      setSentTo(target);
      setCooldown(60);
      showToast(`Verification link sent to ${target}.`, "success");
    } catch (error) {
      console.error("Email verification error:", error);
      showToast(
        extractErrorMessage(error) ?? "Failed to send the verification link. Please try again.",
        "error",
      );
    } finally {
      setIsSending(false);
    }
  };

  // Auto-send verification link if requested (e.g. user already entered both name & email on Sign Up tab)
  useEffect(() => {
    if (!autoSend) return;
    const targetEmail = (initialEmail || email).trim().toLowerCase();
    const targetName = (fullName || name).trim();
    if (
      targetEmail &&
      EMAIL_REGEX.test(targetEmail) &&
      targetName &&
      !sentTo &&
      !autoSentRef.current
    ) {
      autoSentRef.current = true;
      void sendLink(targetEmail, targetName);
    }
  }, [autoSend, initialEmail, email, fullName, name, sentTo]);

  const checkVerified = async () => {
    const user = getAuth(app).currentUser;
    if (!user || !sentTo) return;
    setIsChecking(true);
    try {
      await user.reload();
      const isMatch = !sentTo || user.email?.trim().toLowerCase() === sentTo.trim().toLowerCase();
      if (user.emailVerified && isMatch) {
        try {
          const userDocRef = doc(db, "users", user.uid);
          await updateDoc(userDocRef, {
            email: sentTo.trim().toLowerCase(),
            email_verified: true,
            isVerified: true,
          });
        } catch (fsErr) {
          console.warn("Could not update firestore email verification status:", fsErr);
        }

        try {
          const host =
            process.env.NEXT_PUBLIC_PRODUCTION_HOST ||
            process.env.NEXT_PUBLIC_DEVELOPMENT_HOST;
          if (host) {
            await fetch(
              `${host}/api/v1/students/mark/email/verified/${user.uid}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  email: sentTo.trim().toLowerCase(),
                  emailVerified: true,
                }),
              },
            );
          }
        } catch (backendErr) {
          console.warn("Could not notify backend of email verification:", backendErr);
        }

        showToast("Email verified successfully!", "success");
        onVerified();
      } else {
        showToast("Not verified yet. Open the link in your inbox, then try again.", "error");
      }
    } catch (error) {
      console.error("Email verification check error:", error);
      showToast("Couldn't check verification. Please try again.", "error");
    } finally {
      setIsChecking(false);
    }
  };

  const normalizedEmail = email.trim().toLowerCase();
  const activeName = (name || fullName).trim();
  const readyToSend = Boolean(activeName && EMAIL_REGEX.test(normalizedEmail));

  return (
    <div className="flex flex-col gap-4">
      <Subtitle>
        {sentTo
          ? "We sent a verification link to your email. Click the link in your inbox to confirm."
          : needsName
            ? "New here? Enter your name and email to set up your account."
            : "We'll email you a link to confirm it's you. You only need to do this once."}
      </Subtitle>

      {sentTo ? (
        <>
          <PrimaryButton loading={isChecking} onClick={checkVerified}>
            I&apos;ve verified, continue
          </PrimaryButton>
          <p className="text-center text-[12px] font-medium text-[#3F4A5C] ff_jakarta">
            Didn&apos;t get it?{" "}
            <button
              type="button"
              onClick={() => sendLink(sentTo, activeName)}
              disabled={cooldown > 0 || isSending}
              className={LINK_BUTTON}
            >
              {cooldown > 0 ? `Resend link in ${cooldown}s` : "Resend link"}
            </button>
            <span className="mx-1.5">·</span>
            <button type="button" onClick={() => setSentTo(null)} className={LINK_BUTTON}>
              Change email
            </button>
          </p>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!activeName) {
              showToast("Please enter your name.", "error");
              return;
            }
            if (!EMAIL_REGEX.test(normalizedEmail)) {
              showToast("Please enter a valid email address.", "error");
              return;
            }
            if (!fullName.trim() && activeName) {
              setFullName(activeName);
            }
            sendLink(normalizedEmail, activeName);
          }}
          className="flex flex-col gap-4"
        >
          {needsName && (
            <div className="flex flex-col gap-1.5">
              <p className={FIELD_LABEL}>Your name</p>
              <input
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                }}
                placeholder="Enter your full name"
                aria-label="Your name"
                className={FIELD_INPUT}
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <p className={FIELD_LABEL}>Email address</p>
            <input
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address"
              className={FIELD_INPUT}
            />
          </div>
          <PrimaryButton type="submit" loading={isSending} disabled={!readyToSend}>
            Send verification link
          </PrimaryButton>
        </form>
      )}

      <TermsLine />
    </div>
  );
}

// ─── Step 4 — Success ─────────────────────────────────────────────────────────
function SuccessStep({
  matchCount,
  onDone,
  isEmailOnly = false,
}: {
  matchCount?: number;
  onDone: () => void;
  isEmailOnly?: boolean;
}) {
  // Keep the latest handler so the auto-advance timer only starts once
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const timer = setTimeout(() => doneRef.current(), 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <motion.span
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="mt-1 flex size-14 items-center justify-center rounded-full bg-[#157A3B1A] text-[#157A3B]"
      >
        <Check className="size-7" strokeWidth={2.5} />
      </motion.span>
      <h3 className="text-[20px] font-extrabold text-[#0B1020] ff_jakarta">
        {isEmailOnly ? "Email verified!" : "You're in. Welcome to Edvia."}
      </h3>
      <p className="max-w-[340px] text-[14px] leading-relaxed text-[#3F4A5C] ff_jakarta">
        {isEmailOnly
          ? "Your email address is verified. Continuing to your application…"
          : `Your profile and ${matchCount ? `all ${matchCount} matches` : "your matches"} are saved. Opening your dashboard…`}
      </p>
      <div className="mt-2 w-full">
        <PrimaryButton onClick={onDone}>
          {isEmailOnly ? "Continue to application" : "Open my dashboard"}
        </PrimaryButton>
      </div>
      <TermsLine />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
// The single sign-in flow (name + phone -> OTP -> email for new users -> success) used across the site.
//   sheet:  popup on desktop, bottom sheet that slides up on mobile
//   inline: compact card for the chat, bottom sheet on mobile
//   page:   rendered in the page flow, no overlay (the /auth page)
const AuthFlow = ({
  onClose,
  onSuccess,
  mode = "sheet",
  variant = "results",
  matchCount,
  hasExceededLimit = false,
  requireNameUpfront,
  initialTab = "login",
  initialStep,
  initialEmail,
  initialPhone,
  initialFullName,
  autoSendVerification = false,
}: {
  // Dismissed (close button / backdrop)
  onClose: () => void;
  // Signed in; defaults to onClose
  onSuccess?: () => void;
  mode?: AuthFlowMode;
  variant?: AuthFlowVariant;
  matchCount?: number;
  hasExceededLimit?: boolean;
  requireNameUpfront?: boolean;
  initialTab?: AuthTab;
  initialStep?: Step;
  initialEmail?: string;
  initialPhone?: string;
  initialFullName?: string;
  autoSendVerification?: boolean;
}) => {
  const isCourse = variant === "course";
  const [authTab, setAuthTab] = useState<AuthTab>(initialTab);
  type AuthMethod = "phone" | "email";
  const [authMethod, setAuthMethod] = useState<AuthMethod>(() =>
    getInitialCountrySync() !== "in" ? "email" : "phone",
  );
  const [email, setEmail] = useState(initialEmail || "");

  useEffect(() => {
    detectUserCountry().then((code) => {
      if (code && code !== "in") {
        setAuthMethod("email");
      } else {
        setAuthMethod("phone");
      }
    });
  }, []);
  const shouldRequireNameUpfront =
    requireNameUpfront ?? (variant === "results");
  const inline = mode === "inline";
  const isOverlay = mode !== "page";
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  // Signed in: close, and leave the standalone /auth page for the homepage
  const handleDone = () => {
    (onSuccess ?? onClose)();
    if (pathname === "/auth") router.push("/");
  };

  const [step, setStep] = useState<Step>(initialStep || "phone");
  const [phone, setPhone] = useState(initialPhone || "");
  const [fullName, setFullName] = useState(initialFullName || "");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [userAlreadyExists, setUserAlreadyExists] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const endTimeRef = useRef<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (initialStep) setStep(initialStep);
  }, [initialStep]);

  useEffect(() => {
    if (initialEmail && !email) setEmail(initialEmail);
  }, [initialEmail]);

  useEffect(() => {
    if (initialFullName && !fullName) setFullName(initialFullName);
  }, [initialFullName]);

  useEffect(() => {
    if (initialPhone && !phone) setPhone(initialPhone);
  }, [initialPhone]);

  const getRemainingTime = () => {
    const storedEndTime = localStorage.getItem("otpTimerEnd");
    if (!storedEndTime) return 0;
    const remaining = Math.floor((+storedEndTime - Date.now()) / 1000);
    return remaining > 0 ? remaining : 0;
  };

  const clearOtpTimer = () => {
    localStorage.removeItem("otpTimerEnd");
    endTimeRef.current = null;
  };

  const startCountdown = (duration = 60) => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (duration <= 0) {
      clearOtpTimer();
      setResendCountdown(0);
      return;
    }

    const endTime = Date.now() + duration * 1000;
    localStorage.setItem("otpTimerEnd", endTime.toString());
    endTimeRef.current = endTime;
    setResendCountdown(duration);

    let lastRemaining = duration;

    timerRef.current = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.floor(((endTimeRef.current ?? endTime) - Date.now()) / 1000),
      );

      if (remaining !== lastRemaining) {
        setResendCountdown(remaining);
        lastRemaining = remaining;
      }

      if (remaining <= 0) {
        clearInterval(timerRef.current!);
        timerRef.current = null;
        clearOtpTimer();
      }
    }, 250);
  };

  useEffect(() => {
    const remaining = getRemainingTime();
    if (remaining > 0) startCountdown(remaining);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const heading =
    step === "email"
      ? "Verify your email"
      : step === "success"
        ? initialStep === "email"
          ? "Email verified"
          : "Welcome to Edvia"
        : variant === "chat"
          ? "Log in to continue"
          : authTab === "login"
            ? "Login"
            : isCourse
              ? "Sign Up"
              : matchCount
                ? `Sign up to unlock all ${matchCount} universities`
                : "Sign up to unlock all matched universities";

  const subtitleText =
    isCourse
      ? authTab === "login"
        ? "Access your personalised dashboard, track applications, and chat with experts."
        : "Join Edvia to track applications, shortlist courses, and chat with experts."
      : null;

  const stepMotion = (key: Step, node: React.ReactNode) => (
    <motion.div
      key={key}
      variants={slideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={spring}
    >
      {node}
    </motion.div>
  );

  const stepContent = (
    <AnimatePresence mode="wait">
      {step === "phone" &&
        (authMethod === "phone" ? (
          stepMotion(
            "phone",
            <PhoneStep
              variant={variant}
              hasExceededLimit={hasExceededLimit}
              compact={inline}
              showBenefits={mode === "sheet"}
              phone={phone}
              setPhone={setPhone}
              fullName={fullName}
              setFullName={setFullName}
              email={email}
              setEmail={setEmail}
              authTab={authTab}
              setAuthTab={setAuthTab}
              onOtpSent={() => setStep("otp")}
              setUserAlreadyExists={setUserAlreadyExists}
              setResendCountdown={setResendCountdown}
              startCountdown={startCountdown}
              getRemainingTime={getRemainingTime}
              requireNameUpfront={shouldRequireNameUpfront}
            />,
          )
        ) : (
          stepMotion(
            "email",
            <EmailAuthStep
              variant={variant}
              compact={inline}
              showBenefits={mode === "sheet"}
              fullName={fullName}
              setFullName={setFullName}
              email={email}
              setEmail={setEmail}
              authTab={authTab}
              setAuthTab={setAuthTab}
              onSuccess={handleDone}
            />,
          )
        ))}

      {step === "otp" &&
        stepMotion(
          "otp",
          <OtpStep
            phone={phone}
            onVerify={handleDone}
            resendCountdown={resendCountdown}
            userAlreadyExists={userAlreadyExists}
            setUserAlreadyExists={setUserAlreadyExists}
            setResendCountdown={setResendCountdown}
            startCountdown={startCountdown}
            getRemainingTime={getRemainingTime}
            onChangeNumber={() => setStep("phone")}
            onRegisterRequired={() => setStep("email")}
          />,
        )}

      {step === "email" &&
        stepMotion(
          "email",
          <EmailStep
            phone={phone}
            fullName={fullName}
            setFullName={setFullName}
            initialEmail={email}
            sentTo={sentTo}
            setSentTo={setSentTo}
            onVerified={() => setStep("success")}
            autoSend={autoSendVerification || (step === "email" && !initialStep)}
          />,
        )}

      {step === "success" &&
        stepMotion(
          "success",
          <SuccessStep
            matchCount={matchCount}
            onDone={handleDone}
            isEmailOnly={initialStep === "email"}
          />,
        )}
    </AnimatePresence>
  );

  const headerMark =
    step === "email" ? (
      <span className="relative flex size-14 items-center justify-center rounded-full bg-[#5240B414] text-[#5240B4]">
        <Mail className="size-6" />
        {sentTo && (
          <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full bg-[#157A3B] text-white ring-2 ring-white">
            <Check className="size-3" strokeWidth={3} />
          </span>
        )}
      </span>
    ) : null;

  // Fixed header: logo / icon, title and close button never scroll away
  // The /auth page sits on a plain white panel, so its header has no tinted band
  const header = (
    <div
      className={`relative flex shrink-0 flex-col items-center gap-2.5 ${
        isOverlay ? (inline ? "px-12" : "px-14 sm:px-16") : "px-5"
      } ${
        mode === "page"
          ? "pb-2"
          : `bg-[linear-gradient(180deg,rgba(82,64,180,0.10)_0%,rgba(20,100,208,0.06)_60%,rgba(20,100,208,0)_100%)] ${
              inline ? "pt-4 pb-2" : "pt-5 pb-4 sm:pt-7 sm:pb-5"
            }`
      }`}
    >
      {isOverlay && (
        <span
          className="mx-auto -mt-1 block h-1 w-10 rounded-full bg-[#0B1020]/15 sm:hidden"
          aria-hidden
        />
      )}

      {isOverlay && (
        <button
          type="button"
          onClick={onClose}
          className={`absolute z-30 flex cursor-pointer items-center justify-center bg-white text-[#5B6275] transition-colors hover:text-[#0B1020] ${
            inline
              ? "right-3 top-3 size-7 rounded-[4px] border border-[#0B1020]/15"
              : "right-4 top-3 sm:top-4 size-8 sm:size-9 rounded-full border border-[#0B1020]/15 shadow-xs hover:bg-[#F5F7FB]"
          }`}
          aria-label="Close"
        >
          <X className={inline ? "size-3.5" : "size-4 sm:size-5"} />
        </button>
      )}

      {headerMark}

      <h2
        className={`text-center font-extrabold leading-tight text-[#0B1020] ff_jakarta ${
          inline ? "text-[18px]" : "text-[20px] sm:text-[22px] md:text-[24px]"
        }`}
      >
        {heading}
      </h2>

      {step === "phone" && subtitleText && (
        <p className="text-center text-[13px] text-[#5B6275] ff_jakarta -mt-1 sm:text-[14px]">
          {subtitleText}
        </p>
      )}
    </div>
  );

  const body = (
    <div
      className={`scrollBarHidden relative flex-1 overflow-y-auto ${
        inline ? "px-4 pb-4" : "px-5 pb-6 sm:px-7 sm:pb-7"
      }`}
    >
      {stepContent}
    </div>
  );

  if (mode === "page") {
    return (
      <div className="mx-auto w-full max-w-[480px]">
        {header}
        {body}
      </div>
    );
  }

  const modalNode = (
    <div className="fixed inset-0 z-[999] flex items-end justify-center sm:items-center sm:px-4">
      {/* Backdrop */}
      <span
        onClick={onClose}
        className={`inset-0 ${
          inline ? "bg-[#0B1020]/25" : "bg-[#0B1020]/50"
        } absolute top-0 left-0 w-full h-full backdrop-blur-xs`}
      />

      {/* Sheet: bottom sheet on mobile, centred card from sm up */}
      <motion.div
        initial={inline ? { y: 24, opacity: 0 } : { y: "100%" }}
        animate={inline ? { y: 0, opacity: 1 } : { y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 36 }}
        className={`relative z-20 flex w-full flex-col overflow-hidden rounded-t-[20px] sm:rounded-[6px] border-[1.5px] border-[#5240B4]/15 bg-white max-h-[92vh] shadow-[0px_20px_50px_0px_rgba(11,16,32,0.18)] sm:max-h-[90vh] ${
          inline ? "sm:max-w-[400px]" : "max-w-[460px] sm:max-w-[480px]"
        }`}
      >
        {header}
        {body}
      </motion.div>
    </div>
  );

  // Portal every overlay: a transformed ancestor (e.g. the chat panel) would otherwise trap the fixed backdrop
  if (mounted && typeof document !== "undefined") {
    return createPortal(modalNode, document.body);
  }

  return modalNode;
};

export default AuthFlow;
