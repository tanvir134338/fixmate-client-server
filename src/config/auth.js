import "dotenv/config";

import { betterAuth } from "better-auth";
import { getOAuthState } from "better-auth/api";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);

const db = client.db("fixmate_db");

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),

  secret: process.env.BETTER_AUTH_SECRET,

  baseURL: process.env.BETTER_AUTH_URL,

  trustedOrigins: [process.env.CLIENT_URL],

  // Cross-site Cookie Configuration
  advanced: {
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
      httpOnly: true,
    },
  },

  // Email and Password Authentication
  emailAndPassword: {
    enabled: true,
  },

  // Google OAuth Configuration
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
  },

  // Secure Account Linking
  account: {
    accountLinking: {
      enabled: true,
      disableImplicitLinking: true,
      trustedProviders: ["google"],
      updateUserInfoOnLink: false,
    },
  },

  // User Role Configuration
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: true,
      },
    },
  },

  // Validate user role before creating an account
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          let requestedRole = user.role;

          // Get selected role from Google OAuth state
          if (ctx.path === "/callback/:id") {
            const oauthState = await getOAuthState();

            requestedRole = oauthState?.role;
          }

          // Only customer and technician roles are allowed
          const allowedRole =
            requestedRole === "technician" ? "technician" : "customer";

          return {
            data: {
              ...user,
              role: allowedRole,
            },
          };
        },
      },
    },
  },
});
