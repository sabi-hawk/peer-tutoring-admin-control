import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";

export default async function Home() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin-token")?.value;

  // Check if user is authenticated
  if (token) {
    try {
      const JWT_SECRET =
        process.env.JWT_SECRET || "your-secret-key-change-in-production";
      const decoded = jwt.verify(token, JWT_SECRET) as {
        username: string;
        isAdmin: boolean;
      };

      if (decoded && decoded.isAdmin) {
        // User is authenticated, redirect to admin dashboard
        redirect("/admin");
      }
    } catch {
      // Invalid token, redirect to login
      redirect("/admin/login");
    }
  }

  // Not authenticated, redirect to login
  redirect("/admin/login");
}
