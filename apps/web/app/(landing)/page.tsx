import { Page } from "@kaoly/ui";
import { EntryChooser } from "./EntryChooser";

export default function LandingPage() {
  return (
    <main className="flex min-h-dvh items-center">
      <Page width="narrow">
        <EntryChooser />
      </Page>
    </main>
  );
}
