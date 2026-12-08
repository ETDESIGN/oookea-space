import type { Locale } from "../config";

const en = {
  "emailLabel": "Email address",
  "passwordLabel": "Password",
  "rememberMe": "Remember me",
  "forgot": "Forgot password?",
  "forgotHint": "Please contact your administrator at {email} to reset your password.",
  "signIn": "Sign In",
  "signingIn": "Signing in…",
  "errorInvalid": "Invalid email or password",
  "footer": "© {year} Oookea Digital Atelier. All rights reserved.",
  "language": "Language",
} as const;

type EnDict = Record<keyof typeof en, string>;

export const login: Record<Locale, EnDict> = {
  en,

  fr: {
    "emailLabel": "Adresse e-mail",
    "passwordLabel": "Mot de passe",
    "rememberMe": "Se souvenir de moi",
    "forgot": "Mot de passe oublié ?",
    "forgotHint": "Contactez votre administrateur à {email} pour réinitialiser votre mot de passe.",
    "signIn": "Se connecter",
    "signingIn": "Connexion…",
    "errorInvalid": "E-mail ou mot de passe incorrect",
    "footer": "© {year} Oookea Digital Atelier. Tous droits réservés.",
    "language": "Langue",
  },

  "zh-CN": {
    "emailLabel": "电子邮箱",
    "passwordLabel": "密码",
    "rememberMe": "记住我",
    "forgot": "忘记密码？",
    "forgotHint": "请联系管理员 {email} 重置您的密码。",
    "signIn": "登录",
    "signingIn": "登录中…",
    "errorInvalid": "邮箱或密码不正确",
    "footer": "© {year} Oookea Digital Atelier 保留所有权利。",
    "language": "语言",
  },

  "zh-TW": {
    "emailLabel": "電子郵件",
    "passwordLabel": "密碼",
    "rememberMe": "記住我",
    "forgot": "忘記密碼？",
    "forgotHint": "請聯絡管理員 {email} 重設您的密碼。",
    "signIn": "登入",
    "signingIn": "登入中…",
    "errorInvalid": "電子郵件或密碼不正確",
    "footer": "© {year} Oookea Digital Atelier 保留所有權利。",
    "language": "語言",
  },
};
