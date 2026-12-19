// Frost Terrain — une seule page : la caméra de collecte.
// Intervention du jour → filmer → contexte joint → dicter la vraie panne → envoyer (Storage + add_media + write_report).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import {
  AudioLines,
  Check,
  Clock,
  FileText,
  History,
  Images,
  MapPin,
  Paperclip,
  Phone,
  RotateCcw,
  Snowflake,
  Stethoscope,
  Store,
  Wrench,
  X,
} from 'lucide-react-native';
import { Chip, Counters, ICON, Segmented } from '@/components/ui';
import { C, F, R } from '@/lib/theme';
import {
  countVideos,
  SHOW_TESTS,
  FAULT_CODES,
  JOB_TYPE,
  loadDemoToday,
  loadJobContext,
  loadJobs,
  loadTechnicians,
  temperatureFromText,
  type Job,
  type JobContext,
  type Technician,
} from '@/lib/data';
import { addMedia, uploadClip, writeReport, type Clip } from '@/lib/send';
import type { Json } from '@/lib/database.types';

type Position = { lat: number; lng: number; accuracy: number | null } | null;
type SendState =
  | { phase: 'idle' }
  | { phase: 'uploading'; progress: number }
  | { phase: 'saving'; step: 'media' | 'report' }
  | { phase: 'done'; code: string; text: string; mediaId: string; rapportId: string }
  | { phase: 'error'; message: string };

const MAX_REC_SEC = 60;

function fmtDay(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
function fmtClock(d: Date) {
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}
function mmss(sec: number) {
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
}

export default function CaptureScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pageW = Math.min(width, 480);

  // ── données ──
  const [techs, setTechs] = useState<Technician[]>([]);
  const [site, setSite] = useState<'paris' | 'lyon'>('paris');
  const [demoDay, setDemoDay] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [videoCount, setVideoCount] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ctx, setCtx] = useState<JobContext | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const tech = techs.find((t) => t.site === site) ?? null;
  const job = jobs?.find((j) => j.id === selectedId) ?? null;

  // ── capture ──
  const cameraRef = useRef<CameraView>(null);
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [micPerm, requestMicPerm] = useMicrophonePermissions();
  const [cameraAvailable, setCameraAvailable] = useState<boolean | null>(Platform.OS === 'web' ? true : null);
  const [cameraReady, setCameraReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [clip, setClip] = useState<Clip | null>(null);
  const [capturedAt, setCapturedAt] = useState<Date | null>(null);
  const [position, setPosition] = useState<Position>(null);
  const [positionNote, setPositionNote] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);

  // ── dictée ──
  const [report, setReport] = useState('');
  const [dictated, setDictated] = useState(false);
  const [listening, setListening] = useState(false);
  const [volume, setVolume] = useState(-2);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const baseText = useRef('');
  const [code, setCode] = useState<string | null>(null);

  // ── envoi ──
  const [send, setSend] = useState<SendState>({ phase: 'idle' });
  const [tab, setTab] = useState<'context' | 'history' | 'call'>('context');

  // Chargement initial
  useEffect(() => {
    (async () => {
      try {
        const [day, t] = await Promise.all([loadDemoToday(), loadTechnicians()]);
        setDemoDay(day);
        setTechs(t);
        CameraView.isAvailableAsync()
          .then(setCameraAvailable)
          .catch(() => setCameraAvailable(false));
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
        setJobs(list);
        setVideoCount(await countVideos(list.map((j) => j.id)));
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

  // Contexte de l'intervention choisie
  useEffect(() => {
    setCtx(null);
    resetCapture();
    if (!job) return;
    let alive = true;
    loadJobContext(job)
      .then((c) => alive && setCtx(c))
      .catch((e) => alive && setLoadError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  function resetCapture() {
    setClip(null);
    setCapturedAt(null);
    setPosition(null);
    setPositionNote(null);
    setReport('');
    setDictated(false);
    setCode(null);
    setSend({ phase: 'idle' });
    setCaptureError(null);
    setSpeechError(null);
  }

  async function capturePosition() {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setPositionNote('Location permission denied');
        return;
      }
      const p =
        (await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise<null>((r) => setTimeout(() => r(null), 8000)),
        ])) ?? (await Location.getLastKnownPositionAsync());
      if (p) setPosition({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy ?? null });
      else setPositionNote('Location unavailable');
    } catch (e) {
      setPositionNote(`Location unavailable (${e instanceof Error ? e.message : String(e)})`);
    }
  }

  function onClip(c: Clip) {
    setClip(c);
    setCapturedAt(new Date());
    setSend({ phase: 'idle' });
    capturePosition();
  }

  // Enregistrement caméra
  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const id = setInterval(() => setRecSec((Date.now() - started) / 1000), 250);
    return () => clearInterval(id);
  }, [recording]);

  async function toggleRecord() {
    setCaptureError(null);
    if (recording) {
      cameraRef.current?.stopRecording();
      return;
    }
    if (!micPerm?.granted) {
      const m = await requestMicPerm();
      if (!m.granted) {
        setCaptureError('Microphone permission is needed to record video with sound.');
        return;
      }
    }
    if (!cameraRef.current || !cameraReady) return;
    setRecSec(0);
    setRecording(true);
    const started = Date.now();
    try {
      const res = await cameraRef.current.recordAsync({ maxDuration: MAX_REC_SEC });
      if (res?.uri) onClip({ uri: res.uri, durationSec: Math.round((Date.now() - started) / 100) / 10, source: 'camera' });
    } catch (e) {
      setCaptureError(`Recording failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setRecording(false);
    }
  }

  async function pickFromLibrary() {
    setCaptureError(null);
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: false, quality: 1 });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      onClip({ uri: a.uri, durationSec: a.duration ? Math.round(a.duration / 100) / 10 : null, source: 'library', mimeType: a.mimeType });
    } catch (e) {
      setCaptureError(`Library unavailable: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // Dictée (reconnaissance vocale de l'appareil, en français)
  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    setVolume(-2);
  });
  useSpeechRecognitionEvent('result', (e) => {
    const t = e.results[0]?.transcript ?? '';
    const next = [baseText.current, t].filter(Boolean).join(' ').trim();
    setReport(next);
    if (t) setDictated(true);
  });
  useSpeechRecognitionEvent('volumechange', (e) => setVolume(e.value));
  useSpeechRecognitionEvent('error', (e) => {
    if (e.error === 'no-speech' || e.error === 'aborted') return;
    setSpeechError(`Dictation unavailable (${e.error}${e.message ? `: ${e.message}` : ''}). Type the finding instead.`);
  });

  async function startDictation() {
    setSpeechError(null);
    try {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setSpeechError('Microphone / speech permission denied. Type the finding instead.');
        return;
      }
      baseText.current = report.trim();
      ExpoSpeechRecognitionModule.start({
        lang: 'fr-FR',
        interimResults: true,
        continuous: true,
        addsPunctuation: true,
        volumeChangeEventOptions: { enabled: true, intervalMillis: 90 },
      });
    } catch (e) {
      setSpeechError(`Dictation unavailable (${e instanceof Error ? e.message : String(e)}). Type the finding instead.`);
    }
  }
  function stopDictation() {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      /* déjà arrêtée */
    }
  }

  // Contexte joint à la vidéo (affiché en puces ET enregistré dans medias.contexte)
  const symptom = job?.symptome ?? ctx?.originSymptom ?? null;
  const temperature = temperatureFromText(symptom) ?? temperatureFromText(ctx?.call?.symptome);
  const machine = job
    ? job.equipement
      ? [job.equipement.type, job.equipement.marque, job.equipement.modele].filter(Boolean).join(' · ')
      : job.materiel_libre
    : null;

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

  const canSend = !!job && !!clip && report.trim().length > 2 && !!code && !!tech && (send.phase === 'idle' || send.phase === 'error');

  async function doSend() {
    if (!canSend || !job || !clip || !code || !tech) return;
    try {
      setSend({ phase: 'uploading', progress: 0 });
      const path = await uploadClip(job.id, clip, (p) => setSend({ phase: 'uploading', progress: p }));
      setSend({ phase: 'saving', step: 'media' });
      const media = await addMedia(job.id, path, clip, contexte);
      setSend({ phase: 'saving', step: 'report' });
      const rapport = await writeReport({ interventionId: job.id, panneConstatee: report.trim(), codePanne: code, technicienId: tech.technicienId, dicte: dictated });
      setSend({ phase: 'done', code, text: report.trim(), mediaId: media.id, rapportId: rapport.id });
      refreshJobs(true);
      loadJobContext(job).then(setCtx).catch(() => undefined);
    } catch (e) {
      setSend({ phase: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  }

  // ── rendu ──
  const mediaW = pageW - 24 - 12;
  const mediaH = Math.round(mediaW * 0.86);
  const done = send.phase === 'done' ? send : null;
  const alreadyReported = !done && job?.statut === 'terminee' && ctx?.report ? ctx.report : null;
  const steps = [!!clip, report.trim().length > 2, !!code, !!done];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40, alignItems: 'center' }}
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ width: pageW, paddingHorizontal: 12 }}>
          {/* En-tête (R4 : titre à gauche, pilule à droite) */}
          <View style={st.header}>
            <View style={{ flexShrink: 1 }}>
              <Text style={st.eyebrow}>{demoDay ? `${fmtDay(demoDay)} · demo day` : ' '}
                {SHOW_TESTS ? <Text style={{ color: C.alert }}>  · tests</Text> : null}</Text>
              <Text style={st.title} numberOfLines={1}>
                {tech?.nom ?? 'Frost'}
              </Text>
            </View>
            <Segmented
              value={site}
              onChange={(v) => {
                setSite(v);
              }}
              options={[
                { value: 'paris', label: 'Paris', a11y: 'Paris technician' },
                { value: 'lyon', label: 'Lyon', a11y: 'Lyon technician' },
              ]}
              style={{ alignSelf: 'auto' }}
            />
          </View>

          {/* R6 : trois compteurs mono */}
          <Counters
            items={[
              { value: jobs ? jobs.length : null, label: "Today's jobs" },
              { value: jobs ? jobs.filter((j) => j.statut === 'terminee').length : null, label: 'Reported' },
              { value: videoCount, label: 'Videos sent' },
            ]}
          />

          {loadError ? <Text style={st.error}>Could not load from Supabase: {loadError}</Text> : null}

          {/* R4 : vignettes des interventions du jour */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.thumbs}>
            {jobs === null && !loadError ? <ActivityIndicator color={C.inkSoft} style={{ height: 76 }} /> : null}
            {jobs?.length === 0 ? <Text style={st.empty}>No jobs today for {tech?.nom ?? 'this technician'}.</Text> : null}
            {jobs?.map((j) => {
              const active = j.id === selectedId;
              const isDone = j.statut === 'terminee';
              return (
                <Pressable
                  key={j.id}
                  onPress={() => setSelectedId(j.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Job ${j.id}, ${j.creneau ?? ''}, ${j.client?.raison_sociale ?? ''}`}
                  style={[st.thumb, active && st.thumbActive]}
                >
                  <Text style={[st.thumbTime, active && { fontSize: 15 }]}>{j.creneau?.slice(0, 5) ?? '--:--'}</Text>
                  <Text style={st.thumbType} numberOfLines={1}>
                    {JOB_TYPE[j.type ?? ''] ?? j.type ?? 'Job'}
                  </Text>
                  {j.est_test ? <Text style={st.thumbTest}>TEST</Text> : null}
                  {isDone ? (
                    <View style={st.thumbDone}>
                      <Check size={11} strokeWidth={2.4} color={C.white} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* R4 : grand panneau, carte média très arrondie */}
          {job ? (
            <View style={st.panel}>
              <View style={[st.media, { height: mediaH }]}>
                <MediaArea
                  clip={clip}
                  cameraAvailable={cameraAvailable}
                  camGranted={!!camPerm?.granted}
                  camCanAsk={camPerm?.canAskAgain ?? true}
                  requestCam={requestCamPerm}
                  cameraRef={cameraRef}
                  onReady={() => setCameraReady(true)}
                  onMountError={() => setCameraAvailable(false)}
                  dimmed={report.trim().length > 0 || listening || !!done || !!alreadyReported}
                />

                {/* R4 : pastille noire en haut (température si présente dans les données, sinon le créneau) */}
                <View style={st.topPill}>
                  {temperature ? (
                    <>
                      <Text style={st.topPillValue}>{temperature}</Text>
                      <View>
                        <Text style={st.topPillLabel}>Temperature</Text>
                        <Text style={st.topPillSub}>Customer report</Text>
                      </View>
                    </>
                  ) : (
                    <>
                      <Text style={st.topPillValue}>{job.creneau?.slice(0, 5) ?? '--:--'}</Text>
                      <View>
                        <Text style={st.topPillLabel}>Time slot</Text>
                        <Text style={st.topPillSub}>{job.creneau ? `until ${job.creneau.slice(6)}` : 'not set'}</Text>
                      </View>
                    </>
                  )}
                </View>

                {/* R6 : texte posé sur l'image — la vraie panne dictée + extrait du symptôme */}
                <View style={st.overlayText} pointerEvents="none">
                  {done || alreadyReported ? (
                    <View style={st.confirmed}>
                      <Check size={14} strokeWidth={2.2} color={C.white} />
                      <Text style={st.confirmedText}>Confirmed on site · {(done?.code ?? alreadyReported?.code_panne) || '—'}</Text>
                    </View>
                  ) : report.trim() || listening ? (
                    <Text style={st.overlayEyebrow}>{listening ? 'LISTENING…' : `${capturedAt ? fmtClock(capturedAt) : ''} · YOUR FINDING:`}</Text>
                  ) : null}
                  {done || alreadyReported || report.trim() ? (
                    <Text style={st.overlayTitle} numberOfLines={4}>
                      {done?.text ?? alreadyReported?.panne_constatee ?? report.trim()}
                    </Text>
                  ) : null}
                  {symptom && (report.trim() || done || alreadyReported) ? (
                    <View style={st.quote}>
                      <Text style={st.quoteText} numberOfLines={2}>
                        Customer: {symptom}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* R6 : barre de trois boutons pilule */}
                <View style={st.actionRow}>
                  {!clip ? (
                    <>
                      <GlassButton icon={Images} label="Library" onPress={pickFromLibrary} disabled={recording || !!alreadyReported} wide />
                      {cameraAvailable && camPerm?.granted ? (
                        <Shutter recording={recording} disabled={!cameraReady || !!alreadyReported} onPress={toggleRecord} />
                      ) : null}
                      {cameraAvailable && camPerm?.granted ? (
                        <View style={st.timer}>
                          <Text style={[st.timerText, recording && { color: '#FF8A7A' }]}>{mmss(recSec)}</Text>
                        </View>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <GlassButton icon={X} a11y="Discard video" onPress={resetCapture} disabled={send.phase === 'uploading' || send.phase === 'saving' || !!done} wide />
                      <HoldToDictate listening={listening} volume={volume} onIn={startDictation} onOut={stopDictation} disabled={!!done || send.phase === 'uploading' || send.phase === 'saving'} />
                      <GlassButton icon={Check} a11y="Send video and report" onPress={doSend} disabled={!canSend} wide light />
                    </>
                  )}
                </View>
              </View>

              {/* R4 : points de pagination = étapes */}
              <View style={st.dots}>
                {steps.map((on, i) => (
                  <View key={i} style={[st.dot, on && st.dotOn, i === steps.findIndex((x) => !x) && st.dotNext]} />
                ))}
              </View>

              <Text style={st.client} numberOfLines={2}>
                {job.client?.raison_sociale ?? 'Unknown client'}
              </Text>
              <Text style={st.clientSub} numberOfLines={1}>
                {[job.client?.ville, job.site === 'lyon' ? 'Lyon' : 'Paris'].filter(Boolean).join(', ')}
              </Text>

              {/* R4 : barre pilule de stats à icônes fines */}
              <View style={st.statBar}>
                <StatItem icon={Wrench} text={JOB_TYPE[job.type ?? ''] ?? job.type ?? 'Job'} />
                <StatItem icon={Snowflake} text={job.equipement?.fluide ?? job.equipement?.type?.split(' ')[0] ?? (job.materiel_libre ? 'Free text' : '—')} />
                <StatItem icon={Clock} text={job.creneau?.replace('-', '–') ?? '—'} />
              </View>
            </View>
          ) : null}

          <Text style={st.hint}>
            {!job
              ? ' '
              : done
                ? `Report saved · media ${done.mediaId.slice(0, 8)} · report ${done.rapportId.slice(0, 8)}`
                : alreadyReported
                  ? 'This job already has a report.'
                  : !clip
                    ? cameraAvailable === false
                      ? 'No camera on this device: pick the equipment video from the library.'
                      : 'Tap the shutter to film the equipment.'
                    : 'Hold the wave to dictate what you found, pick the fault code, then ✓ to send.'}
          </Text>
          {captureError ? <Text style={st.error}>{captureError}</Text> : null}

          {/* Rapport : texte de la panne (dicté ou saisi) + code panne + envoi */}
          {job && clip && !alreadyReported ? (
            <View style={[st.panel, { paddingHorizontal: 16, paddingVertical: 18 }]}>
              <Text style={st.sectionTitle}>What did you find?</Text>
              <TextInput
                value={report}
                onChangeText={(t) => setReport(t)}
                placeholder={speechError ? 'Type the finding (in French is fine)' : 'Hold the wave on the video to dictate, or type here'}
                placeholderTextColor={C.inkFaint}
                multiline
                submitBehavior="blurAndSubmit"
                returnKeyType="done"
                editable={!done && send.phase !== 'uploading' && send.phase !== 'saving'}
                style={st.input}
              />
              <Text style={st.meta}>{dictated ? 'Dictated on device (fr-FR), editable' : 'Typed'}</Text>
              {speechError ? <Text style={st.error}>{speechError}</Text> : null}

              <Text style={[st.sectionTitle, { marginTop: 16 }]}>Fault code</Text>
              <View style={st.codes}>
                {FAULT_CODES.map((f) => {
                  const active = code === f.code;
                  const suggested = job.panne_predite === f.code;
                  return (
                    <Pressable
                      key={f.code}
                      onPress={() => !done && setCode(f.code)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[st.code, active && st.codeActive]}
                    >
                      {suggested ? <View style={[st.suggestDot, active && { backgroundColor: C.white }]} /> : null}
                      <Text style={[st.codeText, active && { color: C.white }]}>{f.code}</Text>
                      <Text style={[st.codeLabel, active && { color: 'rgba(255,255,255,0.7)' }]}>{f.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={st.meta}>Code labels are inferred from past symptoms; the case has no code table.</Text>

              {send.phase === 'uploading' || send.phase === 'saving' || done ? (
                <View style={st.upload}>
                  <View style={st.uploadHead}>
                    <FileText size={16} strokeWidth={ICON.strokeWidth} color={C.inkSoft} />
                    <Text style={st.uploadName} numberOfLines={1}>
                      {send.phase === 'uploading'
                        ? 'Uploading video to Frost'
                        : send.phase === 'saving'
                          ? send.step === 'media'
                            ? 'Attaching video and context'
                            : 'Writing report'
                          : 'Video, context and report saved'}
                    </Text>
                    <Text style={st.uploadPct}>{send.phase === 'uploading' ? `${Math.round(send.progress * 100)}%` : send.phase === 'saving' ? '100%' : 'Done'}</Text>
                  </View>
                  <View style={st.bar}>
                    <View style={[st.barFill, { width: `${send.phase === 'uploading' ? Math.round(send.progress * 100) : 100}%` }]} />
                  </View>
                </View>
              ) : null}
              {send.phase === 'error' ? (
                <Text style={st.error}>Send failed — the video stays on the phone. {send.message}</Text>
              ) : null}

              {!done ? (
                <Pressable onPress={doSend} disabled={!canSend} style={[st.sendBtn, !canSend && { opacity: 0.35 }]} accessibilityRole="button">
                  {send.phase === 'uploading' || send.phase === 'saving' ? <ActivityIndicator color={C.white} /> : <Check size={18} strokeWidth={2} color={C.white} />}
                  <Text style={st.sendText}>{send.phase === 'error' ? 'Retry' : 'Send video + report'}</Text>
                </Pressable>
              ) : (
                <View style={st.doneRow}>
                  <Check size={16} strokeWidth={2.2} color={C.accent} />
                  <Text style={st.doneText}>Confirmed on site · {done.code}</Text>
                </View>
              )}
              {!canSend && !done && send.phase === 'idle' ? (
                <Text style={st.meta}>{report.trim().length <= 2 ? 'Add what you found.' : !code ? 'Pick a fault code.' : ' '}</Text>
              ) : null}
            </View>
          ) : null}

          {/* R4 : second panneau, contrôle segmenté à icônes */}
          {job ? (
            <View style={[st.panel, { paddingTop: 14, paddingHorizontal: 14, paddingBottom: 16 }]}>
              <Segmented
                value={tab}
                onChange={setTab}
                options={[
                  { value: 'context', icon: Paperclip, a11y: 'Attached context' },
                  { value: 'history', icon: History, a11y: 'Machine history' },
                  { value: 'call', icon: Phone, a11y: 'Call transcript' },
                ]}
              />
              <Text style={[st.sectionTitle, { marginTop: 14 }]}>
                {tab === 'context' ? 'Attached to the video' : tab === 'history' ? 'Machine history' : 'Customer call'}
              </Text>

              {!ctx ? (
                <ActivityIndicator color={C.inkSoft} style={{ marginVertical: 16 }} />
              ) : tab === 'context' ? (
                <View style={st.chips}>
                  <Chip icon={Wrench}>
                    {job.id} · {JOB_TYPE[job.type ?? ''] ?? job.type}
                  </Chip>
                  <Chip icon={Store}>{job.client?.raison_sociale ?? 'Unknown client'}</Chip>
                  {machine ? <Chip icon={Snowflake}>{machine}</Chip> : null}
                  <Chip icon={History}>
                    {ctx.history.length === 0
                      ? 'No past jobs on this machine'
                      : `${ctx.history.length} past job${ctx.history.length > 1 ? 's' : ''} · last ${ctx.history[0].code_panne ?? JOB_TYPE[ctx.history[0].type ?? ''] ?? ctx.history[0].type ?? ''} · ${ctx.history[0].date ?? ''}`}
                  </Chip>
                  <Chip icon={Phone}>{ctx.call ? `Call transcript · ${new Date(ctx.call.started_at).toLocaleDateString('en-GB')}` : 'No call linked to this job'}</Chip>
                  {job.panne_predite ? (
                    <Chip icon={Stethoscope} tone="accent">
                      Possible cause · {job.panne_predite}
                      {job.confiance != null ? ` · ${Math.round(job.confiance * 100)}%` : ''}
                    </Chip>
                  ) : (
                    <Chip icon={Stethoscope}>No model suggestion for this job</Chip>
                  )}
                  {symptom ? <Chip icon={FileText}>Reported · {symptom}</Chip> : null}
                  <Chip icon={Clock}>{capturedAt ? `Filmed ${fmtClock(capturedAt)}` : 'Time added when you film'}</Chip>
                  <Chip icon={MapPin}>
                    {position ? `${position.lat.toFixed(4)}, ${position.lng.toFixed(4)}` : positionNote ?? (clip ? 'Locating…' : 'Position added when you film')}
                  </Chip>
                </View>
              ) : tab === 'history' ? (
                ctx.history.length === 0 ? (
                  <Text style={st.empty}>No past jobs on this machine.</Text>
                ) : (
                  ctx.history.map((h) => (
                    <View key={h.id} style={st.histRow}>
                      <Text style={st.histDate}>{h.date ?? '—'}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={st.histCode}>
                          {h.code_panne ?? (JOB_TYPE[h.type ?? ''] ?? h.type ?? '—')} <Text style={st.histId}>{h.id}</Text>
                        </Text>
                        {h.symptome ? <Text style={st.histText}>“{h.symptome}”</Text> : null}
                        {h.compte_rendu ? <Text style={st.histText}>{h.compte_rendu}</Text> : null}
                      </View>
                    </View>
                  ))
                )
              ) : ctx.call?.transcript ? (
                <Text style={st.transcript}>{ctx.call.transcript}</Text>
              ) : (
                <Text style={st.empty}>No call transcript linked to this job{job.notes_dispatch ? ` · Dispatch note: ${job.notes_dispatch}` : '.'}</Text>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

// ── sous-composants ──

function MediaArea(props: {
  clip: Clip | null;
  cameraAvailable: boolean | null;
  camGranted: boolean;
  camCanAsk: boolean;
  requestCam: () => Promise<unknown>;
  cameraRef: React.RefObject<CameraView | null>;
  onReady: () => void;
  onMountError: () => void;
  dimmed: boolean;
}) {
  if (props.clip) return <ClipPlayer uri={props.clip.uri} dimmed={props.dimmed} />;
  if (props.cameraAvailable === false)
    return (
      <View style={st.viewfinderEmpty}>
        <DotGrid />
        <Text style={st.vfText}>No camera on this device</Text>
      </View>
    );
  if (!props.camGranted)
    return (
      <View style={st.viewfinderEmpty}>
        <DotGrid />
        <Pressable onPress={() => props.requestCam()} style={st.allowBtn} accessibilityRole="button">
          <Text style={st.allowText}>{props.camCanAsk ? 'Allow camera' : 'Camera blocked — enable it in Settings'}</Text>
        </Pressable>
      </View>
    );
  return (
    <CameraView
      ref={props.cameraRef}
      style={StyleSheet.absoluteFill}
      facing="back"
      mode="video"
      onCameraReady={props.onReady}
      onMountError={props.onMountError}
    />
  );
}

function ClipPlayer({ uri, dimmed }: { uri: string; dimmed: boolean }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: dimmed ? 'rgba(8,12,14,0.5)' : 'rgba(8,12,14,0.12)' }]} pointerEvents="none" />
    </>
  );
}

/** Trame de points (R6) pour le viseur vide. */
function DotGrid() {
  const dots = [];
  for (let y = 0; y < 22; y++) for (let x = 0; x < 26; x++) dots.push(<View key={`${x}-${y}`} style={[st.gridDot, { left: x * 15 + 6, top: y * 15 + 6, opacity: 0.08 + ((x * 7 + y * 13) % 9) / 60 }]} />);
  return <View style={StyleSheet.absoluteFill}>{dots}</View>;
}

function GlassButton({ icon: Icon, label, a11y, onPress, disabled, wide, light }: { icon: typeof X; label?: string; a11y?: string; onPress: () => void; disabled?: boolean; wide?: boolean; light?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [st.glassBtn, wide && { flex: 1 }, light && st.glassBtnLight, disabled && { opacity: 0.38 }, pressed && { opacity: 0.7 }]}
    >
      <Icon size={20} strokeWidth={1.7} color={light ? C.ink : C.white} />
      {label ? <Text style={[st.glassBtnText, light && { color: C.ink }]}>{label}</Text> : null}
    </Pressable>
  );
}

function Shutter({ recording, disabled, onPress }: { recording: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={recording ? 'Stop recording' : 'Start recording'} style={[st.shutter, disabled && { opacity: 0.4 }]}>
      <View style={recording ? st.shutterStop : st.shutterDot} />
    </Pressable>
  );
}

function HoldToDictate({ listening, volume, onIn, onOut, disabled }: { listening: boolean; volume: number; onIn: () => void; onOut: () => void; disabled: boolean }) {
  // Onde : hauteur des barres = vrai niveau du micro (événement volumechange, -2..10)
  const level = Math.max(0, Math.min(1, (volume + 2) / 12));
  const bars = [0.45, 0.8, 1, 0.7, 0.4];
  return (
    <Pressable
      onPressIn={onIn}
      onPressOut={onOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Hold to dictate"
      style={[st.glassBtn, { width: 58 }, listening && { backgroundColor: C.accent, borderColor: C.accent }, disabled && { opacity: 0.38 }]}
    >
      {listening ? (
        <View style={st.wave}>
          {bars.map((b, i) => (
            <View key={i} style={[st.waveBar, { height: 4 + 16 * b * (0.25 + level * 0.75) }]} />
          ))}
        </View>
      ) : (
        <AudioLines size={21} strokeWidth={1.7} color={C.white} />
      )}
    </Pressable>
  );
}

function StatItem({ icon: Icon, text }: { icon: typeof X; text: string }) {
  return (
    <View style={st.statItem}>
      <Icon size={18} strokeWidth={1.5} color={C.inkSoft} />
      <Text style={st.statText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, paddingHorizontal: 6, marginBottom: 14 },
  eyebrow: { fontSize: 13, color: C.inkSoft, marginBottom: 2 },
  title: { fontFamily: F.display, fontSize: 28, color: C.ink, letterSpacing: -0.4 },
  thumbs: { gap: 10, alignItems: 'center', paddingHorizontal: 4, paddingVertical: 12, minHeight: 100 },
  thumb: { width: 62, height: 62, borderRadius: 16, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  thumbActive: { width: 76, height: 76, borderRadius: 20, borderWidth: 3, borderColor: C.ink },
  thumbTime: { fontFamily: F.mono, fontSize: 13, color: C.ink },
  thumbType: { fontSize: 10, color: C.inkSoft, marginTop: 3 },
  thumbTest: { position: 'absolute', bottom: 4, fontFamily: F.mono, fontSize: 8, color: C.alert },
  thumbDone: { position: 'absolute', top: -5, right: -5, width: 16, height: 16, borderRadius: 8, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  panel: { backgroundColor: C.panel, borderRadius: R.panel, padding: 6, paddingBottom: 18, marginBottom: 12 },
  media: { borderRadius: R.media, overflow: 'hidden', backgroundColor: C.viewfinder },
  viewfinderEmpty: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: C.viewfinder },
  gridDot: { position: 'absolute', width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#9FD8D6' },
  vfText: { color: 'rgba(255,255,255,0.55)', fontSize: 14, marginTop: -30 },
  allowBtn: { backgroundColor: C.white, borderRadius: R.pill, paddingHorizontal: 18, paddingVertical: 11 },
  allowText: { color: C.ink, fontWeight: '600', fontSize: 15 },
  topPill: {
    position: 'absolute',
    top: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#0B0E10',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  topPillValue: { fontFamily: F.mono, fontSize: 21, color: C.white, letterSpacing: -0.5 },
  topPillLabel: { fontSize: 11, color: C.white, lineHeight: 13 },
  topPillSub: { fontSize: 11, color: 'rgba(255,255,255,0.55)', lineHeight: 13 },
  overlayText: { position: 'absolute', left: 18, right: 18, bottom: 78 },
  overlayEyebrow: { color: C.white, fontSize: 15, fontWeight: '600', marginBottom: 2 },
  overlayTitle: { color: C.white, fontSize: 21, fontWeight: '600', lineHeight: 26 },
  quote: { borderLeftWidth: 1.5, borderLeftColor: 'rgba(255,255,255,0.55)', paddingLeft: 9, marginTop: 10 },
  quoteText: { color: 'rgba(255,255,255,0.72)', fontSize: 13, lineHeight: 17 },
  confirmed: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: C.accent, borderRadius: R.pill, paddingHorizontal: 11, paddingVertical: 6, marginBottom: 8 },
  confirmedText: { color: C.white, fontSize: 13, fontWeight: '600' },
  actionRow: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  glassBtn: {
    height: 46,
    borderRadius: R.pill,
    backgroundColor: C.glass,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.glassLine,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  glassBtnLight: { backgroundColor: 'rgba(255,255,255,0.88)', borderColor: 'transparent' },
  glassBtnText: { color: C.white, fontSize: 15, fontWeight: '500' },
  shutter: { width: 62, height: 62, borderRadius: 31, borderWidth: 3, borderColor: C.white, alignItems: 'center', justifyContent: 'center' },
  shutterDot: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.white },
  shutterStop: { width: 24, height: 24, borderRadius: 6, backgroundColor: C.alert },
  timer: { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' },
  timerText: { fontFamily: F.mono, fontSize: 17, color: C.white },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 22 },
  waveBar: { width: 3, borderRadius: 2, backgroundColor: C.white },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 12 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#C9C7C0' },
  dotOn: { backgroundColor: C.inkSoft },
  dotNext: { width: 16 },
  client: { fontFamily: F.display, fontSize: 25, color: C.ink, textAlign: 'center', marginTop: 12, paddingHorizontal: 16, letterSpacing: -0.3 },
  clientSub: { fontSize: 15, color: C.inkSoft, textAlign: 'center', marginTop: 3 },
  statBar: { flexDirection: 'row', backgroundColor: C.inner, borderRadius: R.pill, height: 50, marginTop: 16, marginHorizontal: 18, alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 10 },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  statText: { fontSize: 14, color: C.inkSoft, flexShrink: 1 },
  hint: { fontSize: 12.5, color: C.inkFaint, textAlign: 'center', marginBottom: 14, marginTop: 2, paddingHorizontal: 24, lineHeight: 17 },
  sectionTitle: { fontFamily: F.display, fontSize: 18, color: C.ink, marginBottom: 10, paddingHorizontal: 4 },
  input: { minHeight: 76, backgroundColor: C.inner, borderRadius: 20, padding: 14, paddingTop: 13, fontSize: 16, color: C.ink, textAlignVertical: 'top' },
  meta: { fontSize: 11.5, color: C.inkFaint, marginTop: 6, paddingHorizontal: 4 },
  codes: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  code: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.inner, borderRadius: R.pill, paddingHorizontal: 11, paddingVertical: 8 },
  codeActive: { backgroundColor: C.ink },
  codeText: { fontFamily: F.mono, fontSize: 12, color: C.ink },
  codeLabel: { fontSize: 12, color: C.inkSoft },
  suggestDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.accent },
  upload: { marginTop: 16, backgroundColor: C.inner, borderRadius: 18, padding: 12 },
  uploadHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  uploadName: { flex: 1, fontSize: 13.5, color: C.ink },
  uploadPct: { fontFamily: F.mono, fontSize: 12.5, color: C.inkSoft },
  bar: { height: 3, borderRadius: 2, backgroundColor: 'rgba(17,21,23,0.1)', marginTop: 10, overflow: 'hidden' },
  barFill: { height: 3, backgroundColor: C.accent },
  sendBtn: { marginTop: 16, height: 52, borderRadius: R.pill, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  sendText: { color: C.white, fontSize: 16, fontWeight: '600' },
  doneRow: { marginTop: 16, height: 52, borderRadius: R.pill, backgroundColor: C.accentSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  doneText: { color: C.accent, fontSize: 15, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  histRow: { flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line, paddingHorizontal: 4 },
  histDate: { fontFamily: F.mono, fontSize: 12, color: C.inkSoft, width: 84, paddingTop: 2 },
  histCode: { fontFamily: F.mono, fontSize: 13, color: C.ink },
  histId: { fontFamily: F.mono, fontSize: 11, color: C.inkFaint },
  histText: { fontSize: 13, color: C.inkSoft, marginTop: 3, lineHeight: 18 },
  transcript: { fontSize: 14, color: C.ink, lineHeight: 20, paddingHorizontal: 4 },
  empty: { fontSize: 13.5, color: C.inkSoft, paddingHorizontal: 4, paddingVertical: 6, lineHeight: 19 },
  error: { fontSize: 13, color: C.alert, marginTop: 8, paddingHorizontal: 6, lineHeight: 18 },
});
