import { SipCalculatorPanel } from "@/components/sip-calculator-panel";

export default function SipCalculatorPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 text-foreground font-sans select-none">
      <div className="mx-auto max-w-6xl">
        <SipCalculatorPanel />
      </div>
    </div>
  );
}
