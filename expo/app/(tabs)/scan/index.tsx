import { ComingToPhone } from "@/components/coming-to-phone";

export default function ScanScreen() {
  return (
    <ComingToPhone
      title="Scanning isn't in the phone app yet"
      description="Scan cards on cardpulse.app for now. Saved cards show up in your Vault here."
      path="/scan"
      action="Scan on cardpulse.app"
    />
  );
}
