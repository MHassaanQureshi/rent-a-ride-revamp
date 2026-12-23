import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import bcrypt from "bcrypt";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Missing email or password");
        }

        try {
          await connectDataBase();
        } catch {
          throw new Error("Database connection failed. Please try again later.");
        }

        const email = credentials.email.trim().toLowerCase();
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
          if (credentials.password !== superAdminPassword) {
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
            const roleChanged = superAdmin.role !== "superadmin";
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

        if (!user || !user.password) {
          throw new Error("Invalid email or password");
        }
        if (user.suspended) {
          throw new Error("This account has been suspended.");
        }

        const isPasswordCorrect = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isPasswordCorrect) {
          throw new Error("Invalid email or password");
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
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
