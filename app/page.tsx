import { isLoggedIn } from "@/lib/auth";
import Login from "./Login";
import Evaluador from "./Evaluador";

export const dynamic = "force-dynamic";
export default async function Page() {
  return (await isLoggedIn()) ? <Evaluador /> : <Login />;
}
