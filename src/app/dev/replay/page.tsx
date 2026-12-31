import { notFound } from "next/navigation";
import { DevReplay } from "../../../components/DevReplay";

export default function DevReplayPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DevReplay />;
}
