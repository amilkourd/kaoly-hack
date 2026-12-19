// Jeton LiveKit pour le bouton « Appeler l'agent ». Une room neuve par appel ; l'agent vocal
// (services/voice-agent, dispatch automatique) la rejoint dès que le visiteur s'y connecte.
import { AccessToken } from "livekit-server-sdk";
import { randomUUID } from "node:crypto";

export const dynamic = "force-dynamic";

export async function POST() {
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    return Response.json(
      { error: "LiveKit n'est pas encore configuré sur ce déploiement (LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET)." },
      { status: 503 },
    );
  }
  const id = randomUUID().slice(0, 8);
  const roomName = `appel-${id}`;
  const identity = `visiteur-${id}`;
  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name: "Visiteur", ttl: "15m" });
  at.addGrant({ room: roomName, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true });
  return Response.json(
    { serverUrl: LIVEKIT_URL, roomName, identity, participantToken: await at.toJwt() },
    { headers: { "cache-control": "no-store" } },
  );
}
