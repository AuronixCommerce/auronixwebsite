import { permanentRedirect } from "next/navigation";

export default function LegacyScoutPage(): never {
  permanentRedirect("/scout");
}
