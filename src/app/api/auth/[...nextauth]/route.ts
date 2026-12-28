import { handlers } from "@/auth";

// Auth.js handles everything under /api/auth, including the Discord callback.
export const { GET, POST } = handlers;
