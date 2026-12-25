import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { getClientIp, rateLimit } from "@/lib/rateLimit";

const WINDOW = 15 * 60 * 1000;
// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = "$2b$12$AAgGWv3QBS5IzoycVTbpXOeH85/aoWqWsPaZhNjpwx0CIs.I6MnSO";

function secretsMatch(given: string, expected: string) {
  const digest = (value: string) => crypto.createHash("sha256").update(value).digest();
  return crypto.timingSafeEqual(digest(given), digest(expected));
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Missing email or password");
        }

        try {
          await connectDataBase();
        } catch {
          throw new Error("Database connection failed. Please try again later.");
        }

        const email = String(credentials.email).trim().toLowerCase().slice(0, 254);
        const ip = getClientIp(request?.headers);
        const allowed = await Promise.all([
          rateLimit(`login:${ip}:${email}`, 10, WINDOW),
          rateLimit(`login-ip:${ip}`, 60, WINDOW),
          rateLimit(`login-email:${email}`, 100, WINDOW),
        ]);
        if (allowed.includes(false)) {
          throw new Error("Too many sign-in attempts. Please wait 15 minutes and try again.");
        }

        const superAdminEmail = (
          process.env.SUPERADMIN_EMAIL ||
          (process.env.ADMIN_EMAILS || "").split(",")[0] ||
          ""
        ).trim().toLowerCase();
        const superAdminPassword =
          process.env.SUPERADMIN_PASSWORD ||
          process.env.SUPER_ADMIN_PASSWORD ||
          "";

        if (superAdminEmail && email === superAdminEmail) {
          if (!superAdminPassword) {
            throw new Error("Super Admin password is not configured.");
          }
          if (!secretsMatch(credentials.password, superAdminPassword)) {
            throw new Error("Invalid email or password");
          }

          await connectDataBase();
          let superAdmin = await User.findOne({ email }).select("+password");
          if (!superAdmin) {
            superAdmin = await User.create({
              name: "Super Admin",
              email,
              role: "superadmin",
              password: await bcrypt.hash(superAdminPassword, 12),
              address: "",
            });
          } else {
            const roleChanged = superAdmin.role !== "superadmin" || superAdmin.suspended;
            superAdmin.role = "superadmin";
            superAdmin.suspended = false;
            if (roleChanged) {
              await superAdmin.save();
            }
          }

          return {
            id: superAdmin._id.toString(),
            name: superAdmin.name || "Super Admin",
            email: superAdmin.email,
            role: "superadmin",
          };
        }

        const user = await User.findOne({ email }).select("+password");

        const isPasswordCorrect = await bcrypt.compare(
          credentials.password,
          user?.password || DUMMY_HASH
        );
        if (!user?.password || !isPasswordCorrect) {
          throw new Error("Invalid email or password");
        }
        // Only someone who knows the password learns that the account is suspended.
        if (user.suspended) {
          throw new Error("This account has been suspended.");
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role === "provider" || user.role === "admin"
            ? user.role
            : "user",
        };
      },
    }),
  ],
  pages: {
    signIn: "/auth/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.role = user.role;
        token.authAt = Date.now();
      }
      if (trigger === "update" && session?.name) {
        token.name = session.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.name = token.name as string;
        session.user.email = token.email as string;
        session.user.role = (token.role as string) || "user";
      }
      session.authAt = (token.authAt as number) || 0;
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
