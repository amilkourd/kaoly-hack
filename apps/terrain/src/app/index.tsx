// Frost Terrain — Today → Film → What did you find? → Sent.
// La logique d'envoi est celle vérifiée de bout en bout : vidéo → Storage `medias` → add_media (contexte joint) → write_report.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { House, Info, UserRound, Video } from 'lucide-react-native';
import { Backdrop, Counters, TabBar } from '@/components/chrome';
import { FilmCard, FindCard, SendingCard, SentCard, Thumbs, TodayCard } from '@/components/stages';
import { FaultSheet, InfoSheet, JobSheet, ProfileSheet } from '@/components/sheets';
import { C, S } from '@/lib/theme';
import { countVideos, loadDemoToday, loadJobContext, loadJobs, loadTechnicians, SHOW_TESTS, type Job, type JobContext, type Technician } from '@/lib/data';
import { loadLatestVideos } from '@/lib/media';
import { addMedia, uploadClip, writeReport, type Clip } from '@/lib/send';
import { faultOf, lastVisit, shortDay, type Fault } from '@/lib/words';
import { loadLastVisit, type BrainVisit } from '@/lib/brain';
import { jobDestination, openDirections } from '@/lib/go';
import type { Json } from '@/lib/database.types';

type Stage = 'today' | 'film' | 'find' | 'sending' | 'sent';
type Position = { lat: number; lng: number; accuracy: number | null } | null;
type Sending = { ratio: number; label: string };

const MAX_REC_SEC = 60;
// Web : expo-camera ne sait pas enregistrer dans le navigateur. On passe par le sélecteur de fichier
// (sur un téléphone, le navigateur propose alors sa propre caméra).
const IS_WEB = Platform.OS === 'web';
const WEB_TOUCH = IS_WEB && typeof navigator !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 0;

function mmss(sec: number) {
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
}

function buzz(kind: 'tap' | 'yes' | 'done' | 'no') {
  if (Platform.OS === 'web') return;
  const run =
    kind === 'tap'
      ? Haptics.selectionAsync()
      : kind === 'yes'
        ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
        : Haptics.notificationAsync(kind === 'done' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  run.catch(() => undefined);
}

/** Y a-t-il une vraie caméra ? Sur le simulateur iOS il n'y en a pas : on le dit, on ne le maquille pas. */
async function probeCamera(granted: boolean): Promise<boolean | null> {
  if (IS_WEB) return false;
  if (Platform.OS !== 'ios') return true;
  if (!granted) return null;
  try {
    return (await CameraView.getAvailableVideoCodecsAsync()).length > 0;
  } catch {
    return true;
  }
}

export default function Terrain() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const pageW = Math.min(width, 440);

  // ── données ──
  const [techs, setTechs] = useState<Technician[]>([]);
  const [site, setSite] = useState<'paris' | 'lyon'>('paris');
  const [demoDay, setDemoDay] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [videoCount, setVideoCount] = useState<number | null>(null);
  const [videos, setVideos] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ctx, setCtx] = useState<JobContext | null>(null);
  // Dernière intervention sur la machine, d'après le Cerveau Brévane ; `id` = le job auquel la réponse appartient.
  const [brain, setBrain] = useState<{ id: string; last: BrainVisit | null } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const tech = techs.find((t) => t.site === site) ?? null;
  const jobIndex = jobs?.findIndex((j) => j.id === selectedId) ?? -1;
  const job = jobIndex >= 0 && jobs ? jobs[jobIndex] : null;

  // ── parcours ──
  const [stage, setStage] = useState<Stage>('today');
  const [sheet, setSheet] = useState<'job' | 'info' | 'faults' | 'who' | null>(null);

  // ── capture ──
  const cameraRef = useRef<CameraView>(null);
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [micPerm, requestMicPerm] = useMicrophonePermissions();
  const [cameraAvailable, setCameraAvailable] = useState<boolean | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [clip, setClip] = useState<Clip | null>(null);
  const [capturedAt, setCapturedAt] = useState<Date | null>(null);
  const [position, setPosition] = useState<Position>(null);
  const [located, setLocated] = useState<'yes' | 'no' | 'pending' | null>(null);
  const [note, setNote] = useState<string | null>(null);

  // ── dictée ──
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [volume, setVolume] = useState(-2);
  const [canDictate, setCanDictate] = useState(true);

  // ── envoi ──
  const [sending, setSending] = useState<Sending>({ ratio: 0, label: 'Sending video' });
  const [sent, setSent] = useState<{ fault: Fault | null; customer: string | null; clipUri: string; at: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [day, t] = await Promise.all([loadDemoToday(), loadTechnicians()]);
        setDemoDay(day);
        setTechs(t);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, []);

  const refreshJobs = useCallback(
    async (keepSelection: boolean) => {
      if (!tech || !demoDay) return;
      try {
        const list = await loadJobs(tech.technicienId, demoDay);
        const ids = list.map((j) => j.id);
        const [count, latest] = await Promise.all([countVideos(ids), loadLatestVideos(ids)]);
        setJobs(list);
        setVideoCount(count);
        setVideos(latest);
        if (!keepSelection) setSelectedId(list.find((j) => j.statut !== 'terminee')?.id ?? list[0]?.id ?? null);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : String(e));
      }
    },
    [tech, demoDay],
  );

  useEffect(() => {
    setJobs(null);
    setVideoCount(null);
    refreshJobs(false);
  }, [refreshJobs]);

  function resetCapture() {
    setClip(null);
    setCapturedAt(null);
    setPosition(null);
    setLocated(null);
    setTranscript('');
    setNote(null);
    setCanDictate(true);
  }

  // Contexte de l'intervention choisie (historique, appel, rapport existant)
  useEffect(() => {
    setCtx(null);
    resetCapture();
    if (!job) return;
    let alive = true;
    loadJobContext(job)
      .then((c) => alive && setCtx(c))
      .catch((e) => alive && setLoadError(e instanceof Error ? e.message : String(e)));
    const id = job.id;
    loadLastVisit(id).then((last) => alive && setBrain({ id, last }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Caméra : on sonde le vrai matériel en entrant dans Film.
  useEffect(() => {
    if (stage !== 'film') return;
    let alive = true;
    (async () => {
      let granted = !!camPerm?.granted;
      if (!IS_WEB && !granted && (camPerm?.canAskAgain ?? true)) granted = (await requestCamPerm()).granted;
      const ok = await probeCamera(granted);
      if (alive) setCameraAvailable(ok);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, camPerm?.granted]);

  async function capturePosition() {
    setLocated('pending');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') return setLocated('no');
      const p =
        (await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise<null>((r) => setTimeout(() => r(null), 8000)),
        ])) ?? (await Location.getLastKnownPositionAsync());
      if (p) {
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy ?? null });
        setLocated('yes');
      } else setLocated('no');
    } catch {
      setLocated('no');
    }
  }

  function onClip(c: Clip) {
    setClip(c);
    setCapturedAt(new Date());
    setTranscript('');
    setNote(null);
    setStage('find');
    buzz('yes');
    capturePosition();
  }

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const id = setInterval(() => setRecSec((Date.now() - started) / 1000), 250);
    return () => clearInterval(id);
  }, [recording]);

  async function toggleRecord() {
    setNote(null);
    if (recording) {
      cameraRef.current?.stopRecording();
      return;
    }
    if (!micPerm?.granted) {
      const m = await requestMicPerm();
      if (!m.granted) return setNote('Allow the microphone to record sound with the video.');
    }
    if (!cameraRef.current || !cameraReady) return;
    setRecSec(0);
    setRecording(true);
    buzz('yes');
    const started = Date.now();
    try {
      const res = await cameraRef.current.recordAsync({ maxDuration: MAX_REC_SEC });
      if (res?.uri) onClip({ uri: res.uri, durationSec: Math.round((Date.now() - started) / 100) / 10, source: 'camera' });
    } catch {
      setNote('Recording failed. Try again or pick a video from the library.');
      buzz('no');
    } finally {
      setRecording(false);
    }
  }

  async function pickFromLibrary() {
    setNote(null);
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: false, quality: 1 });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      onClip({ uri: a.uri, durationSec: a.duration ? Math.round(a.duration / 100) / 10 : null, source: 'library', mimeType: a.mimeType });
    } catch {
      setNote('The library is not available on this device.');
    }
  }

  async function recordWithBrowser() {
    setNote(null);
    try {
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['videos'] });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      onClip({ uri: a.uri, durationSec: a.duration ? Math.round(a.duration / 100) / 10 : null, source: 'camera', mimeType: a.mimeType });
    } catch {
      setNote('The camera is not available in this browser. Pick a video instead.');
    }
  }

  // Dictée (reconnaissance vocale de l'appareil, en français : c'est la langue des techniciens)
  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    setVolume(-2);
  });
  useSpeechRecognitionEvent('result', (e) => setTranscript(e.results[0]?.transcript ?? ''));
  useSpeechRecognitionEvent('volumechange', (e) => setVolume(e.value));
  useSpeechRecognitionEvent('error', (e) => {
    if (e.error === 'no-speech' || e.error === 'aborted') return;
    setListening(false);
    setCanDictate(false);
    setNote('Dictation is not available on this device. Pick the fault instead.');
  });

  async function toggleDictation() {
    if (listening) {
      try {
        ExpoSpeechRecognitionModule.stop();
      } catch {
        /* déjà arrêtée */
      }
      return;
    }
    setNote(null);
    buzz('tap');
    try {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) throw new Error('denied');
      ExpoSpeechRecognitionModule.start({
        lang: 'fr-FR',
        interimResults: true,
        continuous: true,
        addsPunctuation: true,
        volumeChangeEventOptions: { enabled: true, intervalMillis: 90 },
      });
    } catch {
      setCanDictate(false);
      setNote('Dictation is not available on this device. Pick the fault instead.');
    }
  }

  // Contexte joint à la vidéo : enregistré tel quel dans medias.contexte (les codes vivent ici, pas à l'écran).
  const symptom = job?.symptome ?? ctx?.originSymptom ?? null;
  const contexte = useMemo<Json>(() => {
    if (!job) return {};
    return {
      app: 'frost-terrain',
      source: clip?.source ?? null,
      intervention: { id: job.id, type: job.type, creneau: job.creneau, date: demoDay, priorite: job.priorite },
      client: job.client ? { id: job.client_id, nom: job.client.raison_sociale, ville: job.client.ville, adresse: job.client.adresse } : null,
      machine: job.equipement ? { id: job.equipement_id, ...job.equipement } : job.materiel_libre ? { libre: job.materiel_libre } : null,
      symptome: symptom,
      historique: (ctx?.history ?? []).map((h) => ({ id: h.id, date: h.date, code_panne: h.code_panne, symptome: h.symptome, compte_rendu: h.compte_rendu })),
      appel: ctx?.call ? { id: ctx.call.id, canal: ctx.call.canal, transcript: ctx.call.transcript, resume: ctx.call.resume } : null,
      panne_predite: job.panne_predite,
      confiance: job.confiance,
      captured_at: capturedAt?.toISOString() ?? null,
      position: position ? { lat: position.lat, lng: position.lng, precision_m: position.accuracy } : null,
      technicien_id: tech?.technicienId ?? null,
    };
  }, [job, clip, demoDay, ctx, symptom, capturedAt, position, tech]);

  async function send(fault: Fault) {
    if (!job || !clip || !tech || stage === 'sending') return;
    const said = transcript.trim();
    const text = said.length > 2 ? said : fault.label;
    setSheet(null);
    setNote(null);
    setSending({ ratio: 0, label: 'Sending video' });
    setStage('sending');
    buzz('yes');
    try {
      // 90 % de l'anneau = octets réellement envoyés ; puis une marche par écriture en base.
      const path = await uploadClip(job.id, clip, (p) => setSending({ ratio: p * 0.9, label: 'Sending video' }));
      setSending({ ratio: 0.9, label: 'Attaching context' });
      await addMedia(job.id, path, clip, contexte);
      setSending({ ratio: 0.95, label: 'Saving report' });
      await writeReport({ interventionId: job.id, panneConstatee: text, codePanne: fault.code, technicienId: tech.technicienId, dicte: said.length > 2 });
      setSending({ ratio: 1, label: 'Saved' });
      setSent({ fault, customer: job.client?.raison_sociale ?? null, clipUri: clip.uri, at: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }) });
      setStage('sent');
      buzz('done');
      refreshJobs(true);
      loadJobContext(job).then(setCtx).catch(() => undefined);
    } catch (e) {
      setNote(`Not sent, the video is still on the phone. ${e instanceof Error ? e.message : String(e)}`);
      setStage('find');
      buzz('no');
    }
  }

  function step(delta: number) {
    if (!jobs || jobs.length === 0) return;
    const next = (jobIndex + delta + jobs.length) % jobs.length;
    setSelectedId(jobs[next].id);
    buzz('tap');
  }

  function backToToday() {
    const uploaded = stage === 'sent';
    setStage('today');
    setSent(null);
    if (uploaded) {
      resetCapture();
      const next = jobs?.find((j) => j.statut !== 'terminee' && j.id !== selectedId);
      if (next) setSelectedId(next.id);
    }
  }

  // ── rendu ──
  // Sans clip, « find » et « sending » n'ont pas de sens : on retombe sur Film.
  const view: Stage = (stage === 'find' || stage === 'sending') && !clip ? 'film' : stage;
  const busy = view === 'sending' || recording || listening;
  const guess = (() => {
    const f = faultOf(job?.panne_predite);
    return f?.guess ? f : null;
  })();
  const reported = faultOf(ctx?.report?.code_panne);
  // Une phrase sur la machine : la dernière intervention renvoyée par le Cerveau Brévane, dite en mots. Rien si la réponse est vide.
  const lastSeen = brain && job && brain.id === job.id ? brain.last : null;
  const past = lastSeen ? lastVisit({ date: lastSeen.date, code_panne: lastSeen.codePanne }) : null;
  // « Y aller » : l'itinéraire vers le client, d'après ses coordonnées (ou son adresse) en base.
  const destination = jobDestination(job);
  const go = destination
    ? () => {
        buzz('tap');
        openDirections(destination).then((ok) => {
          if (!ok) setNote('Maps could not be opened on this device.');
        });
      }
    : undefined;
  const level = Math.max(0, Math.min(1, (volume + 2) / 12));

  // Mise en page mesurée sur R6 (écran de 402 × 874 pt) : chiffres, carte 350 × 439, ligne d'aide, barre à 22 pt du bas.
  const today = view === 'today' && !!jobs && jobs.length > 1;
  const barBottom = Math.max(insets.bottom - 12, 16);
  const cardW = pageW - S.side * 2;
  const top = insets.top + (today ? 14 : 32);
  const above = top + 54 + (today ? 18 + 62 + 20 : 45);
  const below = barBottom + S.bar + 24 + 40 + 42;
  const cardH = Math.max(300, Math.min(cardW * S.cardRatio, height - above - below));

  const hint =
    loadError !== null
      ? 'Could not reach Frost.\nCheck the connection'
      : (note ??
        (view === 'film'
          ? IS_WEB
            ? WEB_TOUCH
              ? 'Film with your phone,\nor pick a video'
              : 'Pick a video of the machine\nfrom this computer'
            : cameraAvailable === false
              ? 'No camera on this device.\nPick a video from the library'
              : 'History, call and location\nget attached to the video'
          : view === 'find'
            ? guess
              ? 'Swipe left to pick another, right to confirm\npull down for the job details'
              : 'Pick the fault, or say it\npull down for the job details'
            : view === 'sent'
              ? 'Video and report saved.\nSwipe for the next job'
              : view === 'today'
                ? jobs?.length === 0
                  ? 'No jobs today'
                  : jobs
                    ? 'Swipe for the next job, tap to film\npull down for the details'
                    : null
                : null));

  function pickTech(t: Technician) {
    setSheet(null);
    if (t.site === site) return;
    setStage('today');
    setSent(null);
    setSite(t.site);
    buzz('yes');
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center' }}>
      <Backdrop />
      <View style={{ flex: 1, width: pageW, paddingTop: top }}>
        <Counters
          items={[
            { value: jobs ? jobs.length : null, label: 'Jobs' },
            { value: jobs ? jobs.filter((j) => j.statut === 'terminee').length : null, label: 'Reports' },
            { value: videoCount, label: 'Videos' },
          ]}
        />
        {today && jobs ? (
          <View style={{ marginTop: 18 }}>
            <Thumbs
              jobs={jobs}
              videos={videos}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id);
                buzz('tap');
              }}
            />
          </View>
        ) : null}

        <View style={{ height: cardH, marginTop: today ? 20 : 45, marginHorizontal: S.side }}>
          {!job ? null : view === 'today' ? (
            <TodayCard
              job={job}
              index={jobIndex}
              video={videos[job.id]}
              reported={reported}
              onNext={() => step(1)}
              onPrev={() => step(-1)}
              onFilm={() => {
                setStage('film');
                buzz('tap');
              }}
              onGo={go}
              onInfo={() => setSheet('job')}
            />
          ) : view === 'film' || !clip ? (
            <FilmCard
              job={job}
              index={jobIndex}
              video={videos[job.id]}
              camera={cameraAvailable === true && !!camPerm?.granted}
              past={past}
              cameraRef={cameraRef}
              onCameraReady={() => setCameraReady(true)}
              onCameraError={() => setCameraAvailable(false)}
              recording={recording}
              recLabel={mmss(recSec)}
              onRecord={toggleRecord}
              onLibrary={pickFromLibrary}
              onBrowserRecord={WEB_TOUCH ? recordWithBrowser : undefined}
              onInfo={() => setSheet('job')}
            />
          ) : view === 'find' ? (
            <FindCard
              job={job}
              clipUri={clip.uri}
              day={shortDay(demoDay)}
              guess={guess}
              symptom={symptom}
              transcript={transcript}
              listening={listening}
              level={level}
              canDictate={canDictate}
              onConfirm={() => guess && send(guess)}
              onOther={() => {
                setSheet('faults');
                buzz('tap');
              }}
              onWave={toggleDictation}
              onInfo={() => setSheet('job')}
            />
          ) : view === 'sending' ? (
            <SendingCard clipUri={clip.uri} ratio={sending.ratio} label={sending.label} />
          ) : (
            <SentCard clipUri={sent?.clipUri ?? null} fault={sent?.fault ?? null} customer={sent?.customer ?? null} at={sent?.at ?? null} onNext={backToToday} />
          )}
        </View>

        {hint ? (
          <Text style={st.hint} numberOfLines={2}>
            {hint}
          </Text>
        ) : null}
      </View>

      <TabBar
        bottom={barBottom}
        tabs={[
          { key: 'today', label: 'Today', icon: House, active: view === 'today', disabled: busy, onPress: backToToday },
          {
            key: 'film',
            label: 'Film',
            icon: Video,
            active: view !== 'today',
            disabled: busy || !job,
            onPress: () => {
              if (view === 'today') setStage('film');
              buzz('tap');
            },
          },
          { key: 'who', label: `Technician: ${tech?.nom ?? 'none'}`, icon: UserRound, disabled: busy, onPress: () => setSheet('who') },
        ]}
        action={{ icon: Info, label: 'About this app', onPress: () => setSheet('info') }}
      />

      <JobSheet open={sheet === 'job'} onClose={() => setSheet(null)} job={job} ctx={ctx} lastSeen={lastSeen} onGo={go} filmedAt={capturedAt} located={located} />
      <ProfileSheet open={sheet === 'who'} onClose={() => setSheet(null)} techs={techs} current={tech} onPick={pickTech} />
      <InfoSheet open={sheet === 'info'} onClose={() => setSheet(null)} day={demoDay} showTests={SHOW_TESTS} />
      <FaultSheet open={sheet === 'faults'} onClose={() => setSheet(null)} onPick={send} suggested={job?.panne_predite} />
    </View>
  );
}

// R6 : ligne d'aide sur deux lignes centrées, 42 pt sous la pile de cartes.
const st = StyleSheet.create({
  hint: { fontFamily: 'Geist-Regular', fontSize: 13.5, lineHeight: 19, color: C.hint, textAlign: 'center', marginTop: 28 + 40, paddingHorizontal: 30 },
});
