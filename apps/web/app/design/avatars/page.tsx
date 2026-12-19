import { Avatar, FaultIcon, type FaultKey } from "@kaoly/ui";
import { MockBanner } from "../_components/MockBanner";

const KINDS: FaultKey[] = ["cooling", "ice", "leak", "electrical", "heating", "door", "mechanical", "other"];

/** Planche de contrôle : 48 portraits illustrés tirés de graines factices, et les huit icônes de panne. */
export default function AvatarSheet() {
  return (
    <main className="mx-auto flex max-w-[1100px] flex-col gap-8 p-10">
      <MockBanner />
      <div className="grid grid-cols-8 gap-5 rounded-[32px] bg-(--k-glass) p-8 shadow-(--k-shadow)">
        {Array.from({ length: 48 }, (_, i) => <Avatar key={i} seed={`sample-${i}`} name={`Sample ${i}`} size={96} />)}
      </div>
      <div className="flex flex-wrap gap-5 rounded-[32px] bg-(--k-glass) p-8 shadow-(--k-shadow)">
        {KINDS.map((k) => <FaultIcon key={k} kind={k} size={64} />)}
      </div>
    </main>
  );
}
