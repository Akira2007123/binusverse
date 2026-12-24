import "server-only";
import { redirect } from "next/navigation";
import { SIGN_IN_FOR_CAMPUS } from "@/lib/authApi";
import { readSession } from "./readSession";
import { isSignedIn, VISITOR_COOKIE } from "./visitorSession";

/** Halaman yang wajib login memanggil ini sebelum menampilkan isinya. */
export async function requireVisitor() {
  if (!(await readSession("explore", VISITOR_COOKIE, isSignedIn))) redirect(SIGN_IN_FOR_CAMPUS);
}
